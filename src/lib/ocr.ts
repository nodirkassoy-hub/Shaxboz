// ─────────────────────────────────────────────────────────────
// HUJJATDAN MA'LUMOT AJRATISH (OCR)
//
// Ikki qatlam, ikkalasi ham halol:
//
//  1) MATN QATLAMI — hujjatda matn bor bo'lsa (PDF dan nusxa, OCR xizmati
//     javobi, qo'lda kiritilgan matn) undan maydonlar ajratiladi.
//  2) RASM QATLAMI — server OCR xizmati (`OCR_URL` + `OCR_API_KEY`) bo'lsa
//     rasm yuboriladi va matn qaytadi. Xizmat sozlanmagan bo'lsa **501** va
//     UI ochiq aytadi: "OCR provayderi ulanmagan" — soxta natija yo'q.
//
// QAT'IY QOIDA: hech qanday maydon "taxminan" to'ldirilmaydi. Faqat matnda
// ANIQ topilgan qiymat qaytadi; topilmasa `null` va maydon ro'yxatida
// "topilmadi" deb ko'rsatiladi. Har bir maydon yonida manba satri bo'ladi —
// foydalanuvchi tekshira oladi (dalil).
// ─────────────────────────────────────────────────────────────
import type { DocRecord } from './types';

export interface OcrField {
  key: 'stir' | 'invoiceNo' | 'date' | 'amount' | 'vat' | 'party' | 'contractNo' | 'dueDate';
  label: string;
  value: string | null;
  /** Matndagi manba satri (dalil). Topilmasa — null. */
  evidence: string | null;
  /** Ishonch darajasi: faqat naqsh aniqligiga qarab 0..1, taxmin emas. */
  confidence: number;
}

export interface OcrResult {
  ok: boolean;
  /** Qaysi qatlam ishladi. */
  source: 'text' | 'provider' | 'none';
  /** Xato bo'lsa — tushunarli matn (texnik tafsilot server logida). */
  error?: string;
  /** Provayder sozlanmagan — brauzer/qo'lda rejim. */
  notConfigured?: boolean;
  rawText?: string;
  fields: OcrField[];
  kind?: DocRecord['kind'];
  /** Matn uzunligi va qatorlar soni — sifatni baholash uchun. */
  stats?: { chars: number; lines: number };
}

const FIELD_LABEL: Record<OcrField['key'], string> = {
  stir: 'STIR (soliq raqami)',
  invoiceNo: 'Hisob-faktura raqami',
  date: 'Hujjat sanasi',
  dueDate: 'To‘lov muddati',
  amount: 'Jami summa',
  vat: 'QQS summasi',
  party: 'Kontragent nomi',
  contractNo: 'Shartnoma raqami',
};

/** Pul summasini raqamga: "1 234 567,89" / "1,234,567.89" / "1234567" → 1234567.89 */
export function parseMoney(s: string): number | null {
  const t = s.replace(/[^\d.,]/g, '');
  if (!t) return null;
  // Oxirgi ajratgich kasr bo'lsa (2 xona) — kasr; aks holda mingliklar ajratgichi
  const lastSep = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'));
  let norm: string;
  if (lastSep > -1 && t.length - lastSep - 1 === 2 && (t.match(/[.,]/g) || []).length >= 1) {
    norm = t.slice(0, lastSep).replace(/[.,]/g, '') + '.' + t.slice(lastSep + 1);
  } else {
    norm = t.replace(/[.,]/g, '');
  }
  const n = Number(norm);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Sanani ISO (YYYY-MM-DD) ga: 12.03.2026 / 12/03/2026 / 2026-03-12 / "12 mart 2026" */
export function parseDate(s: string): string | null {
  const t = s.trim();
  let m = /(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/.exec(t);
  if (m) {
    const d = m[1].padStart(2, '0'); const mo = m[2].padStart(2, '0');
    if (+mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31) return `${m[3]}-${mo}-${d}`;
  }
  const months: Record<string, string> = { yanvar: '01', fevral: '02', mart: '03', aprel: '04', may: '05', iyun: '06', iyul: '07', avgust: '08', sentabr: '09', sentyabr: '09', oktabr: '10', noyabr: '11', dekabr: '12' };
  m = /(\d{1,2})\s+([a-zA-Zа-яА-Яʻ‘’']+)\s+(\d{4})/.exec(t);
  if (m) {
    const mo = months[m[2].toLowerCase()];
    if (mo) return `${m[3]}-${mo}-${m[1].padStart(2, '0')}`;
  }
  return null;
}

/** Hujjat turini matndan aniqlash — faqat aniq kalit so'zlar. */
export function detectKind(text: string): DocRecord['kind'] | undefined {
  const t = text.toLowerCase();
  if (/hisob-faktura|счёт-фактура|счет-фактура|invoice/.test(t)) return 'invoice';
  if (/shartnoma|договор|contract/.test(t)) return 'contract';
  if (/dalolatnoma|акт\b/.test(t)) return 'act';
  if (/yuk xati|накладная/.test(t)) return 'waybill';
  if (/solishtirma|сверка/.test(t)) return 'reconciliation';
  return undefined;
}

/**
 * Matndan maydonlarni ajratish.
 * Har bir maydon uchun naqsh **aniq** bo'lishi shart; topilmasa null.
 */
export function extractFields(raw: string): OcrField[] {
  const text = raw.replace(/\r/g, '');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const find = (re: RegExp): { value: string; line: string } | null => {
    const m = re.exec(text);
    if (!m) return null;
    const line = lines.find((l) => re.test(l)) || m[0];
    return { value: (m[1] ?? m[0]).trim(), line };
  };
  const f: OcrField[] = [];
  const push = (key: OcrField['key'], hit: { value: string; line: string } | null, conf = 0.9, transform?: (v: string) => string | null) => {
    const value = hit ? (transform ? transform(hit.value) : hit.value) : null;
    f.push({ key, label: FIELD_LABEL[key], value: value ?? null, evidence: hit && value ? hit.line.slice(0, 160) : null, confidence: value ? conf : 0 });
  };

  // STIR — 9 xonali raqam (O'zbekiston yuridik shaxs)
  push('stir', (() => {
    const m = /(?:stir|инн|inn|солиқ|soliq)[^\d]{0,12}(\d[\d\s]{7,12}\d)/i.exec(text);
    if (!m) return null;
    return { value: m[1].replace(/\s/g, ''), line: m[0].slice(0, 160) };
  })(), 0.85, (v) => (/^\d{9}$/.test(v) ? v : null));

  // Hisob-faktura raqami
  push('invoiceNo', find(/(?:hisob[-\s]?faktura|счёт[-\s]?фактура|счет[-\s]?фактура|invoice)\s*(?:№|no\.?|#|номер)?\s*[:№]?\s*([A-Za-z0-9\-\/]{3,20})/i), 0.8);

  // Shartnoma raqami
  push('contractNo', find(/(?:shartnoma|договор|contract)\s*(?:№|no\.?|#)?\s*[:№]?\s*([A-Za-z0-9\-\/]{3,20})/i), 0.8);

  // Sana
  push('date', find(/(?:sana|дата|date)\s*[:№]?\s*([\d]{1,2}[.\/-][\d]{1,2}[.\/-][\d]{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[a-zA-Zа-яА-Яʻ‘’']+\s+\d{4})/i), 0.85, parseDate);

  // To'lov muddati
  push('dueDate', find(/(?:to‘lov muddati|тўлов муддати|срок оплаты|due date|muddat)\s*[:№]?\s*([\d]{1,2}[.\/-][\d]{1,2}[.\/-][\d]{4}|\d{4}-\d{2}-\d{2})/i), 0.8, parseDate);

  // Jami summa — "Jami", "Итого", "Total"
  push('amount', (() => {
    const m = /(?:jami|итого|total|summa|сумма)[^\d]{0,20}([\d][\d\s.,]{2,18}\d)/i.exec(text);
    if (!m) return null;
    return { value: String(parseMoney(m[1]) ?? ''), line: m[0].slice(0, 160) };
  })(), 0.85, (v) => (Number(v) > 0 ? v : null));

  // QQS summasi. Diqqat: "QQS 12%" — bu STAVKA, summa emas. Shuning uchun
  //  • foizli variant ("12%", "12 %") rad etiladi;
  //  • summa bir necha xonali bo'lishi shart (≥ 4 raqam);
  //  • "QQS (12%): 450 000" kabi holatda ham to'g'ri summa olinadi.
  push('vat', (() => {
    const re = /(?:qqs|ндс|nds|vat)(?:\s*\(?\s*\d{1,2}\s*%\)?)?[^\d%]{0,20}([\d][\d\s.,]{1,18}\d)(\s*%)?/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      if (m[2]) continue;                        // "12%" — stavka
      const digits = m[1].replace(/[^\d]/g, '');
      if (digits.length < 4) continue;           // 12 kabi stavka/qisqa son
      const v = parseMoney(m[1]);
      if (v && v > 0) return { value: String(v), line: m[0].slice(0, 160) };
    }
    return null;
  })(), 0.8, (v) => (Number(v) > 0 ? v : null));

  // Kontragent — "MChJ", "XK", "ООО" bilan tugaydigan qator
  push('party', (() => {
    // "ООО «Ромашка»", "“ELEKTRO QURILMA” MChJ", "MChJ Alfa", "LLC Beta"
    // Diqqat: JS'da `\b` faqat ASCII harflarni biladi — kirill harflaridan keyin
    // chegara ishlamaydi. Shuning uchun "keyingi belgi harf emas" shartidan foydalanamiz.
    const ENT = /(MChJ|XK|AJ|ООО|ОАО|ЗАО|АО|LLC|Ltd|Group|Inc)(?![A-Za-zА-Яа-яЁё])/i;
    const line = lines.find((l) => ENT.test(l) && l.length >= 4 && l.length < 140)
      // "поставщик: ..." kabi yorliq qatorlarini afzal ko'ramiz
      ?? lines.find((l) => /(?:yetkazib beruvchi|buyurtmachi|поставщик|покупатель|kontragent|sotuvchi|xaridor)/i.test(l) && l.length < 140);
    if (!line) return null;
    const cleaned = line
      .replace(/^(?:yetkazib beruvchi|buyurtmachi|поставщик|покупатель|kontragent|sotuvchi|xaridor)[:\s]*/i, '')
      .replace(/[;,.]$/, '')
      .trim();
    // Faqat tashkilot shakli qolib ketmasin
    if (cleaned.length < 4 || /^(MChJ|ООО|LLC|АО|АО)$/i.test(cleaned)) return null;
    return { value: cleaned.slice(0, 90), line };
  })(), 0.7);

  return f;
}

/** Matn qatlamidan to'liq natija. */
export function ocrFromText(raw: string): OcrResult {
  const text = raw.trim();
  if (!text) return { ok: false, source: 'none', error: 'Matn bo‘sh — hujjatdan matn olinmadi.', fields: [] };
  const fields = extractFields(text);
  const found = fields.filter((f) => f.value).length;
  return {
    ok: found > 0, source: 'text', rawText: text, fields,
    kind: detectKind(text),
    stats: { chars: text.length, lines: text.split('\n').filter(Boolean).length },
    error: found === 0 ? 'Matnda biror maydon aniq topilmadi — qiymatlarni qo‘lda kiriting.' : undefined,
  };
}

/** Maydonlardan forma qiymatlari (faqat topilganlar). */
export function fieldsToForm(fields: OcrField[]) {
  const get = (k: OcrField['key']) => fields.find((f) => f.key === k)?.value ?? null;
  const amount = get('amount'); const vat = get('vat');
  return {
    stir: get('stir'),
    invoiceNo: get('invoiceNo'),
    contractNo: get('contractNo'),
    date: get('date'),
    dueDate: get('dueDate'),
    amount: amount ? Number(amount) : null,
    vat: vat ? Number(vat) : null,
    party: get('party'),
  };
}
