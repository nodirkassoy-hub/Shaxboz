import { NextResponse } from 'next/server';
import { loadAccount, todayTashkent, rateLimit, clientIp } from '@/lib/billing/server';
import { store, audit } from '@/lib/billing/persist';
import { sanitize } from '@/lib/validation';
import { ORG_TYPES, ORG_TYPE_MAP, fieldsFor, isOrgType, modulesFor, type OrgType } from '@/lib/config/org';

/**
 * TASHKILOT TURI VA PROFILI
 *
 * GET  /api/billing/organization — joriy profil + tur bo‘yicha modullar
 * PUT  /api/billing/organization — turni tanlash (`{type}`)
 * POST /api/billing/organization — profilni yakunlash (`{type, data}`)
 *
 * Tur **doimiy** saqlanadi va undan keyin interfeys (menyu, dashboard,
 * hisobotlar) shu turga moslashadi. Har bir tur uchun faqat o‘z savollari
 * tekshiriladi — maktabdan "mashinalar soni" so‘ralmaydi.
 */
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) {
    return NextResponse.json(
      { authenticated: false, types: ORG_TYPES.map((t) => ({ id: t.id, name: t.name, desc: t.desc, icon: t.icon })) },
      { status: 200, headers: { 'cache-control': 'no-store' } },
    );
  }
  const type = acc.org?.type ?? null;
  return NextResponse.json(
    {
      authenticated: true,
      org: acc.org ?? null,
      type,
      modules: modulesFor(type),
      // Onboarding hali tugamagan bo‘lsa — qaysi qadam kerakligi
      needs: !type ? 'type' : acc.org?.completedAt ? null : 'profile',
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}

export async function PUT(req: Request) {
  const rl = rateLimit(`org:${clientIp(req)}`, 30, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: 'Juda ko‘p urinish.' }, { status: 429 });

  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ ok: false, error: 'Avval tizimga kiring.' }, { status: 401 });

  let body: { type?: unknown } = {};
  try { body = (await req.json()) as typeof body; } catch { /* bo‘sh */ }
  if (!isOrgType(body.type)) {
    return NextResponse.json(
      { ok: false, errors: [{ field: 'type', message: 'Tashkilot turini tanlang.' }], allowed: ORG_TYPES.map((t) => t.id) },
      { status: 422 },
    );
  }

  const type = body.type;
  // Tur o‘zgarsa, eski turga xos javoblar tozalanadi (aralash profil qolmasin).
  const keep = acc.org?.type === type ? acc.org.data : {};
  acc.org = { type, data: keep, completedAt: undefined };
  await store.put(acc);
  await audit({ accountId: acc.id, actor: acc.user.email, action: 'org.type', detail: { type } });

  return NextResponse.json(
    { ok: true, org: acc.org, modules: modulesFor(type), next: 'profile', fields: fieldsFor(type) },
    { headers: { 'cache-control': 'no-store' } },
  );
}

export async function POST(req: Request) {
  const rl = rateLimit(`org:${clientIp(req)}`, 30, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: 'Juda ko‘p urinish.' }, { status: 429 });

  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ ok: false, error: 'Avval tizimga kiring.' }, { status: 401 });

  let body: { type?: unknown; data?: unknown } = {};
  try { body = (await req.json()) as typeof body; } catch {
    return NextResponse.json({ ok: false, error: 'So‘rov formati noto‘g‘ri.' }, { status: 400 });
  }

  // Tur berilmasa — saqlangandan olinadi (ikkinchi qadamda qayta yuborish shart emas).
  const type: OrgType | null = isOrgType(body.type) ? body.type : acc.org?.type ?? null;
  if (!type) {
    return NextResponse.json({ ok: false, errors: [{ field: 'type', message: 'Avval tashkilot turini tanlang.' }], code: 'type_required' }, { status: 409 });
  }

  const raw = (body.data ?? {}) as Record<string, unknown>;
  const defs = fieldsFor(type);
  const errors: { field: string; message: string }[] = [];
  const data: Record<string, string> = {};

  for (const f of defs) {
    const v = raw[f.key];
    if (v === undefined || v === null || v === '') {
      if (f.required) errors.push({ field: f.key, message: `“${f.label}” to‘ldirilishi shart.` });
      continue;
    }
    if (f.kind === 'number') {
      const n = Number(String(v).replace(/\s/g, '').replace(/,/g, ''));
      if (!Number.isFinite(n) || n < 0) { errors.push({ field: f.key, message: `“${f.label}” — musbat raqam kiriting.` }); continue; }
      data[f.key] = String(Math.round(n));
      continue;
    }
    const s = sanitize(v, 240);
    if (f.kind === 'select' && f.options && !f.options.includes(s)) {
      errors.push({ field: f.key, message: `“${f.label}” uchun ro‘yxatdan tanlang.` });
      continue;
    }
    if (f.key === 'stir' && s && !/^\d{9}$/.test(s.replace(/\s/g, ''))) {
      errors.push({ field: 'stir', message: 'STIR 9 raqamdan iborat bo‘lishi kerak.' });
      continue;
    }
    data[f.key] = s;
  }

  if (errors.length) {
    return NextResponse.json({ ok: false, errors, fields: defs.map((f) => f.key) }, { status: 422 });
  }

  acc.org = { type, data, completedAt: todayTashkent() };
  acc.onboarded = true;
  // Yuridik nom kompaniya kartochkasiga ham tushadi (keyingi modullar uchun).
  if (data.legalName) acc.company = { ...acc.company, name: data.legalName };
  if (data.stir) acc.company = { ...acc.company, stir: data.stir };
  if (data.address) acc.company = { ...acc.company, address: data.address };

  await store.put(acc);
  await audit({ accountId: acc.id, actor: acc.user.email, action: 'org.profile', detail: { type, keys: Object.keys(data) } });

  return NextResponse.json(
    { ok: true, org: acc.org, modules: modulesFor(type), company: acc.company, typeDef: ORG_TYPE_MAP[type] ? { id: type, name: ORG_TYPE_MAP[type].name } : null },
    { status: 201, headers: { 'cache-control': 'no-store' } },
  );
}
