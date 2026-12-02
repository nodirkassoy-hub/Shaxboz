/**
 * PAYME merchant API (JSON-RPC 2.0) — webhook
 *
 * Payme tomonidan chaqiriladi. Kalitlar yo‘q bo‘lsa 503 `notConfigured`
 * qaytadi: soxta muvaffaqiyat YO‘Q.
 *
 *   POST /api/payments/payme
 *   Authorization: Basic base64("Paycom:<PAYME_KEY>")
 *   { "jsonrpc":"2.0", "id":1, "method":"CheckPerformTransaction", "params":{ "amount":420000000, "account":{"order_id":"INV-2026-0007"} } }
 */
import { NextResponse } from 'next/server';
import { store, audit } from '@/lib/billing/persist';
import { todayTashkent } from '@/lib/billing/server';
import {
  PAYME_ERR, PAYME_STATE, applyPayment, checkPaymeAuth, findInvoice, lookupOrder, paymeConfigured, paymeError, paymeOk,
  readTx, revertPayment, sumToTiyin, writeTx, type PaymentTx,
} from '@/lib/payments';

export const dynamic = 'force-dynamic';

interface Rpc { id?: unknown; method?: string; params?: Record<string, unknown> }

const rpc = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'cache-control': 'no-store' } });

export async function POST(req: Request) {
  if (!paymeConfigured()) {
    return rpc({ ok: false, notConfigured: true, error: 'Payme ulanmagan: PAYME_MERCHANT_ID va PAYME_KEY o‘rnatilmagan.', doc: '/api/payments/payme' }, 503);
  }
  if (!checkPaymeAuth(req.headers.get('authorization'))) return rpc(paymeError(PAYME_ERR.auth));

  let body: Rpc;
  try { body = (await req.json()) as Rpc; } catch { return rpc(paymeError(PAYME_ERR.parse)); }
  const id = body?.id ?? null;
  const method = body?.method;
  const p = body?.params || {};
  const txId = String(p.id ?? '');
  const orderId = String((p.account as Record<string, unknown> | undefined)?.order_id ?? '');

  // Hisob `order_id` (hisob-faktura raqami) orqali topiladi.
  const accId = orderId ? await lookupOrder(orderId) : null;
  const acc = accId ? await store.get(accId) : null;

  switch (method) {
    // ── To‘lovni tekshirish ──
    case 'CheckPerformTransaction': {
      if (!acc) return rpc(paymeError(PAYME_ERR.orderNotFound, id));
      const inv = findInvoice(acc, orderId);
      if (!inv) return rpc(paymeError(PAYME_ERR.orderNotFound, id));
      if (inv.status === 'paid') return rpc(paymeError(PAYME_ERR.orderPaid, id));
      if (inv.status === 'void' || inv.status === 'failed') return rpc(paymeError(PAYME_ERR.orderCancelled, id));
      if (Number(p.amount) !== sumToTiyin(inv.amount)) return rpc(paymeError(PAYME_ERR.amountMismatch, id));
      return rpc(paymeOk(id, { allow: true }));
    }

    // ── Tranzaksiya yaratish (idempotent) ──
    case 'CreateTransaction': {
      if (!acc) return rpc(paymeError(PAYME_ERR.orderNotFound, id));
      const inv = findInvoice(acc, orderId);
      if (!inv) return rpc(paymeError(PAYME_ERR.orderNotFound, id));
      if (Number(p.amount) !== sumToTiyin(inv.amount)) return rpc(paymeError(PAYME_ERR.amountMismatch, id));

      const existing = await readTx('payme', txId);
      if (existing) {
        if (existing.state !== PAYME_STATE.created && existing.state !== PAYME_STATE.performed) {
          return rpc(paymeError(PAYME_ERR.txBusy, id));
        }
        return rpc(paymeOk(id, { create_time: existing.createTime, transaction: existing.id, state: existing.state }));
      }
      if (inv.status === 'paid') return rpc(paymeError(PAYME_ERR.orderPaid, id));

      const tx: PaymentTx = {
        id: txId, provider: 'payme', invoiceNo: inv.no, accountId: acc.id, amount: Number(p.amount),
        state: PAYME_STATE.created, createTime: Number(p.time) || Date.now(), performTime: 0, cancelTime: 0,
      };
      await writeTx(tx);
      await audit({ accountId: acc.id, actor: 'payme', action: 'payment.create', target: inv.no, detail: { tx: txId, amount: inv.amount } });
      return rpc(paymeOk(id, { create_time: tx.createTime, transaction: tx.id, state: tx.state }));
    }

    // ── To‘lovni tasdiqlash → obuna faollashadi ──
    case 'PerformTransaction': {
      const tx = await readTx('payme', txId);
      if (!tx) return rpc(paymeError(PAYME_ERR.txNotFound, id));
      const txAcc = await store.get(tx.accountId);
      if (!txAcc) return rpc(paymeError(PAYME_ERR.orderNotFound, id));
      if (tx.state === PAYME_STATE.performed) {
        return rpc(paymeOk(id, { perform_time: tx.performTime, transaction: tx.id, state: tx.state }));
      }
      if (tx.state !== PAYME_STATE.created) return rpc(paymeError(PAYME_ERR.cantPerform, id));
      const inv = findInvoice(txAcc, tx.invoiceNo);
      if (!inv) return rpc(paymeError(PAYME_ERR.orderNotFound, id));
      if (inv.status === 'paid') return rpc(paymeError(PAYME_ERR.orderPaid, id));

      const applied = await applyPayment(txAcc, inv, 'payme', tx.id, todayTashkent());
      if (!applied.ok) return rpc(paymeError(PAYME_ERR.orderPaid, id));
      tx.state = PAYME_STATE.performed;
      tx.performTime = Date.now();
      tx.prevSubscription = applied.prev.subscription;
      tx.prevInvoiceStatus = applied.prev.status;
      await writeTx(tx);
      await store.put(txAcc);
      await audit({ accountId: txAcc.id, actor: 'payme', action: 'payment.perform', target: inv.no, detail: { tx: tx.id, amount: inv.amount, planId: inv.planId } });
      return rpc(paymeOk(id, { perform_time: tx.performTime, transaction: tx.id, state: tx.state }));
    }

    // ── Bekor qilish ──
    case 'CancelTransaction': {
      const tx = await readTx('payme', txId);
      if (!tx) return rpc(paymeError(PAYME_ERR.txNotFound, id));
      if (tx.state === PAYME_STATE.cancelled || tx.state === PAYME_STATE.cancelledAfterPerform) {
        return rpc(paymeOk(id, { cancel_time: tx.cancelTime, transaction: tx.id, state: tx.state }));
      }
      const wasPerformed = tx.state === PAYME_STATE.performed;
      tx.state = wasPerformed ? PAYME_STATE.cancelledAfterPerform : PAYME_STATE.cancelled;
      tx.cancelTime = Date.now();
      tx.reason = Number(p.reason) || undefined;
      await writeTx(tx);
      if (wasPerformed) {
        const txAcc = await store.get(tx.accountId);
        if (txAcc) {
          revertPayment(txAcc, tx.invoiceNo, tx);
          await store.put(txAcc);
          await audit({ accountId: txAcc.id, actor: 'payme', action: 'payment.cancel', target: tx.invoiceNo, detail: { tx: tx.id, reason: tx.reason } });
        }
      }
      return rpc(paymeOk(id, { cancel_time: tx.cancelTime, transaction: tx.id, state: tx.state }));
    }

    // ── Holat ──
    case 'CheckTransaction': {
      const tx = await readTx('payme', txId);
      if (!tx) return rpc(paymeError(PAYME_ERR.txNotFound, id));
      return rpc(paymeOk(id, {
        create_time: tx.createTime, perform_time: tx.performTime, cancel_time: tx.cancelTime,
        transaction: tx.id, state: tx.state, reason: tx.reason ?? null,
      }));
    }

    case 'GetStatement': {
      if (!acc) return rpc(paymeError(PAYME_ERR.orderNotFound, id));
      const from = Number(p.from) || 0;
      const to = Number(p.to) || Number.MAX_SAFE_INTEGER;
      const transactions = acc.invoices
        .filter((i) => i.status === 'paid')
        .map((i) => ({
          id: i.ref ?? i.no, time: Date.parse(`${i.paidAt ?? i.date}T00:00:00Z`),
          amount: sumToTiyin(i.amount), account: { order_id: i.no },
        }))
        .filter((t) => t.time >= from && t.time <= to);
      return rpc(paymeOk(id, { transactions }));
    }

    default:
      return rpc(paymeError(PAYME_ERR.method, id));
  }
}

/** GET — sozlama holati (debug/diagnostika uchun). */
export async function GET() {
  return NextResponse.json(
    { provider: 'payme', configured: paymeConfigured(), methods: ['CheckPerformTransaction', 'CreateTransaction', 'PerformTransaction', 'CancelTransaction', 'CheckTransaction', 'GetStatement'] },
    { headers: { 'cache-control': 'no-store' } },
  );
}
