/**
 * ─────────────────────────────────────────────────────────────
 * AI CFO — SERVER TOMONIDAN JAVOB (Gemini + qoida dvigateli)
 *
 * Oqim:
 *  1. Avtorizatsiya (cookie) va serverdagi savol limiti.
 *  2. Haqiqiy moliyaviy kontekst yig‘iladi (`buildFinanceContext`) —
 *     raqamlar tizimdagi provodkalardan hisoblanadi.
 *  3. `GEMINI_API_KEY` bo‘lsa — Gemini **faqat shu kontekst** asosida
 *     javob yozadi. Javobdagi raqamlar faktlar bilan solishtiriladi
 *     (`verifyNumbers`); begona raqam bo‘lsa javob rad etiladi.
 *  4. Gemini yo‘q yoki rad etsa — qoidaga asoslangan `ask()`.
 *  5. Har javobda `engine` maydoni: `gemini` | `rules` — yashirilmaydi.
 *
 * Mijoz yuborgan "javob" hech qachon qabul qilinmaydi: savol matni
 * serverda qayta tahlil qilinadi.
 * ─────────────────────────────────────────────────────────────
 */
import { NextResponse } from 'next/server';
import { ask } from '@/lib/ai';
import { scopeOf } from '@/lib/analytics';
import { consumeAiQuestion, entitlements } from '@/lib/billing';
import { loadAccount, rateLimit, clientIp, todayTashkent } from '@/lib/billing/server';
import { store, audit } from '@/lib/billing/persist';
import { bundledDemo } from '@/data/bundle';
import { geminiConfigured, geminiGenerate, geminiHealth } from '@/lib/ai/gemini';
import { storageInfo } from '@/lib/storage';
import { buildFinanceContext, cfoSystemPrompt, verifyNumbers, pickForIntent, proactiveInsights } from '@/lib/ai/finance-context';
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
  /** Oldingi savollar (ovozli suhbat davomiyligi) — 3 tagacha */
  history?: { role: 'user' | 'model'; text: string }[];
}

const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ ok: false, error: 'Avtorizatsiya kerak' }, { status: 401 });

  const rl = rateLimit(`ai:${clientIp(req)}:${acc.id}`, 40, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: `Juda ko‘p so‘rov. ${rl.retryAfter} soniyadan so‘ng.` }, { status: 429 });

  let body: Body;
  try { body = (await req.json()) as Body; } catch { return NextResponse.json({ ok: false, error: 'JSON noto‘g‘ri' }, { status: 400 }); }
  const question = String(body.question || '').slice(0, MAX_Q).trim();
  if (!question) return NextResponse.json({ ok: false, error: 'Savol bo‘sh' }, { status: 422 });

  const today = todayTashkent();
  const quota = consumeAiQuestion(acc, today);
  if (!quota.ok) {
    return NextResponse.json({ ok: false, error: quota.error, left: 0, limit: quota.limit }, { status: 402 });
  }
  await store.put(acc);

  const brand = body.brand === 'factory' ? 'factory' : 'trade';
  const db = bundledDemo(brand).db as unknown as DB;
  const scope = scopeOf(db, { companyId: body.companyId || 'all', branchId: body.branchId || 'all' });
  const period = {
    from: isDate(body.from) ? body.from : `${today.slice(0, 4)}-01-01`,
    to: isDate(body.to) ? body.to : today,
  };
  const cur = (body.currency === 'USD' || body.currency === 'EUR' ? body.currency : 'UZS');
  const lang: Lang = body.lang === 'ru' || body.lang === 'en' ? body.lang : 'uz';

  const ctx = buildFinanceContext(db, scope, cur, period);
  const ruleAnswer = normalise(ask(db, scope, cur, period, question));

  // ── Gemini ──
  let engine: 'gemini' | 'rules' = 'rules';
  let answer: AiAnswer & { intent: string } = ruleAnswer;
  const intent = ruleAnswer.intent;
  let geminiError: string | undefined;
  let model: string | undefined;
  let verified: { ok: boolean; unknown: number[] } | null = null;
  let latencyMs: number | undefined;

  if (geminiConfigured()) {
    const history = (body.history || []).slice(-4).map((h) => ({ role: h.role === 'model' ? 'model' as const : 'user' as const, text: String(h.text || '').slice(0, 400) }));
    const g = await geminiGenerate({
      system: cfoSystemPrompt(lang),
      messages: [...history, { role: 'user', text: `SAVOL: ${question}\n\n=== KOMPANIYA MA'LUMOTLARI (faqat shu raqamlarni ishlat) ===\n${ctx.briefing}` }],
      temperature: 0.3,
      maxTokens: 700,
    });
    if (g.ok && g.text) {
      model = g.model; latencyMs = g.latencyMs;
      verified = verifyNumbers(g.text, ctx.allowed);
      if (verified.ok) {
        engine = 'gemini';
        answer = { ...ruleAnswer, title: ctx.period.label, blocks: [{ kind: 'fact', text: g.text }], explain: g.text };
      } else {
        geminiError = `Model javobida ma’lumotda yo‘q raqam topildi — javob qabul qilinmadi (${verified.unknown.join(', ')}).`;
      }
    } else {
      geminiError = g.error;
      model = g.model;
      latencyMs = g.latencyMs;
    }
  } else {
    geminiError = 'GEMINI_API_KEY o‘rnatilmagan — qoidaga asoslangan tahlil ishlatildi.';
  }

  await audit({
    accountId: acc.id, actor: acc.user.email, action: 'ai.ask', target: intent,
    detail: { chars: question.length, left: quota.left, engine, model, geminiOk: engine === 'gemini' },
  });

  const e = entitlements(acc, today);
  return NextResponse.json(
    {
      ok: true,
      answer,
      intent,
      engine,
      gemini: {
        configured: geminiConfigured(),
        used: engine === 'gemini',
        model: model || null,
        latencyMs: latencyMs ?? null,
        error: geminiError ?? null,
        numbersVerified: verified ? verified.ok : null,
      },
      context: {
        company: ctx.company,
        period: ctx.period,
        facts: ctx.facts,
        charts: ctx.charts,
        tables: ctx.tables,
        alerts: proactiveInsights(ctx),
        // Savolga moslangan to‘plam — UI to‘g‘ridan-to‘g‘ri shuni chizadi
        pick: pickForIntent(ctx, intent),
      },
      left: quota.left,
      limit: quota.limit,
      aiUsed: e.aiUsed,
      aiLeft: e.aiLeft,
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}

/** GET — holat: tarif, limit, Gemini ulanishi va model. */
export async function GET(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ ok: false, error: 'Avtorizatsiya kerak' }, { status: 401 });
  const e = entitlements(acc, todayTashkent());
  const url = new URL(req.url);
  const health = url.searchParams.get('health') === '1' ? await geminiHealth() : null;
  return NextResponse.json(
    {
      ok: true, used: e.aiUsed, left: e.aiLeft, limit: e.aiQuestions, plan: e.planId, status: e.status,
      engine: geminiConfigured() ? 'gemini' : 'rules',
      gemini: { configured: geminiConfigured(), ...(health || {}) },
      storage: storageInfo(),
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}

/**
 * Javob shaklini kafolatlash: UI faqat ma’lum `insight` va `block.kind`
 * qiymatlarini biladi. Noma’lum qiymat butun chatni yiqitmaydi.
 */
function normalise(a: ReturnType<typeof ask>) {
  const INSIGHTS = ['insight', 'risk', 'opportunity', 'analysis', 'recommendation'] as const;
  const KINDS = ['fact', 'estimate', 'recommendation'] as const;
  return {
    ...a,
    insight: (INSIGHTS as readonly string[]).includes(a.insight) ? a.insight : 'analysis',
    blocks: a.blocks.map((b) => ({
      ...b,
      kind: (KINDS as readonly string[]).includes(b.kind) ? b.kind : 'fact',
    })),
  };
}
