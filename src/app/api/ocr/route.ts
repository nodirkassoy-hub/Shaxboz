/**
 * HUJJATDAN MA'LUMOT AJRATISH — server tomoni
 *
 * Ikki rejim:
 *  • `text` — foydalanuvchi matn yuboradi (PDF dan nusxa yoki qo'lda kiritilgan
 *    matn). Maydonlar serverda ajratiladi — natija darhol qaytadi.
 *  • `image` — rasm/PDF yuboriladi. `OCR_URL` + `OCR_API_KEY` bo'lsa tashqi
 *    OCR xizmatiga uzatiladi va matn qaytadi. Sozlanmagan bo'lsa **501** va
 *    UI ochiq aytadi: provayder ulanmagan. Soxta natija qaytarilmaydi.
 *
 * Kalitlar faqat serverda. Autentifikatsiya, hajm va chastota cheklangan.
 */
import { NextResponse } from 'next/server';
import { loadAccount, rateLimit, clientIp } from '@/lib/billing/server';
import { ocrFromText, extractFields, detectKind } from '@/lib/ocr';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_TEXT = 60_000;
const MAX_FILE = 12 * 1024 * 1024;

export async function GET() {
  // Provayder holati — UI "ulanmagan" deb ochiq yozadi
  const provider = Boolean(process.env.OCR_URL && process.env.OCR_API_KEY);
  return NextResponse.json(
    {
      provider: provider ? String(process.env.OCR_PROVIDER || 'custom') : null,
      // Matn qatlami har doim ishlaydi (provayder kerak emas)
      textExtraction: true,
      imageExtraction: provider,
      languages: ['uz', 'ru', 'en'],
      note: provider
        ? 'Rasm/PDF OCR provayderi ulangan.'
        : 'Rasm/PDF OCR provayderi ulanmagan — matnli hujjat (nusxa qilingan matn) va qo‘lda kiritish ishlaydi.',
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ ok: false, error: 'Avtorizatsiya kerak' }, { status: 401 });

  const rl = rateLimit(`ocr:${clientIp(req)}:${acc.id}`, 20, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: 'Juda ko‘p so‘rov — birozdan keyin urinib ko‘ring', retryAfter: rl.retryAfter }, { status: 429 });

  const ctype = req.headers.get('content-type') || '';

  // ── 1. Matn rejimi (JSON) ──
  if (ctype.includes('application/json')) {
    let body: { text?: string };
    try { body = (await req.json()) as typeof body; } catch { return NextResponse.json({ ok: false, error: 'JSON noto‘g‘ri' }, { status: 400 }); }
    const text = String(body.text || '').slice(0, MAX_TEXT);
    if (!text.trim()) return NextResponse.json({ ok: false, source: 'none', error: 'Matn yuborilmadi', fields: [] }, { status: 422 });
    return NextResponse.json(ocrFromText(text), { headers: { 'cache-control': 'no-store' } });
  }

  // ── 2. Fayl rejimi (multipart) ──
  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ ok: false, error: 'multipart/form-data yoki JSON kutilgan' }, { status: 400 }); }
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ ok: false, error: '«file» maydoni kerak' }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ ok: false, error: 'Bo‘sh fayl' }, { status: 422 });
  if (file.size > MAX_FILE) return NextResponse.json({ ok: false, error: `Fayl hajmi ${MAX_FILE / 1048576} MB dan oshmasligi kerak` }, { status: 413 });

  const url = process.env.OCR_URL;
  const key = process.env.OCR_API_KEY;
  if (!url || !key) {
    return NextResponse.json({
      ok: false, source: 'none', notConfigured: true, fields: [],
      error: 'Rasm/PDF OCR provayderi sozlanmagan (OCR_URL). Matnli hujjat matnini “Matn” maydoniga qo‘yib ajratish mumkin, yoki qiymatlarni qo‘lda kiriting.',
    }, { status: 501 });
  }

  try {
    const up = new FormData();
    up.append('file', file, file.name || 'document');
    up.append('language', String((form.get('lang') as string) || 'uz').slice(0, 2));
    const res = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: up });
    if (!res.ok) {
      console.error('[ocr]', res.status, (await res.text().catch(() => '')).slice(0, 300));
      return NextResponse.json({ ok: false, source: 'none', fields: [], error: 'OCR xizmati javob bermadi — qo‘lda kiritishni ishlating.' }, { status: 502 });
    }
    const json = (await res.json()) as { text?: string; lines?: { text: string }[] };
    const text = String(json.text || json.lines?.map((l) => l.text).join('\n') || '').slice(0, MAX_TEXT).trim();
    if (!text) {
      return NextResponse.json({ ok: false, source: 'provider', fields: [], error: 'OCR xizmati matn ajratmadi — hujjat sifati past bo‘lishi mumkin.' }, { status: 200 });
    }
    const fields = extractFields(text);
    return NextResponse.json({
      ok: fields.some((f) => f.value), source: 'provider', rawText: text, fields,
      kind: detectKind(text), stats: { chars: text.length, lines: text.split('\n').filter(Boolean).length },
    }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('[ocr]', e);
    return NextResponse.json({ ok: false, source: 'none', fields: [], error: 'OCR xizmatiga ulanib bo‘lmadi.' }, { status: 502 });
  }
}
