/**
 * ─────────────────────────────────────────────────────────────
 * OCHIQ HOLAT — "sayt to‘g‘ri sozlanganmi?"
 *
 * Nega kerak: `/api/ai/ask?health=1` faqat hisobga kirgan foydalanuvchiga
 * javob beradi. Natijada deploydan keyin "Gemini ishlayaptimi?" degan
 * savolga javob olish uchun hisob yaratish kerak bo‘lardi.
 *
 * Bu endpoint **maxfiy ma’lumot bermaydi**:
 *   • kalit qiymati — hech qachon;
 *   • kalit bor/yo‘qligi, model nomi — bor (bu maxfiy emas);
 *   • saqlash drayveri va vaqtinchalikmi — bor.
 *
 * Ataylab `reachable` (Gemini'ga haqiqiy so‘rov) bu yerda **yo‘q**:
 * avtorizatsiyasiz tashqi so‘rov kvotani yoqib yuborishi mumkin.
 * Uni hisob bilan `?health=1` tekshiradi.
 * ─────────────────────────────────────────────────────────────
 */
import { NextResponse } from 'next/server';
import { geminiConfigured, geminiModel } from '@/lib/ai/gemini';
import { storageInfo } from '@/lib/storage';
import { rateLimit, clientIp } from '@/lib/billing/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const rl = rateLimit(`status:${clientIp(req)}`, 120, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: 'Juda ko‘p so‘rov' }, { status: 429 });

  const storage = storageInfo();
  const configured = geminiConfigured();

  return NextResponse.json(
    {
      ok: true,
      app: 'FINEXPERT',
      ai: {
        engine: configured ? 'gemini' : 'rules',
        geminiConfigured: configured,
        model: configured ? geminiModel() : null,
      },
      storage: { driver: storage.driver, ephemeral: storage.ephemeral, warning: storage.warning },
      checks: {
        aiReady: configured,
        storageDurable: !storage.ephemeral,
      },
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}
