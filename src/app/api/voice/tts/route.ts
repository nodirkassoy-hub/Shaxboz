/**
 * MATN → OVOZ (server tomonida)
 *
 * `VOICE_TTS_URL` + `VOICE_API_KEY` bo‘lsa, matn tashqi TTS xizmatiga
 * yuboriladi va audio bayt sifatida qaytariladi. Kalit **faqat serverda**.
 * Xizmat sozlanmagan bo‘lsa 501 qaytadi — frontend brauzer ovoziga o‘tadi
 * (yashirin "ishlayapti" degan yolg‘on yo‘q).
 *
 * Xavfsizlik: autentifikatsiya shart, matn uzunligi cheklangan, so‘rov
 * chastotasi chegaralangan, xizmat javobi o‘lchami cheklangan.
 */
import { NextResponse } from 'next/server';
import { loadAccount, rateLimit, clientIp } from '@/lib/billing/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MAX_CHARS = 3000;

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ error: 'Avtorizatsiya kerak' }, { status: 401 });

  const rl = rateLimit(`tts:${clientIp(req)}:${acc.id}`, 30, 60_000);
  if (!rl.ok) return NextResponse.json({ error: 'Juda ko‘p ovoz so‘rovi', retryAfter: rl.retryAfter }, { status: 429 });

  const url = process.env.VOICE_TTS_URL;
  const key = process.env.VOICE_API_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: 'Server ovoz xizmati sozlanmagan — brauzer ovozi ishlatiladi', fallback: 'browser' }, { status: 501 });
  }

  let body: { text?: string; lang?: string; speed?: number };
  try { body = (await req.json()) as typeof body; } catch { return NextResponse.json({ error: 'JSON noto‘g‘ri' }, { status: 400 }); }
  const text = String(body.text || '').slice(0, MAX_CHARS).trim();
  if (!text) return NextResponse.json({ error: 'Matn bo‘sh' }, { status: 422 });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.VOICE_TTS_MODEL || 'tts-1',
        input: text,
        voice: process.env.VOICE_TTS_VOICE || 'nova',
        response_format: 'mp3',
        speed: Math.min(1.6, Math.max(0.6, Number(body.speed) || 1)),
      }),
    });
    if (!res.ok) {
      console.error('[voice/tts]', res.status, (await res.text().catch(() => '')).slice(0, 300));
      return NextResponse.json({ error: 'Ovoz xizmati javob bermadi', fallback: 'browser' }, { status: 502 });
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 8 * 1024 * 1024) return NextResponse.json({ error: 'Audio juda katta' }, { status: 413 });
    return new NextResponse(buf, {
      status: 200,
      headers: { 'content-type': res.headers.get('content-type') || 'audio/mpeg', 'cache-control': 'no-store' },
    });
  } catch (e) {
    console.error('[voice/tts]', e);
    return NextResponse.json({ error: 'Ovoz xizmatiga ulanib bo‘lmadi', fallback: 'browser' }, { status: 502 });
  }
}
