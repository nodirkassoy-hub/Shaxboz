/**
 * ─────────────────────────────────────────────────────────────
 * TO‘LOV PROTOKOLLARI — Payme (JSON-RPC) va Click (callback)
 *
 * Bu modul **haqiqiy protokollarni** amalga oshiradi: Payme merchant API
 * metodlari va Click prepare/complete callback'i. Kalitlar `.env` da
 * bo‘lmasa endpoint 503 `notConfigured` qaytaradi — soxta "to‘landi"
 * javobi hech qachon berilmaydi.
 *
 *   PAYME_MERCHANT_ID, PAYME_KEY (yoki PAYME_TEST_KEY)
 *   CLICK_SERVICE_ID, CLICK_MERCHANT_ID, CLICK_SECRET_KEY
 *
 * Hisob-faktura raqami (`inv.no`, masalan INV-2026-0007) provayderdagi
 * `order_id` / `merchant_trans_id` bo‘lib xizmat qiladi. Summa Payme'da
 * **tiyin**da (so‘m × 100), Click'da so‘mda keladi.
 *
 * Tranzaksiyalar `DATA_DIR/payments/<provider>/<id>.json` da saqlanadi —
 * provayder qayta so‘rov yuborsa (idempotentlik) shu yozuvdan javob beriladi.
 * ─────────────────────────────────────────────────────────────
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { markPaid, type Account, type BillingInvoice } from '@/lib/billing';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), '.data');
const env = (k: string) => process.env[k] || '';

export type Provider = 'payme' | 'click';

export const paymeConfigured = () => Boolean(env('PAYME_MERCHANT_ID') && (env('PAYME_KEY') || env('PAYME_TEST_KEY')));
export const clickConfigured = () => Boolean(env('CLICK_SERVICE_ID') && env('CLICK_SECRET_KEY'));

/** Payme tranzaksiya holatlari (spetsifikatsiya bo‘yicha). */
export const PAYME_STATE = { created: 1, performed: 2, cancelled: -1, cancelledAfterPerform: -2 } as const;

export interface PaymentTx {
  id: string;
  provider: Provider;
  invoiceNo: string;
  accountId: string;
  /** Tiyin (Payme) yoki so‘m (Click) — provayderdagi valyuta birligi */
  amount: number;
  state: number;
  createTime: number;
  performTime: number;
  cancelTime: number;
  reason?: number;
  /** To‘lovdan oldingi obuna — bekor qilishda qaytarish uchun */
  prevSubscription?: Account['subscription'];
  prevInvoiceStatus?: BillingInvoice['status'];
}

// ─── To‘lov → hisob indeksi ───────────────────────────────────
//
// Webhook'da faqat `order_id` (hisob-faktura raqami) keladi, hisob ID esa
// yo‘q. Shuning uchun hisob-faktura yaratilganda `.data/orders/<no>.json`
// ga {accountId} yoziladi. Indeks topilmasa (eski hisob-fakturalar) —
// `accounts/` papkasi bir marta skanerlanadi.

const DATA_DIR_ = () => process.env.DATA_DIR || path.join(process.cwd(), '.data');
const orderPath = (no: string) => path.join(DATA_DIR_(), 'orders', `${no.replace(/[^\w-]/g, '')}.json`);

export async function rememberOrder(accountId: string, invoiceNo: string): Promise<void> {
  const p = orderPath(invoiceNo);
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, JSON.stringify({ accountId, invoiceNo, at: new Date().toISOString() }));
}

export async function lookupOrder(invoiceNo: string): Promise<string | null> {
  try {
    const j = JSON.parse(await fs.readFile(orderPath(invoiceNo), 'utf8')) as { accountId?: string };
    if (j?.accountId) return j.accountId;
  } catch { /* indeks yo‘q — pastdagi skan */ }
  try {
    const dir = path.join(DATA_DIR_(), 'accounts');
    for (const f of await fs.readdir(dir)) {
      if (!f.endsWith('.json')) continue;
      const acc = JSON.parse(await fs.readFile(path.join(dir, f), 'utf8')) as Account;
      if (acc?.invoices?.some((i) => i.no === invoiceNo || i.id === invoiceNo)) {
        await rememberOrder(acc.id, invoiceNo).catch(() => {});
        return acc.id;
      }
    }
  } catch { /* papka yo‘q */ }
  return null;
}

const txPath = (provider: Provider, id: string) => path.join(DATA_DIR, 'payments', provider, `${id.replace(/[^\w-]/g, '')}.json`);

export async function readTx(provider: Provider, id: string): Promise<PaymentTx | null> {
  try { return JSON.parse(await fs.readFile(txPath(provider, id), 'utf8')) as PaymentTx; } catch { return null; }
}

export async function writeTx(tx: PaymentTx): Promise<void> {
  const p = txPath(tx.provider, tx.id);
  await fs.mkdir(path.dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(tx, null, 2));
  await fs.rename(tmp, p);
}

/** Hisob-fakturani raqami yoki ID bo‘yicha topish. */
export function findInvoice(acc: Account, key: string): BillingInvoice | undefined {
  const k = String(key || '').trim();
  return acc.invoices.find((i) => i.no === k || i.id === k);
}

export const sumToTiyin = (soM: number) => Math.round(soM * 100);
export const tiyinToSum = (tiyin: number) => Math.round(tiyin) / 100;

/** Payme xato kodlari (merchant API spetsifikatsiyasi). */
export const PAYME_ERR = {
  auth: -32504,
  method: -32601,
  parse: -32700,
  orderNotFound: -31050,
  orderPaid: -31051,
  orderCancelled: -31052,
  amountMismatch: -31001,
  txNotFound: -31003,
  txBusy: -31008,
  cantPerform: -31008,
} as const;

const TXT: Record<number, string> = {
  [-32504]: 'Ruxsat yo‘q — avtorizatsiya kaliti mos emas.',
  [-32601]: 'Metod topilmadi.',
  [-32700]: 'So‘rov formati noto‘g‘ri.',
  [-31050]: 'Hisob-faktura topilmadi.',
  [-31051]: 'Bu hisob-faktura allaqachon to‘langan.',
  [-31052]: 'Hisob-faktura bekor qilingan.',
  [-31001]: 'Summa hisob-faktura summasi bilan mos emas.',
  [-31003]: 'Tranzaksiya topilmadi.',
  [-31008]: 'Bu hisob-faktura uchun faol tranzaksiya mavjud.',
};

export const paymeError = (code: number, id: unknown = null) => ({
  jsonrpc: '2.0' as const,
  id,
  error: { code, message: { uz: TXT[code] ?? 'Xatolik', ru: TXT[code] ?? 'Ошибка', en: TXT[code] ?? 'Error' } },
});
export const paymeOk = (id: unknown, result: unknown) => ({ jsonrpc: '2.0' as const, id, result });

/** Payme Basic-auth: login `Paycom`, parol — kalit. */
export function checkPaymeAuth(header: string | null): boolean {
  if (!header?.startsWith('Basic ')) return false;
  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const [login, key] = decoded.split(':');
  const expected = env('PAYME_KEY') || env('PAYME_TEST_KEY');
  return login === 'Paycom' && !!key && key === expected;
}

/**
 * To‘lovni hisobga olish: hisob-faktura `paid`, obuna faollashadi.
 * `markPaid` dan keyin `ref` provayder identifikatoriga almashtiriladi
 * (u yerda "TEST-…" yoziladi).
 */
export async function applyPayment(acc: Account, inv: BillingInvoice, provider: Provider, ref: string, today: string) {
  const prev = { subscription: JSON.parse(JSON.stringify(acc.subscription)) as Account['subscription'], status: inv.status };
  const r = markPaid(acc, inv.id, today);
  if (!r.ok) return { ok: false as const, error: r.error };
  const live = acc.invoices.find((i) => i.id === inv.id)!;
  live.ref = `${provider}:${ref}`;
  return { ok: true as const, invoice: live, prev };
}

/** Bekor qilishda obunani to‘lovdan oldingi holatga qaytarish. */
export function revertPayment(acc: Account, invoiceNo: string, tx: PaymentTx) {
  const inv = acc.invoices.find((i) => i.no === invoiceNo || i.id === invoiceNo);
  if (inv) { inv.status = tx.prevInvoiceStatus ?? 'void'; inv.paidAt = undefined; inv.ref = `${tx.provider}:cancelled`; }
  if (tx.prevSubscription) acc.subscription = tx.prevSubscription;
}

// ─── Click ────────────────────────────────────────────────────

/** Click imzo satri: md5(...) — spetsifikatsiya bo‘yicha maydonlar tartibi. */
export function clickSign(p: {
  clickTransId: string; serviceId: string; secretKey: string; merchantTransId: string;
  merchantPrepareId?: string; amount: string; action: string; signTime: string;
}): string {
  const parts = [p.clickTransId, p.serviceId, p.secretKey, p.merchantTransId];
  if (p.merchantPrepareId !== undefined) parts.push(p.merchantPrepareId);
  parts.push(p.amount, p.action, p.signTime);
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createHash } = require('node:crypto') as typeof import('node:crypto');
  return createHash('md5').update(parts.join('')).digest('hex');
}

export const CLICK_ERR = {
  ok: 0,
  signError: -1,
  amountMismatch: -2,
  orderNotFound: -3,
  alreadyPaid: -4,
  orderBusy: -5,
  txNotFound: -6,
  failed: -7,
  pending: -8,
  cancelled: -9,
} as const;
