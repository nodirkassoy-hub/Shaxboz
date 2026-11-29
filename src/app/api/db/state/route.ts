/**
 * ISH MAYDONI HOLATI — hisob bo‘yicha serverda saqlash
 *
 * Muammo: avval barcha operatsiyalar faqat brauzer `localStorage`ida edi —
 * boshqa qurilmada yoki brauzer tozalangandan keyin barcha yozuvlar
 * yo‘qolardi.
 *
 * Yechim: ish maydoni **deterministik demo bazasi + amallar jurnali**dan
 * hosil bo‘ladi. Shu sababli serverda jurnalning o‘zini saqlash yetarli:
 *   GET  → `{rev, log}`  (jurnal bo‘sh bo‘lsa — yangi hisob)
 *   POST → `{log, rev}`  (butun jurnal; `rev` optimistik qulf)
 *
 * Xavfsizlik:
 *  • faqat autentifikatsiya qilingan hisob o‘z holatini o‘qiydi/yozadi;
 *  • amal turi **allowlist** bo‘yicha tekshiriladi (noma’lum amal rad etiladi);
 *  • har bir yozuv hajmi va jurnalning umumiy hajmi cheklangan;
 *  • `rev` mos kelmasa 409 — ikkinchi qurilma tasodifan ustiga yozmaydi;
 *  • har saqlash audit jurnaliga tushadi.
 */
import { NextResponse } from 'next/server';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { loadAccount, rateLimit, clientIp } from '@/lib/billing/server';
import { audit } from '@/lib/billing/persist';
import { ACTIONS } from '@/lib/actions';

export const dynamic = 'force-dynamic';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), '.data');
const MAX_ENTRIES = 4000;
const MAX_LOG_BYTES = 3_000_000;
const MAX_ENTRY_BYTES = 20_000;

type LogEntry = { type: string; payload: unknown; ctx?: { user?: string; role?: string; date?: string; time?: string } };

const dirOf = (accId: string) => path.join(DATA_DIR, 'workspace');
const fileOf = (accId: string) => path.join(dirOf(accId), `${accId.replace(/[^\w-]/g, '')}.json`);

interface State { rev: number; log: LogEntry[]; updatedAt: string }

/** Amallar registri — noma’lum turdagi yozuv qabul qilinmaydi. */
const ALLOWED = new Set(Object.keys(ACTIONS));

function shapeError(log: unknown): string | null {
  if (!Array.isArray(log)) return 'log massiv bo‘lishi kerak';
  if (log.length > MAX_ENTRIES) return `jurnal juda katta (${log.length} > ${MAX_ENTRIES})`;
  for (const [i, e] of log.entries()) {
    if (!e || typeof e !== 'object') return `${i}-yozuv obyekt emas`;
    const type = (e as LogEntry).type;
    if (typeof type !== 'string' || !type) return `${i}-yozuvda "type" yo‘q`;
    if (!ALLOWED.has(type)) return `${i}-yozuv: noma’lum amal "${type}"`;
    if ('payload' in e && (e as LogEntry).payload !== undefined && JSON.stringify((e as LogEntry).payload).length > MAX_ENTRY_BYTES) {
      return `${i}-yozuv hajmi juda katta`;
    }
  }
  return null;
}

async function read(accId: string): Promise<State> {
  try {
    const raw = await readFile(fileOf(accId), 'utf8');
    const parsed = JSON.parse(raw) as Partial<State>;
    return { rev: Number(parsed.rev) || 0, log: Array.isArray(parsed.log) ? parsed.log : [], updatedAt: String(parsed.updatedAt || '') };
  } catch {
    return { rev: 0, log: [], updatedAt: '' };
  }
}

export async function GET(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ error: 'Avtorizatsiya kerak' }, { status: 401, headers: { 'cache-control': 'no-store' } });
  const st = await read(acc.id);
  const etag = `"ws-${createHash('sha1').update(`${acc.id}:${st.rev}`).digest('hex').slice(0, 16)}"`;
  if (req.headers.get('if-none-match') === etag) return new NextResponse(null, { status: 304, headers: { etag } });
  return NextResponse.json({ rev: st.rev, log: st.log, updatedAt: st.updatedAt, max: MAX_ENTRIES }, { headers: { 'cache-control': 'no-store', etag } });
}

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ error: 'Avtorizatsiya kerak' }, { status: 401 });

  const rl = rateLimit(`ws:${clientIp(req)}:${acc.id}`, 120, 60_000);
  if (!rl.ok) return NextResponse.json({ error: 'Juda ko‘p so‘rov', retryAfter: rl.retryAfter }, { status: 429, headers: { 'retry-after': String(rl.retryAfter) } });

  let body: { log?: unknown; rev?: unknown };
  try {
    body = (await req.json()) as { log?: unknown; rev?: unknown };
  } catch {
    return NextResponse.json({ error: 'JSON noto‘g‘ri' }, { status: 400 });
  }

  const err = shapeError(body.log);
  if (err) return NextResponse.json({ error: err }, { status: 422 });

  const log = body.log as LogEntry[];
  const serialized = JSON.stringify(log);
  if (serialized.length > MAX_LOG_BYTES) return NextResponse.json({ error: 'Jurnal hajmi oshib ketdi. Demo ma’lumotni tiklang.' }, { status: 413 });

  const current = await read(acc.id);
  const clientRev = Number(body.rev);
  if (Number.isFinite(clientRev) && clientRev !== current.rev) {
    return NextResponse.json(
      { error: 'Holat boshqa qurilmada o‘zgargan', rev: current.rev, log: current.log },
      { status: 409, headers: { 'cache-control': 'no-store' } },
    );
  }

  const next: State = { rev: current.rev + 1, log, updatedAt: new Date().toISOString() };
  try {
    await mkdir(dirOf(acc.id), { recursive: true });
    const tmp = `${fileOf(acc.id)}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tmp, JSON.stringify(next), 'utf8');
    await rename(tmp, fileOf(acc.id));
  } catch (e) {
    console.error('[workspace] saqlab bo‘lmadi', e);
    return NextResponse.json({ error: 'Saqlash imkonsiz' }, { status: 500 });
  }

  void audit({
    accountId: acc.id,
    actor: acc.user?.email,
    action: 'workspace.save',
    target: `rev ${next.rev}`,
    detail: { entries: log.length, bytes: serialized.length },
  });

  return NextResponse.json({ ok: true, rev: next.rev, entries: log.length, updatedAt: next.updatedAt });
}
