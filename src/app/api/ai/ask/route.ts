/**
 * ─────────────────────────────────────────────────────────────
 * AI CFO — SERVER TOMONIDAN JAVOB
 *
 * Muammo: kvota va javob brauzerda hisoblansa, foydalanuvchi uni chetlab
 * o‘ta oladi (localStorage tozalash) va AI so‘rovi serverda umuman
 * hisobga olinmaydi.
 *
 * Yechim: javob **serverda** ham hisoblanadi:
 *  • avtorizatsiya (cookie) majburiy;
 *  • savol limiti serverdagi hisobdan olinadi (`consumeAiQuestion`);
 *  • savol matni serverda tahlil qilinadi (`ask`) — mijoz yuborgan
 *    "javob" qabul qilinmaydi;
 *  • javobdagi raqamlar serverdagi ma’lumotdan chiqadi.
 *
 * LLM (erkin matnli model) ulanmagan — `LLM_URL` bo‘lmasa javob qoidaga
 * asoslangan tahlil dvigatelidan keladi va buni `engine: 'rules'` deb
 * ochiq aytadi. Soxta "AI" javobi yo‘q.
 * ─────────────────────────────────────────────────────────────
 */
import { NextResponse } from 'next/server';
import { ask } from '@/lib/ai';
import { scopeOf } from '@/lib/analytics';
import { consumeAiQuestion, entitlements } from '@/lib/billing';
import { loadAccount, rateLimit, clientIp, todayTashkent } from '@/lib/billing/server';
import { store, audit } from '@/lib/billing/persist';
import { bundledDemo } from '@/data/bundle';
import type { DB } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MAX_Q = 400;

interface Body {
  question?: string;
  brand?: 'trade' | 'factory';
  companyId?: string;
  branchId?: string;
  from?: string;
  to?: string;
  currency?: 'UZS' | 'USD' | 'EUR';
}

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
  // ── Limit serverdagi hisobdan (mijoz yuborgan songa ishonilmaydi) ──
  const quota = consumeAiQuestion(acc, today);
  if (!quota.ok) {
    return NextResponse.json({ ok: false, error: quota.error, left: 0, limit: quota.limit }, { status: 402 });
  }
  await store.put(acc);

  const brand = body.brand === 'factory' ? 'factory' : 'trade';
  const db = bundledDemo(brand).db as unknown as DB;
  const scope = scopeOf(db, { companyId: body.companyId || 'all', branchId: body.branchId || 'all' });
  const period = {
    from: typeof body.from === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.from) ? body.from : `${today.slice(0, 4)}-01-01`,
    to: typeof body.to === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.to) ? body.to : today,
  };
  const answer = normalise(ask(db, scope, (body.currency as 'UZS') || 'UZS', period, question));

  await audit({ accountId: acc.id, actor: acc.user.email, action: 'ai.ask', target: answer.intent, detail: { chars: question.length, left: quota.left } });

  const e = entitlements(acc, today);
  return NextResponse.json(
    { ok: true, answer, intent: answer.intent, left: quota.left, limit: quota.limit, engine: process.env.LLM_URL ? 'llm' : 'rules', aiUsed: e.aiUsed, aiLeft: e.aiLeft },
    { headers: { 'cache-control': 'no-store' } },
  );
}

/**
 * Javob shaklini kafolatlash: UI faqat ma'lum `insight` va `block.kind`
 * qiymatlarini biladi. Kelajakda LLM qo‘shilsa, u ham shu shaklga keltiriladi
 * — noma’lum qiymat butun chatni yiqitmaydi.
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

/** GET — qolgan savollar soni (UI hisoblagichi uchun). */
export async function GET(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ ok: false, error: 'Avtorizatsiya kerak' }, { status: 401 });
  const e = entitlements(acc, todayTashkent());
  return NextResponse.json(
    { ok: true, used: e.aiUsed, left: e.aiLeft, limit: e.aiQuestions, plan: e.planId, status: e.status, engine: process.env.LLM_URL ? 'llm' : 'rules' },
    { headers: { 'cache-control': 'no-store' } },
  );
}
