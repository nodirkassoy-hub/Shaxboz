/**
 * ─────────────────────────────────────────────────────────────
 * TA’LIM OPERATSIYALARI (maktab / o‘quv markazi)
 *
 * Moliyaviy oqim **haqiqiy buxgalteriya** orqali ketadi:
 *   kontrakt hisobi → `createInvoice` (4010 Debitorlik / 9030 Tushum / 6411 QQS)
 *   to‘lov           → `recordReceipt` (5010 yoki 5110 / 4010)
 *
 * Shu sababli maktab o‘quvchilari bo‘yicha hisob-fakturalar moliyaviy
 * hisobotlarda, aylanma-saldoda va AI tahlilida avtomatik ko‘rinadi —
 * alohida "soxta" raqamlar yo‘q.
 * ─────────────────────────────────────────────────────────────
 */
import type { DB, Ctx } from './db';
import { byId, fail, nextId, nextNo } from './db';
import { addDays } from './core/dates';
import type { Student, StudyGroup, Party, DocLine } from './types';
import { createInvoice, recordReceipt, addDoc } from './ops';
import { splitVat } from './config/pricing';

export interface NewGroup {
  name: string; companyId: string; branchId: string; teacherId?: string;
  room?: string; schedule?: string; capacity: number; monthlyFee: number;
  termMonths?: number; startDate: string;
}

export function createGroup(db: DB, a: NewGroup, ctx: Ctx): StudyGroup {
  const name = (a.name || '').trim();
  if (name.length < 2) fail('Guruh nomini kiriting.');
  if (!(a.capacity > 0)) fail('Sig‘im musbat bo‘lishi kerak.');
  if (!(a.monthlyFee >= 0)) fail('Oylik to‘lov noto‘g‘ri.');
  if (a.teacherId && !byId(db.employees, a.teacherId)) fail('O‘qituvchi topilmadi.');
  const g: StudyGroup = {
    id: nextId(db, 'grp'),
    code: nextNo(db, 'GRP', a.startDate, 3),
    name,
    companyId: a.companyId,
    branchId: a.branchId,
    teacherId: a.teacherId,
    room: a.room?.trim() || undefined,
    schedule: a.schedule?.trim() || undefined,
    capacity: Math.round(a.capacity),
    monthlyFee: Math.round(a.monthlyFee),
    termMonths: a.termMonths ?? 9,
    startDate: a.startDate,
    status: 'active',
  };
  db.groups.push(g);
  return g;
}

export interface NewStudent {
  name: string; companyId: string; branchId: string; groupId: string;
  tuition?: number; phone?: string; guardian?: string; birthDate?: string; note?: string;
  /** Mavjud mijoz (ota-ona) — berilmasa yangi yaratiladi. */
  customerId?: string;
}

/**
 * O‘quvchini qabul qilish. To‘lovchi tomon (ota-ona yoki homiy) sifatida
 * `Party` yaratiladi — shundan keyin barcha hisob-fakturalar shu tomonga
 * chiqadi va debitorlik hisobotiga tushadi.
 */
export function enrollStudent(db: DB, a: NewStudent, ctx: Ctx): Student {
  const name = (a.name || '').trim();
  if (name.length < 3) fail('O‘quvchining ism-familiyasini kiriting.');
  const group = byId(db.groups, a.groupId) || fail('Guruhni tanlang.');
  if (group.status !== 'active') fail('Bu guruh yopilgan.');
  const enrolled = db.students.filter((s) => s.groupId === group.id && s.status === 'active').length;
  if (enrolled >= group.capacity) fail(`“${group.name}” guruhi to‘lgan (${group.capacity} o‘rin).`);

  let customerId = a.customerId || '';
  if (customerId) {
    if (!byId(db.parties, customerId)) fail('To‘lovchi tomon topilmadi.');
  } else {
    const payerName = (a.guardian || '').trim() || name;
    const seq = db.parties.length + 1;
    const p: Party = {
      id: nextId(db, 'c'),
      code: `C-${String(9000 + seq).padStart(4, '0')}`,
      name: payerName,
      kind: 'customer',
      companyIds: [a.companyId],
      branchId: a.branchId,
      stir: '',
      phone: a.phone?.trim() || '',
      email: '',
      address: '',
      terms: 5,
      segment: 'O‘quvchi',
      behaviour: 'normal',
    };
    db.parties.push(p);
    customerId = p.id;
  }

  const st: Student = {
    id: nextId(db, 'stu'),
    code: nextNo(db, 'STU', ctx.date, 4),
    name,
    companyId: a.companyId,
    branchId: a.branchId,
    customerId,
    groupId: group.id,
    phone: a.phone?.trim() || '',
    birthDate: a.birthDate || undefined,
    enrolled: ctx.date,
    tuition: Math.round(a.tuition ?? group.monthlyFee),
    billedMonths: [],
    status: 'active',
    guardian: a.guardian?.trim() || undefined,
    note: a.note?.trim() || undefined,
  };
  db.students.push(st);
  addDoc(db, {
    kind: 'contract', title: `O‘qish shartnomasi — ${st.name}`, date: ctx.date,
    companyId: a.companyId, partyId: customerId, amount: st.tuition, status: 'approved', linkedId: st.id,
  }, ctx);
  return st;
}

export function updateStudent(db: DB, p: Partial<Student> & { id: string }): Student {
  const s = byId(db.students, p.id) || fail('O‘quvchi topilmadi.');
  const { id: _id, ...rest } = p; void _id;
  if (rest.tuition !== undefined && !(rest.tuition >= 0)) fail('To‘lov summasi noto‘g‘ri.');
  if (rest.groupId) {
    const g = byId(db.groups, rest.groupId) || fail('Guruh topilmadi.');
    const others = db.students.filter((x) => x.groupId === g.id && x.status === 'active' && x.id !== s.id).length;
    if (others >= g.capacity) fail(`“${g.name}” guruhida bo‘sh o‘rin yo‘q.`);
  }
  Object.assign(s, rest);
  return s;
}

export interface BillingResult { created: number; skipped: number; total: number; invoiceIds: string[] }

/**
 * Oy uchun kontrakt hisob-fakturalarini chiqarish.
 * Har bir faol o‘quvchi uchun bitta hisob-faktura; allaqachon chiqarilgan oy
 * qayta hisoblanmaydi (takroriy hisob-faktura yo‘q).
 */
export function billTuition(db: DB, a: { companyId: string; branchId: string; month: string; studentIds?: string[] }, ctx: Ctx): BillingResult {
  if (!/^\d{4}-\d{2}$/.test(a.month)) fail('Oy formati noto‘g‘ri.');
  // To‘lov muddati — oyning 10-sanasi; o‘tib ketgan bo‘lsa, hisob sanasidan 5 kun
  const due0 = `${a.month}-10`;
  const due = due0 < ctx.date ? addDays(ctx.date, 5) : due0;
  const targets = db.students.filter((s) =>
    s.status === 'active' &&
    s.companyId === a.companyId &&
    (!a.studentIds?.length || a.studentIds.includes(s.id)) &&
    !s.billedMonths.includes(a.month) &&
    s.tuition > 0,
  );
  if (!targets.length) fail('Bu oy uchun hisob chiqariladigan o‘quvchi yo‘q (barchasi allaqachon hisoblangan).');

  const invoiceIds: string[] = [];
  let total = 0;
  for (const s of targets) {
    const group = byId(db.groups, s.groupId);
    // Kontrakt summasi — QQS bilan yakuniy summa. `lineNet` narxni net deb
    // hisoblaydi va `lineVat` ustiga QQS qo‘shadi, shuning uchun narx sifatida
    // net qiymat beriladi (splitVat bilan bir xil yaxlitlash).
    const { net, vat } = splitVat(s.tuition);
    const lines: DocLine[] = [{
      description: `Kontrakt to‘lovi — ${group?.name ?? 'guruh'} (${a.month})`,
      qty: 1,
      price: net,
      discount: 0,
      // lineVat = round(net * vat%) — yakuniy summa aynan kontraktga teng bo‘lishi uchun
      vat: net > 0 ? Math.round((vat / net) * 100) : 0,
    }];
    const inv = createInvoice(db, {
      date: ctx.date,
      dueDate: due,
      companyId: s.companyId,
      branchId: s.branchId,
      customerId: s.customerId,
      lines,
      memo: `${s.name} — ${a.month} oyi kontrakti`,
    }, ctx);
    s.billedMonths.push(a.month);
    invoiceIds.push(inv.id);
    total += inv.total;
  }
  return { created: invoiceIds.length, skipped: db.students.filter((s) => s.companyId === a.companyId && s.billedMonths.includes(a.month)).length - invoiceIds.length, total, invoiceIds };
}

/** O‘quvchi to‘lovi (kontrakt) — kassa yoki bank orqali, hisob-fakturalarga taqsimlanadi. */
export function payTuition(db: DB, a: { studentId: string; amount: number; account: string; date?: string; memo?: string }, ctx: Ctx) {
  const s = byId(db.students, a.studentId) || fail('O‘quvchi topilmadi.');
  if (!(a.amount > 0)) fail('To‘lov summasi musbat bo‘lishi kerak.');
  const date = a.date || ctx.date;
  const pay = recordReceipt(db, {
    date,
    companyId: s.companyId,
    branchId: s.branchId,
    customerId: s.customerId,
    amount: Math.round(a.amount),
    account: a.account,
    memo: a.memo || `Kontrakt to‘lovi — ${s.name}`,
  }, ctx);
  return pay;
}

/** O‘quvchi bo‘yicha ochiq qarz (hisob-fakturalar asosida — real buxgalteriya). */
export function studentDebt(db: DB, studentId: string): number {
  const s = byId(db.students, studentId);
  if (!s) return 0;
  return db.invoices
    .filter((i) => i.kind === 'sales' && i.customerId === s.customerId)
    .reduce((sum, i) => sum + Math.max(0, i.total - i.paid - i.credited), 0);
}
