/**
 * ─────────────────────────────────────────────────────────────
 * TO‘LOV PROVAYDERLARI (ajratilgan modul)
 *
 * Har bir provayder — alohida adapter. Hozir **TEST REJIMI**:
 * haqiqiy pul yechilmaydi, tashqi tarmoqqa so‘rov ketmaydi va
 * foydalanuvchiga bu holat aniq ko‘rsatiladi (UI'da "TEST" belgisi).
 *
 * Haqiqiy kalitlar `.env` orqali ulanadi (kodda hech qachon yozilmaydi):
 *   PAYME_MERCHANT_ID, PAYME_KEY, PAYME_TEST_KEY
 *   CLICK_SERVICE_ID, CLICK_MERCHANT_ID, CLICK_SECRET_KEY
 *   UZUM_MERCHANT_ID, UZUM_SECRET_KEY
 *   BANK_INN, BANK_ACCOUNT, BANK_MFO, BANK_NAME
 *
 * Provayder "live" bo‘lishi uchun `isLive()` true qaytishi va
 * `createPayment()` haqiqiy API chaqiruvini bajarishi kerak.
 * ─────────────────────────────────────────────────────────────
 */
import type { PaymentMethod } from './index';

export interface PaymentIntent {
  /** Provayderdagi to‘lov identifikatori */
  ref: string;
  /** Foydalanuvchini yo‘naltirish manzili (onlayn to‘lovlarda) */
  redirectUrl?: string;
  /** Bank o‘tkazmasi uchun rekvizitlar */
  bank?: { name: string; inn: string; account: string; mfo: string; purpose: string };
  status: 'pending' | 'requires_action';
  /** Test rejimida yaratilgan */
  test: boolean;
  provider: PaymentMethod;
}

export interface ProviderInfo {
  id: PaymentMethod;
  name: string;
  /** Haqiqiy kalitlar o‘rnatilganmi */
  live: boolean;
  /** Test rejimida to‘lov qanday "tasdiqlanadi" */
  note: string;
}

const env = (k: string) => (typeof process !== 'undefined' ? process.env[k] : undefined) || '';

export function isLive(method: PaymentMethod): boolean {
  switch (method) {
    case 'payme': return Boolean(env('PAYME_MERCHANT_ID') && (env('PAYME_KEY') || env('PAYME_TEST_KEY')));
    case 'click': return Boolean(env('CLICK_SERVICE_ID') && env('CLICK_SECRET_KEY'));
    case 'uzum': return Boolean(env('UZUM_MERCHANT_ID') && env('UZUM_SECRET_KEY'));
    case 'bank': return Boolean(env('BANK_INN') && env('BANK_ACCOUNT'));
    default: return false;
  }
}

export const PROVIDERS: ProviderInfo[] = [
  { id: 'payme', name: 'Payme', live: isLive('payme'), note: 'Karta orqali onlayn to‘lov' },
  { id: 'click', name: 'Click', live: isLive('click'), note: 'Click Up yoki bank kartasi' },
  { id: 'uzum', name: 'Uzum Pay', live: isLive('uzum'), note: 'Uzum hisobi orqali' },
  { id: 'bank', name: 'Bank o‘tkazmasi', live: isLive('bank'), note: 'Yuridik shaxslar uchun hisob-faktura' },
];

/** Umumiy test rejimi indikatori (UI uchun). */
export const TEST_MODE = !PROVIDERS.some((p) => p.live);

const bankDetails = () => ({
  name: env('BANK_NAME') || 'ATB “O‘zbekiston sanoat-qurilish banki” (demo)',
  inn: env('BANK_INN') || '201 122 334',
  account: env('BANK_ACCOUNT') || '2020 8000 1234 5678 9001',
  mfo: env('BANK_MFO') || '00401',
});

/**
 * To‘lovni boshlash. TEST rejimida — soxta muvaffaqiyat YO‘Q: `pending` holati
 * qaytadi, foydalanuvchi "Test to‘lovni tasdiqlash" tugmasini bosishi kerak
 * (bu ham UI'da aniq belgilangan). Shunda demo bilan haqiqiy to‘lov
 * aralashmaydi.
 */
export async function createPayment(method: PaymentMethod, opts: { amount: number; invoiceNo: string; planName: string }): Promise<PaymentIntent> {
  const test = !isLive(method);
  if (method === 'bank') {
    return {
      ref: `bank_${opts.invoiceNo}_${Date.now().toString(36)}`,
      status: 'pending',
      test,
      provider: method,
      bank: { ...bankDetails(), purpose: `${opts.planName} tarifi, hisob-faktura ${opts.invoiceNo}` },
    };
  }
  if (test) {
    return {
      ref: `test_${method}_${opts.invoiceNo}_${Date.now().toString(36)}`,
      status: 'pending',
      test: true,
      provider: method,
    };
  }
  // ── HAQIQIY PROVAYDER (kalitlar o‘rnatilgan) ──
  // To‘lovni faqat webhook tasdiqlaydi (`/api/payments/<provider>`), shuning
  // uchun bu yerda `pending` + yo‘naltirish havolasi qaytadi. "To‘landi"
  // degan javob HECH QACHON berilmaydi.
  const ref = `${method}_${opts.invoiceNo}_${Date.now().toString(36)}`;

  if (method === 'payme') {
    // Payme checkout: base64("m=<merchant>;ac.order_id=<no>;a=<tiyin>;l=uz;c=<return>")
    const params = [
      `m=${env('PAYME_MERCHANT_ID')}`,
      `ac.order_id=${opts.invoiceNo}`,
      `a=${Math.round(opts.amount * 100)}`,
      'l=uz',
      `c=${env('APP_URL') || ''}`,
    ].join(';');
    const url = `https://checkout.paycom.uz/${Buffer.from(params, 'utf8').toString('base64')}`;
    return { ref, status: 'requires_action', test: false, provider: method, redirectUrl: url };
  }

  if (method === 'click') {
    // Click Shop API: https://my.click.uz/services/pay?service_id=..&merchant_id=..&amount=..&transaction_param=<no>
    const q = new URLSearchParams({
      service_id: env('CLICK_SERVICE_ID'),
      merchant_id: env('CLICK_MERCHANT_ID'),
      amount: String(opts.amount),
      transaction_param: opts.invoiceNo,
    });
    return { ref, status: 'requires_action', test: false, provider: method, redirectUrl: `https://my.click.uz/services/pay?${q.toString()}` };
  }

  if (method === 'uzum') {
    // Uzum merchant kabinetidagi to‘lov havolasi `.env` orqali beriladi.
    const base = env('UZUM_PAY_URL');
    if (!base) throw new Error('UZUM_PAY_URL o‘rnatilmagan — Uzum to‘lov havolasini .env ga qo‘shing.');
    const q = new URLSearchParams({ amount: String(opts.amount), order: opts.invoiceNo });
    return { ref, status: 'requires_action', test: false, provider: method, redirectUrl: `${base}?${q.toString()}` };
  }

  throw new Error(`${method} uchun to‘lov havolasi aniqlanmagan.`);
}

/** To‘lov holatini tekshirish (webhook/callback orqali). */
export async function checkPayment(method: PaymentMethod, ref: string): Promise<'pending' | 'paid' | 'failed'> {
  if (!isLive(method)) return 'pending';
  void ref;
  return 'pending';
}
