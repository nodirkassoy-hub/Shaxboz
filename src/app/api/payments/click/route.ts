/**
 * CLICK SHOP API — prepare / complete callback
 *
 * Click tomonidan chaqiriladi (form yoki POST JSON). Kalitlar yo‘q bo‘lsa
 * 503 `notConfigured` — soxta muvaffaqiyat YO‘Q.
 *
 *   CLICK_SERVICE_ID, CLICK_SECRET_KEY, CLICK_MERCHANT_ID
 *
 *   prepare :  action=0, click_trans_id, service_id, merchant_trans_id,
 *              amount, sign_time, sign_string
 *   complete:  action=1, + merchant_prepare_id, error
 *
 * Javob har doim JSON: { error, error_note, merchant_trans_id, ... }
 */
import { NextResponse } from 'next/server';
import { store, audit } from '@/lib/billing/persist';
import { todayTashkent } from '@/lib/billing/server';
import {
  CLICK_ERR, applyPayment, clickConfigured, clickSign, findInvoice, lookupOrder, readTx, revertPayment, writeTx, type PaymentTx,
} from '@/lib/payments';

export const dynamic = 'force-dynamic';

const NOTE: Record<number, string> = {
  [CLICK_ERR.ok]: 'Success',
  [CLICK_ERR.signError]: 'Sign string not valid',
  [CLICK_ERR.amountMismatch]: 'Incorrect amount',
  [CLICK_ERR.orderNotFound]: 'Order not found',
  [CLICK_ERR.alreadyPaid]: 'Order already paid',
  [CLICK_ERR.orderBusy]: 'Order busy',
  [CLICK_ERR.txNotFound]: 'Transaction not found',
  [CLICK_ERR.failed]: 'Failed',
  [CLICK_ERR.pending]: 'Transaction pending',
  [CLICK_ERR.cancelled]: 'Transaction cancelled',
};

interface Params {
  click_trans_id?: string; service_id?: string; click_paydoc_id?: string;
  merchant_trans_id?: string; amount?: string; action?: string;
  error?: string; error_note?: string; sign_time?: string; sign_string?: string;
  merchant_prepare_id?: string;
}

const reply = (p: Params, error: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json(
    { error, error_note: NOTE[error] ?? 'Error', merchant_trans_id: p.merchant_trans_id ?? null, ...extra },
    { status: 200, headers: { 'cache-control': 'no-store' } },
  );

async function readParams(req: Request): Promise<Params> {
  const ct = req.headers.get('content-type') || '';
  if (ct.includes('application/json')) return (await req.json().catch(() => ({}))) as Params;
  const form = await req.formData().catch(() => null);
  if (!form) return {};
  const out: Record<string, string> = {};
  form.forEach((v, k) => { out[k] = String(v); });
  return out;
}

export async function POST(req: Request) {
  if (!clickConfigured()) {
    return NextResponse.json(
      { ok: false, notConfigured: true, error: 'Click ulanmagan: CLICK_SERVICE_ID va CLICK_SECRET_KEY o‘rnatilmagan.' },
      { status: 503, headers: { 'cache-control': 'no-store' } },
    );
  }

  const p = await readParams(req);
  const action = String(p.action ?? '');
  const orderNo = String(p.merchant_trans_id ?? '');
  const serviceId = String(p.service_id ?? '');

  if (serviceId !== String(process.env.CLICK_SERVICE_ID)) return reply(p, CLICK_ERR.signError);

  // Imzo tekshiruvi. complete bosqichida sign_string prepare'dagidek hisoblanadi
  // (spetsifikatsiya: merchant_prepare_id imzoga kirmaydi).
  const expected = clickSign({
    clickTransId: String(p.click_trans_id ?? ''),
    serviceId,
    secretKey: String(process.env.CLICK_SECRET_KEY),
    merchantTransId: orderNo,
    amount: String(p.amount ?? ''),
    action,
    signTime: String(p.sign_time ?? ''),
  });
  if (String(p.sign_string ?? '').toLowerCase() !== expected.toLowerCase()) return reply(p, CLICK_ERR.signError);

  const accountId = orderNo ? await lookupOrder(orderNo) : null;
  const acc = accountId ? await store.get(accountId) : null;
  const inv = acc ? findInvoice(acc, orderNo) : undefined;
  if (!acc || !inv) return reply(p, CLICK_ERR.orderNotFound);

  const amount = Number(p.amount);
  const txId = String(p.click_trans_id ?? '');

  // ── PREPARE (action = 0) ──
  if (action === '0') {
    if (!Number.isFinite(amount) || Math.round(amount) !== Math.round(inv.amount)) return reply(p, CLICK_ERR.amountMismatch);
    if (inv.status === 'paid') return reply(p, CLICK_ERR.alreadyPaid);
    if (inv.status === 'void' || inv.status === 'failed') return reply(p, CLICK_ERR.cancelled);
    const existing = await readTx('click', txId);
    if (existing && existing.state !== CLICK_ERR.ok) return reply(p, CLICK_ERR.orderBusy);
    const tx: PaymentTx = existing ?? {
      id: txId, provider: 'click', invoiceNo: inv.no, accountId: acc.id, amount,
      state: CLICK_ERR.ok, createTime: Number(p.sign_time ? Date.parse(p.sign_time) : Date.now()) || Date.now(),
      performTime: 0, cancelTime: 0,
    };
    await writeTx(tx);
    await audit({ accountId: acc.id, actor: 'click', action: 'payment.prepare', target: inv.no, detail: { tx: txId, amount } });
    return reply(p, CLICK_ERR.ok, { merchant_prepare_id: tx.id });
  }

  // ── COMPLETE (action = 1) ──
  if (action === '1') {
    const prepareId = String(p.merchant_prepare_id ?? '');
    const tx = await readTx('click', txId);
    if (!tx || (prepareId && prepareId !== tx.id)) return reply(p, CLICK_ERR.txNotFound);

    // Click tomonidan xato qaytarildi → tranzaksiya bekor
    const clickError = Number(p.error ?? 0);
    if (clickError < 0) {
      if (tx.state === CLICK_ERR.ok && tx.performTime) {
        // allaqachon bajarilgan bo‘lsa — obunani qaytaramiz
        revertPayment(acc, inv.no, tx);
        await store.put(acc);
      }
      tx.state = CLICK_ERR.cancelled;
      tx.cancelTime = Date.now();
      tx.reason = clickError;
      await writeTx(tx);
      await audit({ accountId: acc.id, actor: 'click', action: 'payment.cancel', target: inv.no, detail: { tx: tx.id, clickError } });
      return reply(p, CLICK_ERR.ok, { merchant_confirm_id: tx.id });
    }

    if (tx.state === CLICK_ERR.ok && tx.performTime) {
      // idempotent qayta so‘rov
      return reply(p, CLICK_ERR.ok, { merchant_confirm_id: tx.id });
    }
    if (inv.status === 'paid') return reply(p, CLICK_ERR.alreadyPaid);

    const applied = await applyPayment(acc, inv, 'click', tx.id, todayTashkent());
    if (!applied.ok) return reply(p, CLICK_ERR.failed);
    tx.performTime = Date.now();
    tx.prevSubscription = applied.prev.subscription;
    tx.prevInvoiceStatus = applied.prev.status;
    await writeTx(tx);
    await store.put(acc);
    await audit({ accountId: acc.id, actor: 'click', action: 'payment.complete', target: inv.no, detail: { tx: tx.id, amount: inv.amount, planId: inv.planId } });
    return reply(p, CLICK_ERR.ok, { merchant_confirm_id: tx.id });
  }

  return reply(p, CLICK_ERR.failed);
}

/** GET — sozlama holati. */
export async function GET() {
  return NextResponse.json(
    { provider: 'click', configured: clickConfigured(), actions: { '0': 'prepare', '1': 'complete' } },
    { headers: { 'cache-control': 'no-store' } },
  );
}
