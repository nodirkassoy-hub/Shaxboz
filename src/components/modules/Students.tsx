'use client';
/**
 * TA’LIM MODULI — o‘quvchilar, guruhlar, kontrakt to‘lovlari va qarzdorlik.
 *
 * Har bir moliyaviy amal haqiqiy buxgalteriya orqali ketadi:
 *   • kontrakt hisobi  → hisob-faktura (4010 / 9030 / 6411)
 *   • to‘lov           → kirim order (5010 yoki 5110 / 4010)
 * Shuning uchun bu yerdagi raqamlar moliyaviy hisobotlar bilan bir xil.
 */
import { useMemo, useState } from 'react';
import {
  GraduationCap, Users, Plus, Receipt, Wallet, TriangleAlert, CalendarClock, CheckCircle2,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { useCtx } from '@/components/dash/hooks';
import { TODAY, addMonths, monthKey, monthLabel, fmtDate } from '@/lib/core/dates';
import { PageHeader, Card, CardHeader, Tabs, Button, Badge, Modal, Field, Input, Select, cx, Empty, DemoTag, StatusBadge } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { ExportButton } from '@/components/ui/Export';
import { schoolStats } from '@/lib/seed/school';
import { studentDebt } from '@/lib/ops-edu';
import { byId } from '@/lib/db';
import { can } from '@/lib/rbac';
import type { Student } from '@/lib/types';

type Tab = 'students' | 'groups' | 'billing' | 'debtors';

export default function Students() {
  const nav = useApp((s) => s.nav);
  const [tab, setTab] = useState<Tab>((nav.tab as Tab) || 'students');
  return (
    <div>
      <PageHeader title="Ta’lim" crumbs={['Ta’lim', 'O‘quvchilar']}
        subtitle={<span className="flex items-center gap-2">O‘quvchilar, guruhlar, kontrakt to‘lovlari va qarzdorlik — buxgalteriya bilan bog‘langan <DemoTag /></span>} />
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[
        { id: 'students', label: 'O‘quvchilar', icon: <GraduationCap className="h-3.5 w-3.5" /> },
        { id: 'groups', label: 'Guruhlar', icon: <Users className="h-3.5 w-3.5" /> },
        { id: 'billing', label: 'Kontrakt hisobi', icon: <Receipt className="h-3.5 w-3.5" /> },
        { id: 'debtors', label: 'Qarzdorlar', icon: <TriangleAlert className="h-3.5 w-3.5" /> },
      ]} />
      {tab === 'students' && <StudentsTab />}
      {tab === 'groups' && <GroupsTab />}
      {tab === 'billing' && <BillingTab />}
      {tab === 'debtors' && <DebtorsTab />}
    </div>
  );
}

/** KPI kartalari — barchasi haqiqiy ma’lumotdan */
function EduKpis() {
  const { db, s, mf } = useCtx();
  const data = useMemo(() => {
    const co = s.companyIds[0];
    return co ? schoolStats(db, co) : null;
  }, [db, s.companyIds]);
  if (!data) return null;
  const rate = data.billed > 0 ? Math.round((data.collected / data.billed) * 100) : 0;
  const cards = [
    { l: 'Faol o‘quvchilar', v: `${data.students}`, sub: `${data.groups} guruh · ${data.capacity} o‘rin`, icon: GraduationCap, tone: 'text-accent' },
    { l: 'Oylik kutilma', v: mf(data.monthlyExpected), sub: 'Faol kontraktlar yig‘indisi', icon: Wallet, tone: 'text-t1' },
    { l: 'Yig‘ilgan to‘lov', v: mf(data.collected), sub: `Hisoblangan ${mf(data.billed)} · ${rate}%`, icon: CheckCircle2, tone: 'text-pos' },
    { l: 'Qarzdorlik', v: mf(data.open), sub: `${data.debtors} o‘quvchi · muddati o‘tgan ${mf(data.overdue)}`, icon: TriangleAlert, tone: data.open > 0 ? 'text-neg' : 'text-pos' },
  ];
  return (
    <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {cards.map((c) => { const I = c.icon; return (
        <div key={c.l} className="rounded-2xl border border-line bg-surface-solid p-3">
          <div className="flex items-center justify-between"><span className="text-[11px] font-medium text-t3">{c.l}</span><I className="h-3.5 w-3.5 text-t3" /></div>
          <p className={cx('num mt-1 truncate text-[17px] font-bold', c.tone)}>{c.v}</p>
          <p className="mt-0.5 truncate text-[10.5px] text-t3">{c.sub}</p>
        </div>
      ); })}
    </div>
  );
}

// ─── O‘quvchilar ─────────────────────────────────────────────
function StudentsTab() {
  const { db, s, mf } = useCtx();
  const { role, dispatch, filters } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const rows = useMemo(() => db.students.filter((x) => s.companyIds.includes(x.companyId) && (!s.branchId || x.branchId === s.branchId)), [db.students, s]);
  const filtered = useMemo(() => (q ? rows.filter((r) => `${r.name} ${r.code} ${r.phone}`.toLowerCase().includes(q.toLowerCase())) : rows), [rows, q]);

  return (
    <div className="space-y-4">
      <EduKpis />
      <Card>
        <CardHeader title="O‘quvchilar" subtitle={`${rows.length} ta yozuv · ${rows.filter((r) => r.status === 'active').length} faol`} icon={<GraduationCap className="h-4 w-4" />}
          actions={<>
            {can(role, 'students', 'create') && <Button variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setOpen(true)}>O‘quvchi qabul qilish</Button>}
            <ExportButton module="students" name="oquvchilar" title="O‘quvchilar ro‘yxati"
              cols={[{ key: 'code', label: 'Kod' }, { key: 'name', label: 'F.I.O.' }, { key: 'group', label: 'Guruh' }, { key: 'tuition', label: 'Kontrakt', type: 'money' }, { key: 'debt', label: 'Qarz', type: 'money' }, { key: 'phone', label: 'Telefon' }, { key: 'status', label: 'Holat' }]}
              rows={() => filtered.map((r) => ({ code: r.code, name: r.name, group: byId(db.groups, r.groupId)?.name ?? '—', tuition: r.tuition, debt: studentDebt(db, r.id), phone: r.phone, status: r.status }))} />
          </>} />
        <DataTable
          rows={filtered}
          rowKey={(r) => r.id}
          search={(r) => `${r.name} ${r.code} ${r.phone}`}
          searchPlaceholder="Ism, kod yoki telefon…"
          empty={<Empty icon={<GraduationCap className="h-5 w-5" />} title="O‘quvchi yo‘q" body="Birinchi o‘quvchini qabul qiling — shartnoma va kontrakt avtomatik yaratiladi." action={can(role, 'students', 'create') ? <Button variant="primary" onClick={() => setOpen(true)}>O‘quvchi qabul qilish</Button> : undefined} />}
          cols={[
            { key: 'name', header: 'F.I.O.', primary: true, cell: (r) => <span className="font-medium text-t1">{r.name}<span className="ml-1.5 font-mono text-[10.5px] text-t3">{r.code}</span></span> },
            { key: 'group', header: 'Guruh', cell: (r) => byId(db.groups, r.groupId)?.name ?? '—' },
            { key: 'tuition', header: 'Kontrakt', align: 'right', cell: (r) => mf(r.tuition), sort: (r) => r.tuition },
            { key: 'debt', header: 'Qarz', align: 'right', cell: (r) => { const d = studentDebt(db, r.id); return d > 0 ? <b className="text-neg">{mf(d)}</b> : <span className="text-pos">0</span>; }, sort: (r) => studentDebt(db, r.id) },
            { key: 'months', header: 'Hisoblangan oylar', hideMobile: true, cell: (r) => <span className="text-[11.5px] text-t3">{r.billedMonths.length ? r.billedMonths.slice(-3).join(', ') : '—'}</span> },
            { key: 'status', header: 'Holat', cell: (r) => <Badge tone={r.status === 'active' ? 'pos' : r.status === 'paused' ? 'warn' : 'neutral'} dot>{r.status === 'active' ? 'Faol' : r.status === 'paused' ? 'To‘xtatilgan' : 'Chiqib ketgan'}</Badge> },
          ]}
        />
      </Card>
      {open && <EnrollModal onClose={() => setOpen(false)} companyId={filters.companyId === 'all' ? db.companies[0]?.id : filters.companyId} branchId={filters.branchId === 'all' ? db.branches[0]?.id : filters.branchId} />}
    </div>
  );
}

function EnrollModal({ onClose, companyId, branchId }: { onClose: () => void; companyId: string; branchId: string }) {
  const { db } = useCtx();
  const dispatch = useApp((s) => s.dispatch);
  const groups = db.groups.filter((g) => g.companyId === companyId && g.status === 'active');
  const [f, setF] = useState({ name: '', groupId: groups[0]?.id ?? '', guardian: '', phone: '', tuition: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const group = byId(db.groups, f.groupId);
  const save = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = 'Ism-familiyani kiriting.';
    if (!f.groupId) e.groupId = 'Guruhni tanlang.';
    if (Object.keys(e).length) return setErr(e);
    dispatch('edu.student.enroll', {
      name: f.name, companyId, branchId, groupId: f.groupId,
      guardian: f.guardian || undefined,
      phone: f.phone || undefined,
      tuition: f.tuition ? Number(f.tuition.replace(/\s/g, '')) : group?.monthlyFee,
    }, { success: 'O‘quvchi qabul qilindi' });
    onClose();
  };
  return (
    <Modal open onClose={onClose} title="O‘quvchi qabul qilish" subtitle="Shartnoma va to‘lovchi tomon avtomatik yaratiladi"
      icon={<GraduationCap className="h-4 w-4" />}
      footer={<><Button variant="ghost" onClick={onClose}>Bekor qilish</Button><Button variant="primary" onClick={save}>Qabul qilish</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="F.I.O." error={err.name} required className="sm:col-span-2"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Karimov Bekzod" /></Field>
        <Field label="Guruh" error={err.groupId} required>
          <Select value={f.groupId} onChange={(e) => setF({ ...f, groupId: e.target.value })}>
            <option value="">— tanlang —</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.monthlyFee.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} so‘m)</option>)}
          </Select>
        </Field>
        <Field label="Oylik kontrakt" hint={group ? `Guruh narxi: ${group.monthlyFee.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} so‘m` : 'Guruh narxi qo‘llanadi'}>
          <Input value={f.tuition} onChange={(e) => setF({ ...f, tuition: e.target.value })} placeholder={group ? String(group.monthlyFee) : '850000'} inputMode="numeric" />
        </Field>
        <Field label="Ota-ona / homiy"><Input value={f.guardian} onChange={(e) => setF({ ...f, guardian: e.target.value })} placeholder="Karimov Anvar" /></Field>
        <Field label="Telefon"><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+998 90 123 45 67" /></Field>
      </div>
    </Modal>
  );
}

// ─── Guruhlar ────────────────────────────────────────────────
function GroupsTab() {
  const { db, s, mf } = useCtx();
  const { role, dispatch } = useApp();
  const [open, setOpen] = useState(false);
  const rows = db.groups.filter((g) => s.companyIds.includes(g.companyId));
  return (
    <div className="space-y-4">
      <EduKpis />
      <Card>
        <CardHeader title="Guruhlar va sinflar" subtitle={`${rows.length} guruh · o‘qituvchilar HR modulidan`} icon={<Users className="h-4 w-4" />}
          actions={can(role, 'students', 'create') ? <Button variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setOpen(true)}>Yangi guruh</Button> : undefined} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((g) => {
            const active = db.students.filter((x) => x.groupId === g.id && x.status === 'active').length;
            const pct = Math.round((active / g.capacity) * 100);
            const teacher = g.teacherId ? byId(db.employees, g.teacherId) : null;
            return (
              <div key={g.id} className="rounded-2xl border border-line bg-surface-solid p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-bold text-t1">{g.name}</p>
                    <p className="text-[11px] text-t3">{g.code} · {g.schedule ?? 'jadval yo‘q'}</p>
                  </div>
                  <Badge tone={g.status === 'active' ? 'pos' : 'neutral'}>{g.status === 'active' ? 'Faol' : 'Yopilgan'}</Badge>
                </div>
                <dl className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11.5px]">
                  <div><dt className="text-t3">O‘qituvchi</dt><dd className="truncate font-medium text-t1">{teacher?.name ?? '—'}</dd></div>
                  <div><dt className="text-t3">Xona</dt><dd className="font-medium text-t1">{g.room ?? '—'}</dd></div>
                  <div><dt className="text-t3">Kontrakt</dt><dd className="num font-medium text-t1">{mf(g.monthlyFee)}</dd></div>
                  <div><dt className="text-t3">Bandlik</dt><dd className="num font-medium text-t1">{active}/{g.capacity} ({pct}%)</dd></div>
                </dl>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                  <div className={cx('h-full rounded-full', pct > 90 ? 'bg-neg' : pct > 70 ? 'bg-warn' : 'bg-accent')} style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] text-t3">Oylik potensial: <b className="text-t1">{mf(g.monthlyFee * active)}</b></p>
              </div>
            );
          })}
        </div>
      </Card>
      {open && <GroupModal onClose={() => setOpen(false)} />}
    </div>
  );
}

function GroupModal({ onClose }: { onClose: () => void }) {
  const { db } = useCtx();
  const { dispatch, filters } = useApp();
  const companyId = filters.companyId === 'all' ? db.companies[0]?.id ?? '' : filters.companyId;
  const branchId = filters.branchId === 'all' ? db.branches[0]?.id ?? '' : filters.branchId;
  const teachers = db.employees.filter((e) => e.companyId === companyId && e.status === 'active');
  const [f, setF] = useState({ name: '', teacherId: '', room: '', schedule: '', capacity: '18', monthlyFee: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = 'Guruh nomini kiriting.';
    if (!(Number(f.capacity) > 0)) e.capacity = 'Sig‘im musbat bo‘lishi kerak.';
    if (!(Number(f.monthlyFee) > 0)) e.monthlyFee = 'Oylik to‘lovni kiriting.';
    if (Object.keys(e).length) return setErr(e);
    dispatch('edu.group.create', {
      name: f.name, companyId, branchId, teacherId: f.teacherId || undefined,
      room: f.room || undefined, schedule: f.schedule || undefined,
      capacity: Number(f.capacity), monthlyFee: Number(f.monthlyFee.replace(/\s/g, '')), startDate: TODAY,
    }, { success: 'Guruh yaratildi' });
    onClose();
  };
  return (
    <Modal open onClose={onClose} title="Yangi guruh" icon={<Users className="h-4 w-4" />}
      footer={<><Button variant="ghost" onClick={onClose}>Bekor qilish</Button><Button variant="primary" onClick={save}>Yaratish</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nomi" error={err.name} required className="sm:col-span-2"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Matematika — 9-sinf" /></Field>
        <Field label="O‘qituvchi"><Select value={f.teacherId} onChange={(e) => setF({ ...f, teacherId: e.target.value })}><option value="">— tanlanmagan —</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
        <Field label="Xona"><Input value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} placeholder="204" /></Field>
        <Field label="Jadval"><Input value={f.schedule} onChange={(e) => setF({ ...f, schedule: e.target.value })} placeholder="Du-Cho-Ju 15:00–16:30" /></Field>
        <Field label="Sig‘im" error={err.capacity} required><Input value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} inputMode="numeric" /></Field>
        <Field label="Oylik kontrakt (so‘m)" error={err.monthlyFee} required><Input value={f.monthlyFee} onChange={(e) => setF({ ...f, monthlyFee: e.target.value })} placeholder="850000" inputMode="numeric" /></Field>
      </div>
    </Modal>
  );
}

// ─── Kontrakt hisobi ─────────────────────────────────────────
function BillingTab() {
  const { db, s, mf } = useCtx();
  const { role, dispatch } = useApp();
  const [month, setMonth] = useState(monthKey(TODAY));
  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => monthKey(addMonths(TODAY, -i))), []);
  const companyId = s.companyIds[0] ?? '';
  const branchId = s.branchId || db.branches[0]?.id || '';
  const students = db.students.filter((x) => s.companyIds.includes(x.companyId) && x.status === 'active');
  const pending = students.filter((x) => !x.billedMonths.includes(month));
  const expected = pending.reduce((a, x) => a + x.tuition, 0);
  const billable = can(role, 'students', 'create');

  return (
    <div className="space-y-4">
      <EduKpis />
      <Card>
        <CardHeader title="Kontrakt hisobi" subtitle="Oylik hisob-fakturalar — har bir o‘quvchi uchun bitta, takroriy hisob chiqmaydi" icon={<Receipt className="h-4 w-4" />}
          actions={<Select className="h-9 w-auto text-[12.5px]" value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</Select>} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-line bg-surface-2/60 p-3">
            <p className="text-[11px] text-t3">Faol o‘quvchilar</p>
            <p className="num mt-0.5 text-[18px] font-bold text-t1">{students.length}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface-2/60 p-3">
            <p className="text-[11px] text-t3">Hisob chiqarilmagan</p>
            <p className="num mt-0.5 text-[18px] font-bold text-warn">{pending.length}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface-2/60 p-3">
            <p className="text-[11px] text-t3">Kutilayotgan summa</p>
            <p className="num mt-0.5 text-[18px] font-bold text-t1">{mf(expected)}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button variant="primary" icon={<Receipt className="h-3.5 w-3.5" />} disabled={!billable || pending.length === 0}
            onClick={() => dispatch('edu.tuition.bill', { companyId, branchId, month, studentIds: pending.map((x) => x.id) }, { success: `${pending.length} ta o‘quvchi uchun hisob chiqarildi` })}>
            {monthLabel(month)} uchun hisob chiqarish ({pending.length})
          </Button>
          <p className="text-[11.5px] text-t3">Hisob-fakturalar buxgalteriya jurnaliga tushadi (4010 / 9030 / 6411).</p>
        </div>
      </Card>

      <Card>
        <CardHeader title="Oylar bo‘yicha hisob-fakturalar" subtitle="Kontrakt bo‘yicha chiqarilgan hisoblar" icon={<CalendarClock className="h-4 w-4" />} />
        <div className="thin-scroll overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[720px] text-[12.5px]">
            <thead className="bg-surface-2 text-t3"><tr>
              <th className="px-3 py-2 text-left font-semibold">Oy</th>
              <th className="px-3 py-2 text-right font-semibold">Hisoblar</th>
              <th className="px-3 py-2 text-right font-semibold">Hisoblangan</th>
              <th className="px-3 py-2 text-right font-semibold">To‘langan</th>
              <th className="px-3 py-2 text-right font-semibold">Qarz</th>
            </tr></thead>
            <tbody>
              {months.map((m) => {
                const stuIds = new Set(students.map((x) => x.customerId));
                const invs = db.invoices.filter((i) => i.kind === 'sales' && stuIds.has(i.customerId) && (i.memo || '').includes(`${m} oyi kontrakti`));
                const billed = invs.reduce((a, i) => a + i.total, 0);
                const paid = invs.reduce((a, i) => a + i.paid + i.credited, 0);
                return (
                  <tr key={m} className="border-t border-line">
                    <td className="px-3 py-2 font-medium text-t1">{monthLabel(m)}</td>
                    <td className="num px-3 py-2 text-right">{invs.length}</td>
                    <td className="num px-3 py-2 text-right">{mf(billed)}</td>
                    <td className="num px-3 py-2 text-right text-pos">{mf(paid)}</td>
                    <td className={cx('num px-3 py-2 text-right', billed - paid > 0 ? 'font-semibold text-neg' : 'text-t3')}>{mf(billed - paid)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Qarzdorlar ──────────────────────────────────────────────
function DebtorsTab() {
  const { db, s, mf } = useCtx();
  const { dispatch } = useApp();
  const rows = useMemo(() => db.students
    .filter((x) => s.companyIds.includes(x.companyId))
    .map((x) => ({ s: x, debt: studentDebt(db, x.id) }))
    .filter((r) => r.debt > 0)
    .sort((a, b) => b.debt - a.debt), [db, s]);

  return (
    <div className="space-y-4">
      <EduKpis />
      <Card>
        <CardHeader title="Qarzdor o‘quvchilar" subtitle={`${rows.length} ta · jami ${mf(rows.reduce((a, r) => a + r.debt, 0))}`} icon={<TriangleAlert className="h-4 w-4" />}
          actions={<ExportButton module="students" name="qarzdorlar" title="Qarzdor o‘quvchilar"
            cols={[{ key: 'name', label: 'F.I.O.' }, { key: 'group', label: 'Guruh' }, { key: 'tuition', label: 'Kontrakt', type: 'money' }, { key: 'debt', label: 'Qarz', type: 'money' }, { key: 'phone', label: 'Telefon' }]}
            rows={() => rows.map((r) => ({ name: r.s.name, group: byId(db.groups, r.s.groupId)?.name ?? '', tuition: r.s.tuition, debt: r.debt, phone: r.s.phone }))} />} />
        <DataTable
          rows={rows}
          rowKey={(r) => r.s.id}
          search={(r) => `${r.s.name} ${r.s.phone}`}
          searchPlaceholder="O‘quvchi ismi…"
          empty={<Empty icon={<CheckCircle2 className="h-5 w-5" />} title="Qarzdor yo‘q" body="Barcha kontrakt hisob-fakturalari to‘langan." />}
          cols={[
            { key: 'name', header: 'F.I.O.', primary: true, cell: (r) => <span className="font-medium text-t1">{r.s.name}</span> },
            { key: 'group', header: 'Guruh', cell: (r) => byId(db.groups, r.s.groupId)?.name ?? '—' },
            { key: 'phone', header: 'Telefon', hideMobile: true, cell: (r) => <span className="font-mono text-[11.5px] text-t2">{r.s.phone || '—'}</span> },
            { key: 'debt', header: 'Qarz', align: 'right', cell: (r) => <b className="text-neg">{mf(r.debt)}</b>, sort: (r) => r.debt },
            { key: 'act', header: '', cell: (r) => (
              <Button size="xs" variant="secondary" icon={<Wallet className="h-3.5 w-3.5" />}
                onClick={() => dispatch('edu.tuition.pay', { studentId: r.s.id, amount: r.debt, account: '5110' }, { success: 'To‘lov qabul qilindi' })}>
                To‘lov
              </Button>
            ) },
          ]}
        />
      </Card>
    </div>
  );
}

export type { Student };
