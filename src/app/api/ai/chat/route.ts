/**
 * ─────────────────────────────────────────────────────────────
 * AI CFO — SUHBAT ENDPOINTI (Gemini + emotsiya + til)
 *
 * `POST /api/ai/chat`
 *   { question, brand, companyId, branchId, from, to, currency, lang, history }
 * → { ok, answer, speech, emotion, intensity, language, segments, engine, ... }
 *
 * Nega `ask`dan alohida:
 *   • `ask` — buxgalteriya hisobotlari uchun (chart, jadval, KPI);
 *   • `chat` — **jonli suhbat**: qisqa, tabiiy javob + emotsiya + ovoz
 *     segmentlari. Robot shu javobga qarab ifoda o‘zgartiradi.
 *
 * Xavfsizlik:
 *   • `GEMINI_API_KEY` faqat serverda o‘qiladi — brauzerga chiqmaydi;
 *   • javobdagi raqamlar `verifyNumbers` bilan tekshiriladi (o‘ylab
 *     topilgan raqam rad etiladi);
 *   • avtorizatsiya + so‘rov limiti `ask` bilan bir xil.
 * ─────────────────────────────────────────────────────────────
 */
import { NextResponse } from 'next/server';
import { ask } from '@/lib/ai';
import { scopeOf } from '@/lib/analytics';
import { consumeAiQuestion, entitlements } from '@/lib/billing';
import { loadAccount, rateLimit, clientIp, todayTashkent } from '@/lib/billing/server';
import { store, audit } from '@/lib/billing/persist';
import { bundledDemo } from '@/data/bundle';
import { geminiConfigured, geminiGenerate } from '@/lib/ai/gemini';
import { buildFinanceContext, cfoSystemPrompt, verifyNumbers } from '@/lib/ai/finance-context';
import {
  analyseAnswer, emotionForQuestion, emotionSystemPrompt,
  normalizeEmotion, parseGeminiPayload, type SpeechSegment,
} from '@/lib/ai/emotion';
import { EMOTION_LABEL, type Emotion } from '@/components/ai/emotion';
import type { DB } from '@/lib/db';
import type { AiAnswer } from '@/lib/ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_Q = 500;
type Lang = 'uz' | 'ru' | 'en';

interface Body {
  question?: string;
  brand?: 'trade' | 'factory';
  companyId?: string;
  branchId?: string;
  from?: string;
  to?: string;
  currency?: 'UZS' | 'USD' | 'EUR';
  lang?: Lang;
  history?: { role: 'user' | 'model'; text: string }[];
}

const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const pickLang = (v: unknown): Lang => (v === 'ru' || v === 'en' ? v : 'uz');

/** Tilni savol matnidan aniqlash (foydalanuvchi tanlamagan bo‘lsa). */
function detectLang(q: string, fallback: Lang): Lang {
  const s = q.toLowerCase();
  if (/[а-яё]/.test(s)) return 'ru';
  if (/\b(the|what|how|why|is|are|my|our|profit|cash|report)\b/.test(s)) return 'en';
  if (/[o‘'ʻ]|so‘m|foyda|qarz|hisobot|savol/.test(s)) return 'uz';
  return fallback;
}

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ ok: false, error: 'Avtorizatsiya kerak' }, { status: 401 });

  const rl = rateLimit(`aichat:${clientIp(req)}:${acc.id}`, 40, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ ok: false, error: `Juda ko‘p so‘rov. ${rl.retryAfter} soniyadan so‘ng.`, code: 'rate' }, { status: 429 });
  }

  let body: Body;
  try { body = (await req.json()) as Body; } catch {
    return NextResponse.json({ ok: false, error: 'JSON noto‘g‘ri' }, { status: 400 });
  }
  const question = String(body.question || '').slice(0, MAX_Q).trim();
  if (!question) return NextResponse.json({ ok: false, error: 'Savol bo‘sh' }, { status: 422 });

  const today = todayTashkent();
  const quota = consumeAiQuestion(acc, today);
  if (!quota.ok) {
    return NextResponse.json({ ok: false, error: quota.error, left: 0, limit: quota.limit, code: 'quota' }, { status: 402 });
  }
  await store.put(acc);

  const brand = body.brand === 'factory' ? 'factory' : 'trade';
  const db = bundledDemo(brand).db as unknown as DB;
  const scope = scopeOf(db, { companyId: body.companyId || 'all', branchId: body.branchId || 'all' });
  const period = {
    from: isDate(body.from) ? body.from : `${today.slice(0, 4)}-01-01`,
    to: isDate(body.to) ? body.to : today,
  };
  const cur = body.currency === 'USD' || body.currency === 'EUR' ? body.currency : 'UZS';
  const lang = detectLang(question, pickLang(body.lang));

  const ctx = buildFinanceContext(db, scope, cur, period);
  /**
   * Qoidaga asoslangan javob. `ask()` kutilmagan holatda yiqilsa ham
   * suhbat to‘xtamaydi — bo‘sh javob o‘rniga tushunarli xabar beriladi.
   */
  let ruleAnswer: AiAnswer & { intent?: string };
  try {
    ruleAnswer = ask(db, scope, cur, period, question) as AiAnswer & { intent?: string };
  } catch {
    ruleAnswer = {
      title: 'Tahlil qilib bo‘lmadi',
      insight: 'analysis',
      blocks: [{ kind: 'fact', text: 'Bu savol uchun ma’lumotni tayyorlab bo‘lmadi. Savolni boshqacha shaklda bering yoki bo‘limni tanlang.' }],
      metrics: [], actions: [], sources: [], table: undefined, explain: '',
    } as unknown as AiAnswer & { intent?: string };
  }
  const intent = ruleAnswer.intent || 'overview';

  // Savoldan darhol emotsiya — robot "o‘ylayapti" holatiga o‘tishi uchun
  const askedEmotion = emotionForQuestion(question);

  let engine: 'gemini' | 'rules' = 'rules';
  let answerText = ruleAnswer.blocks.map((b) => b.text).join(' ');
  let speech = answerText;
  let geminiEmotion: Emotion | null = null;
  let intensity = 0.6;
  let geminiError: string | undefined;
  let model: string | undefined;
  let latencyMs: number | undefined;
  let numbersVerified: boolean | null = null;

  if (geminiConfigured()) {
    const history = (body.history || []).slice(-4).map((h) => ({
      role: h.role === 'model' ? 'model' as const : 'user' as const,
      text: String(h.text || '').slice(0, 400),
    }));
    const g = await geminiGenerate({
      system: cfoSystemPrompt(lang) + emotionSystemPrompt(),
      messages: [...history, { role: 'user', text: `SAVOL: ${question}\n\n=== KOMPANIYA MA'LUMOTLARI (faqat shu raqamlarni ishlat) ===\n${ctx.briefing}` }],
      temperature: 0.4,
      maxTokens: 800,
      // Gemini JSON rejimi — tuzilgan javob (answer/emotion/speech_text)
      json: true,
    });
    model = g.model;
    latencyMs = g.latencyMs;

    if (g.ok && g.text) {
      const parsed = parseGeminiPayload(g.text);
      if (parsed.answer) {
        const check = verifyNumbers(parsed.answer, ctx.allowed);
        numbersVerified = check.ok;
        if (check.ok) {
          engine = 'gemini';
          answerText = parsed.answer;
          speech = parsed.speech || parsed.answer;
          const em = normalizeEmotion(parsed.emotion);
          if (em) geminiEmotion = em;
          if (typeof parsed.intensity === 'number' && Number.isFinite(parsed.intensity)) {
            intensity = Math.max(0, Math.min(1, parsed.intensity));
          }
        } else {
          geminiError = `Model javobida ma’lumotda yo‘q raqam topildi — qabul qilinmadi (${check.unknown.join(', ')}).`;
        }
      } else {
        geminiError = 'Model bo‘sh javob qaytardi.';
      }
    } else {
      geminiError = g.error;
    }
  } else {
    geminiError = 'GEMINI_API_KEY o‘rnatilmagan — qoidaga asoslangan tahlil ishlatildi.';
  }

  /**
   * Yakuniy emotsiya manbasi:
   *   1. Gemini bergan `emotion` (eng ishonchli);
   *   2. u bo‘lmasa — javob matni tahlili (`heuristic`);
   *   3. u ham bo‘lmasa — savoldan aniqlangan ifoda.
   */
  const analysis = analyseAnswer(speech, geminiEmotion, intensity);
  const emotion: Emotion = geminiEmotion ?? analysis.emotion ?? (askedEmotion === 'thinking' ? 'happy' : askedEmotion);
  const emotionSource: 'gemini' | 'heuristic' = geminiEmotion ? 'gemini' : 'heuristic';
  const segments: SpeechSegment[] = analysis.segments;

  await audit({
    accountId: acc.id, actor: acc.user.email, action: 'ai.chat', target: intent,
    detail: { chars: question.length, left: quota.left, engine, model, emotion, lang },
  });

  const e = entitlements(acc, today);
  return NextResponse.json(
    {
      ok: true,
      /** To‘liq javob (matn) */
      answer: answerText,
      /** Ovozda o‘qiladigan matn */
      speech,
      /** Robot ifodasi */
      emotion,
      /** Emotsiya kuchi 0..1 */
      intensity,
      /** Holat yorlig‘i (o‘zbekcha) */
      emotionLabel: EMOTION_LABEL[emotion],
      /** Savoldan aniqlangan dastlabki ifoda */
      askedEmotion,
      /** Ovoz segmentlari */
      segments,
      /** Til */
      language: lang,
      /** Dvigatel: `gemini` | `rules` — yashirilmaydi */
      engine,
      gemini: {
        configured: geminiConfigured(),
        used: engine === 'gemini',
        model: model || null,
        latencyMs: latencyMs ?? null,
        error: geminiError ?? null,
        numbersVerified,
        emotionSource,
      },
      left: quota.left,
      limit: quota.limit,
      aiLeft: e.aiLeft,
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}

/** GET — endpoint holati (UI "Gemini ulanganmi?" savoliga javob beradi). */
export async function GET(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ ok: false, error: 'Avtorizatsiya kerak' }, { status: 401 });
  return NextResponse.json({
    ok: true,
    configured: geminiConfigured(),
    emotions: true,
    languages: ['uz', 'ru', 'en'],
  }, { headers: { 'cache-control': 'no-store' } });
}
