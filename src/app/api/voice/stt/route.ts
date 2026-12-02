/**
 * OVOZ → MATN (server tomonida, ixtiyoriy)
 *
 * Brauzer `SpeechRecognition` o‘zbekchani yaxshi tushunmasa, audio faylni
 * shu yerga yuborish mumkin. `VOICE_STT_URL` + `VOICE_API_KEY` bo‘lsa,
 * audio Whisper-mos xizmatga uzatiladi va matn qaytariladi.
 */
import { NextResponse } from 'next/server';
import { loadAccount, rateLimit, clientIp } from '@/lib/billing/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ error: 'Avtorizatsiya kerak' }, { status: 401 });
  const rl = rateLimit(`stt:${clientIp(req)}:${acc.id}`, 30, 60_000);
  if (!rl.ok) return NextResponse.json({ error: 'Juda ko‘p so‘rov', retryAfter: rl.retryAfter }, { status: 429 });

  const url = process.env.VOICE_STT_URL;
  const key = process.env.VOICE_API_KEY;
  if (!url || !key) return NextResponse.json({ error: 'Server nutq xizmati sozlanmagan', fallback: 'browser' }, { status: 501 });

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: 'multipart/form-data kutilgan' }, { status: 400 }); }
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: '«file» maydoni kerak' }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ error: 'Bo‘sh fayl' }, { status: 422 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Audio hajmi juda katta' }, { status: 413 });

  try {
    const up = new FormData();
    up.append('file', file, file.name || 'audio.webm');
    up.append('model', process.env.VOICE_STT_MODEL || 'whisper-1');
    up.append('language', String((form.get('lang') as string) || 'uz').slice(0, 2));
    const res = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${key}` }, body: up });
    if (!res.ok) {
      console.error('[voice/stt]', res.status, (await res.text().catch(() => '')).slice(0, 300));
      return NextResponse.json({ error: 'Nutq xizmati javob bermadi', fallback: 'browser' }, { status: 502 });
    }
    const json = (await res.json()) as { text?: string };
    return NextResponse.json({ text: String(json.text || '').trim() }, { headers: { 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('[voice/stt]', e);
    return NextResponse.json({ error: 'Nutq xizmatiga ulanib bo‘lmadi', fallback: 'browser' }, { status: 502 });
  }
}
