/**
 * OVOZ XIZMATI HOLATI
 *
 * UI qaysi ovoz qatlami mavjudligini bilishi kerak. Bu yerda **faqat**
 * kalit bor-yo‘qligi aytiladi — kalitlarning o‘zi hech qachon brauzerga
 * yuborilmaydi.
 */
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const tts = Boolean(process.env.VOICE_TTS_URL && process.env.VOICE_API_KEY);
  const stt = Boolean(process.env.VOICE_STT_URL && process.env.VOICE_API_KEY);
  const voices = tts
    ? String(process.env.VOICE_TTS_VOICES || 'nova,alloy,shimmer')
        .split(',').map((v) => ({ id: v.trim(), name: v.trim() })).filter((v) => v.id)
    : [];
  return NextResponse.json(
    { tts, stt, provider: tts || stt ? String(process.env.VOICE_PROVIDER || 'custom') : 'browser', voices, languages: ['uz-UZ', 'ru-RU', 'en-US'] },
    { headers: { 'cache-control': 'no-store' } },
  );
}
