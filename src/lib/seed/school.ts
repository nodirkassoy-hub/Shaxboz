/**
 * ─────────────────────────────────────────────────────────────
 * MAKTAB DEMO MA’LUMOTLARI
 *
 * Maktab / o‘quv markazi turini tanlagan foydalanuvchi bo‘sh ekran emas,
 * to‘liq ishlaydigan ish muhitini ko‘radi: guruhlar, o‘qituvchilar,
 * o‘quvchilar, kontrakt hisob-fakturalari va to‘lovlar.
 *
 * Muhim: bu **demo** ma’lumot (belgi ko‘rsatiladi), lekin u haqiqiy
 * buxgalteriya opsiyalari orqali yaratiladi — ya’ni hisob-fakturalar
 * jurnalga tushadi, tushum hisobotda ko‘rinadi, raqamlar bir-biriga mos.
 * ─────────────────────────────────────────────────────────────
 */
import type { DB, Ctx } from '@/lib/db';
import type { Party, Employee, StudyGroup, Student } from '@/lib/types';
import { createGroup, enrollStudent, billTuition, payTuition } from '@/lib/ops-edu';
import { addMonths, monthKey, TODAY, addDays } from '@/lib/core/dates';

const FIRST = ['Aziza', 'Bekzod', 'Dilnoza', 'Javohir', 'Kamola', 'Laziz', 'Madina', 'Nodir', 'Ozoda', 'Rustam', 'Sevinch', 'Temur', 'Umida', 'Vohid', 'Zarina', 'Shahzod', 'Nilufar', 'Islom', 'Gulnora', 'Farrux', 'Malika', 'Sardor', 'Dildora', 'Anvar'];
const LAST = ['Karimov', 'Toshmatov', 'Rashidova', 'Yusupov', 'Abdullayeva', 'Nazarov', 'Sultonova', 'Mirzayev', 'Qodirova', 'Ergashev', 'Xolmatova', 'Sobirov', 'Yo‘ldosheva', 'Rahimov', 'Ismoilova', 'Tursunov', 'Bekmurodova', 'Alimov'];

/** Deterministik pseudo-random (demo har safar bir xil bo‘lishi uchun). */
function rng(seed: number) {
  let s = seed >>> 0;
  return {
    next: () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; },
    int: (a: number, b: number) => a + Math.floor(((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * (b - a + 1)),
    pick: <T,>(arr: T[]): T => arr[((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * arr.length | 0],
  };
}

const GROUP_PLAN: { name: string; fee: number; room: string; schedule: string; cap: number; size: number }[] = [
  { name: 'Matematika — 9-sinf', fee: 850_000, room: '204', schedule: 'Du-Cho-Ju 15:00–16:30', cap: 18, size: 16 },
  { name: 'Ingliz tili — Intermediate', fee: 950_000, room: '301', schedule: 'Se-Pa-Sh 10:00–11:30', cap: 16, size: 14 },
  { name: 'Informatika / Python', fee: 1_200_000, room: 'IT-1', schedule: 'Du-Cho-Ju 17:00–18:30', cap: 14, size: 12 },
  { name: 'IELTS tayyorlov', fee: 1_450_000, room: '302', schedule: 'Se-Pa 18:00–19:30', cap: 12, size: 11 },
  { name: 'Kimyo — 11-sinf', fee: 800_000, room: '205', schedule: 'Sh-Ya 09:00–10:30', cap: 20, size: 13 },
];

/**
 * Bazaga maktab demo ma’lumotlarini qo‘shadi (idempotent: allaqachon mavjud
 * bo‘lsa hech narsa qilmaydi).
 */
export function seedSchoolDemo(db: DB, opts: { companyId: string; branchId: string; ctx: Ctx }): { groups: number; students: number; invoices: number; payments: number } {
  const { companyId, branchId, ctx } = opts;
  const exists = db.students.filter((s) => s.companyId === companyId).length;
  if (exists > 0) return { groups: 0, students: 0, invoices: 0, payments: 0 };

  const R = rng(20261123);

  // ── O‘qituvchilar (HR moduli bilan bog‘langan) ──
  const teacherNames = ['Shahlo Ergasheva', 'Bektemir Yo‘ldoshev', 'Nargiza Salimova', 'Ulug‘bek Mirzayev', 'Dildora Yoqubova'];
  const teachers: Employee[] = teacherNames.map((name, i) => ({
    id: `e900${i + 1}`,
    code: `EMP-9${String(i + 1).padStart(3, '0')}`,
    email: `teacher${i + 1}@maktab.uz`,
    name,
    pinfl: '',
    companyId,
    branchId,
    department: 'Ta’lim',
    position: 'O‘qituvchi',
    salary: 4_200_000 + i * 350_000,
    hired: '2024-09-01',
    status: 'active',
    phone: `+998 90 ${100 + i} ${20 + i} ${30 + i}`,
    salaryHistory: [{ date: '2026-01-01', amount: 4_200_000 + i * 350_000, reason: 'Yillik indeksatsiya' }],
    costKind: 'service',
  }));
  db.employees.push(...teachers);

  // ── Guruhlar ──
  const groups: StudyGroup[] = GROUP_PLAN.map((g, i) => createGroup(db, {
    name: g.name,
    companyId,
    branchId,
    teacherId: teachers[i % teachers.length].id,
    room: g.room,
    schedule: g.schedule,
    capacity: g.cap,
    monthlyFee: g.fee,
    termMonths: 9,
    startDate: addMonths(TODAY, -9),
  }, ctx));

  // ── O‘quvchilar (+ ota-ona to‘lovchi tomon sifatida) ──
  const students: Student[] = [];
  for (let gi = 0; gi < groups.length; gi++) {
    const plan = GROUP_PLAN[gi];
    for (let k = 0; k < plan.size; k++) {
      const name = `${R.pick(LAST)} ${R.pick(FIRST)}`;
      const guardian = `${R.pick(LAST)} ${R.pick(FIRST).replace(/a$/, '')}${R.pick([' o‘g‘li', ' qizi', ' aka', ' opa'])}`;
      students.push(enrollStudent(db, {
        name,
        companyId,
        branchId,
        groupId: groups[gi].id,
        tuition: plan.fee,
        phone: `+998 9${R.int(0, 9)} ${R.int(100, 999)} ${R.int(10, 99)} ${R.int(10, 99)}`,
        guardian,
        birthDate: `${2011 + R.int(0, 4)}-0${R.int(1, 9)}-1${R.int(0, 9)}`,
      }, ctx));
    }
  }

  // ── 4 oylik kontrakt hisob-fakturalari (real buxgalteriya orqali) ──
  let invoices = 0;
  const months = [-3, -2, -1, 0].map((m) => monthKey(addMonths(TODAY, m)));
  for (const m of months) {
    // Oyning 5-sanasi bilan hisob chiqaramiz
    const billCtx: Ctx = { ...ctx, date: `${m}-05` };
    try {
      const r = billTuition(db, { companyId, branchId, month: m }, billCtx);
      invoices += r.created;
    } catch { /* o‘quvchi yo‘q — o‘tkazib yuboramiz */ }
  }

  // ── To‘lovlar: aksariyat o‘quvchi to‘lagan, ~12% qarzdor ──
  let payments = 0;
  const debtorIds = new Set(students.filter(() => R.next() < 0.12).map((s) => s.id));
  for (const s of students) {
    if (debtorIds.has(s.id)) continue;
    // Har oy uchun to‘lov (hisob chiqarilgan oylardagina)
    for (const m of months) {
      if (!s.billedMonths.includes(m)) continue;
      if (R.next() < 0.06) continue; // ba’zi oylar kechikkan
      const payCtx: Ctx = { ...ctx, date: addDays(`${m}-10`, R.int(0, 6)) };
      try {
        payTuition(db, { studentId: s.id, amount: s.tuition, account: R.next() < 0.35 ? '5010' : '5110' }, payCtx);
        payments++;
      } catch { /* hisob yo‘q */ }
    }
  }

  return { groups: groups.length, students: students.length, invoices, payments };
}

/** O‘quvchi/kontrakt statistikasi (dashboard uchun). */
export function schoolStats(db: DB, companyId: string) {
  const students = db.students.filter((s) => s.companyId === companyId);
  const active = students.filter((s) => s.status === 'active');
  const groups = db.groups.filter((g) => g.companyId === companyId);
  const custIds = new Set(students.map((s) => s.customerId));
  const invs = db.invoices.filter((i) => i.kind === 'sales' && custIds.has(i.customerId));
  const open = invs.reduce((a, i) => a + Math.max(0, i.total - i.paid - i.credited), 0);
  const overdue = invs.filter((i) => i.total - i.paid - i.credited > 1 && i.dueDate < TODAY)
    .reduce((a, i) => a + (i.total - i.paid - i.credited), 0);
  const billed = invs.reduce((a, i) => a + i.total, 0);
  const collected = invs.reduce((a, i) => a + i.paid + i.credited, 0);
  return {
    students: active.length,
    total: students.length,
    groups: groups.length,
    capacity: groups.reduce((a, g) => a + g.capacity, 0),
    monthlyExpected: active.reduce((a, s) => a + s.tuition, 0),
    billed,
    collected,
    open,
    overdue,
    debtors: new Set(invs.filter((i) => i.total - i.paid - i.credited > 1).map((i) => i.customerId)).size,
  };
}

export type { Party };
