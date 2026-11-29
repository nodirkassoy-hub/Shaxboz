'use client';
/**
 * MAKTAB / O‘QUV MARKAZI BOSHQARUV PANELI
 *
 * Umumiy ERP paneli o‘rniga ta’lim uchun muhim ko‘rsatkichlar:
 * o‘quvchilar, guruhlar bandligi, kontrakt tushumi, qarzdorlik va
 * to‘lov dinamikasi. Barcha raqamlar haqiqiy hisob-fakturalardan.
 */
import { useMemo } from 'react';
import Link from 'next/link';
import {
  GraduationCap, Users, Wallet, TriangleAlert, ArrowRight, Receipt, Plus, TrendingUp, CalendarDays,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { useCtx } from './hooks';
import { schoolStats } from '@/lib/seed/school';
import { studentDebt } from '@/lib/ops-edu';
import { byId } from '@/lib/db';
import { PageHeader, Card, CardHeader, Badge, Button, DemoTag, cx, Progress, Empty } from '@/components/ui';
import { Spark } from '@/components/ui';
import { monthKey, monthLabel, addMonths, fmtDate, TODAY } from '@/lib/core/dates';

export default function SchoolDashboard() {
  const { db, s, mf, filters } = useCtx();
  const go = useApp((st) => st.go);
  const companyId = s.companyIds[0] ?? '';

  const stat = useMemo(() => (companyId ? schoolStats(db, companyId) : null), [db, companyId]);

  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => monthKey(addMonths(TODAY, -5 + i))), []);
  const series = useMemo(() => {
    const stuIds = new Set(db.students.filter((x) => x.companyId === companyId).map((x) => x.customerId));
    return months.map((m) => {
      const invs = db.invoices.filter((i) => i.kind === 'sales' && stuIds.has(i.customerId) && (i.memo || '').includes(`${m} oyi kontrakti`));
      return { m, billed: invs.reduce((a, i) => a + i.total, 0), paid: invs.reduce((a, i) => a + i.paid + i.credited, 0) };
    });
  }, [db, months, companyId]);

  const groups = useMemo(() => db.groups.filter((g) => g.companyId === companyId).map((g) => {
    const active = db.students.filter((x) => x.groupId === g.id && x.status === 'active').length;
    return { g, active, pct: Math.round((active / Math.max(1, g.capacity)) * 100) };
  }).sort((a, b) => b.pct - a.pct), [db, companyId]);

  const debtors = useMemo(() => db.students
    .filter((x) => x.companyId === companyId)
    .map((x) => ({ s: x, debt: studentDebt(db, x.id) }))
    .filter((r) => r.debt > 0).sort((a, b) => b.debt - a.debt).slice(0, 6), [db, companyId]);

  if (!stat || stat.total === 0) {
    return (
      <div>
        <PageHeader title="Ta’lim markazi" subtitle={<span className="flex items-center gap-2">O‘quvchilar, guruhlar va kontrakt to‘lovlari <DemoTag /></span>} />
        <Card>
          <Empty icon={<GraduationCap className="h-5 w-5" />} title="Hali o‘quvchi kiritilmagan"
            body="Birinchi guruhni yarating va o‘quvchilarni qabul qiling — kontrakt hisobi avtomatik yuritiladi."
            action={<Button variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => go('students', 'groups')}>Guruh yaratish</Button>} />
        </Card>
      </div>
    );
  }

  const rate = stat.billed > 0 ? Math.round((stat.collected / stat.billed) * 100) : 0;
  const maxBilled = Math.max(1, ...series.map((x) => x.billed));

  const KPI = [
    { l: 'Faol o‘quvchilar', v: String(stat.students), sub: `${stat.groups} guruh · ${Math.round((stat.students / Math.max(1, stat.capacity)) * 100)}% bandlik`, icon: GraduationCap, tone: 'text-accent', nav: ['students', 'students'] as const },
    { l: 'Oylik kutilma', v: mf(stat.monthlyExpected), sub: 'Faol kontraktlar yig‘indisi', icon: Wallet, tone: 'text-t1', nav: ['students', 'billing'] as const },
    { l: 'Yig‘ilgan', v: mf(stat.collected), sub: `Hisoblangan ${mf(stat.billed)} · ${rate}%`, icon: TrendingUp, tone: 'text-pos', nav: ['students', 'billing'] as const },
    { l: 'Qarzdorlik', v: mf(stat.open), sub: `${stat.debtors} o‘quvchi`, icon: TriangleAlert, tone: stat.open > 0 ? 'text-neg' : 'text-pos', nav: ['students', 'debtors'] as const },
  ];

  return (
    <div>
      <PageHeader title="Ta’lim boshqaruv paneli"
        subtitle={<span className="flex flex-wrap items-center gap-2">O‘quvchilar, kontrakt to‘lovlari va qarzdorlik — real ma’lumotdan <DemoTag /></span>}
        actions={<>
          <Button size="sm" icon={<Receipt className="h-3.5 w-3.5" />} onClick={() => go('students', 'billing')} className="hidden sm:inline-flex">Kontrakt hisobi</Button>
          <Button size="sm" variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => go('students', 'students')}>O‘quvchi</Button>
        </>} />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {KPI.map((k) => { const I = k.icon; return (
          <button key={k.l} onClick={() => go(k.nav[0] as never, k.nav[1])} className="rounded-2xl border border-line bg-surface-solid p-3 text-left transition hover:border-line-strong">
            <div className="flex items-center justify-between"><span className="text-[11px] font-medium text-t3">{k.l}</span><I className={cx('h-3.5 w-3.5', k.tone)} /></div>
            <p className={cx('num mt-1 truncate text-[17px] font-bold', k.tone)}>{k.v}</p>
            <p className="mt-0.5 truncate text-[10.5px] text-t3">{k.sub}</p>
          </button>
        ); })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Oylar dinamikasi */}
        <Card className="lg:col-span-2">
          <CardHeader title="Kontrakt tushumi" subtitle={`Oxirgi 6 oy · ${filters.currency}`} icon={<CalendarDays className="h-4 w-4" />}
            actions={<Badge tone={rate >= 80 ? 'pos' : rate >= 60 ? 'warn' : 'neg'} dot>Yig‘ilish {rate}%</Badge>} />
          <div className="space-y-2">
            {series.map((x) => (
              <div key={x.m} className="flex items-center gap-2">
                <span className="w-16 shrink-0 text-[11.5px] text-t3">{monthLabel(x.m).split(' ')[0]}</span>
                <div className="relative h-6 flex-1 overflow-hidden rounded-md bg-surface-2">
                  <div className="absolute inset-y-0 left-0 rounded-md bg-accent/25" style={{ width: `${(x.billed / maxBilled) * 100}%` }} />
                  <div className="absolute inset-y-0 left-0 rounded-md bg-accent" style={{ width: `${(x.paid / maxBilled) * 100}%` }} />
                </div>
                <span className="num w-24 shrink-0 text-right text-[11px] text-t1">{mf(x.paid)}</span>
                <span className="num hidden w-24 shrink-0 text-right text-[10.5px] text-t3 sm:block">{mf(x.billed)}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-3 text-[10.5px] text-t3">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-accent" /> To‘langan</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-accent/25" /> Hisoblangan</span>
          </div>
        </Card>

        {/* Qarzdorlar */}
        <Card>
          <CardHeader title="Eng katta qarzlar" icon={<TriangleAlert className="h-4 w-4" />}
            actions={<Button size="xs" variant="ghost" onClick={() => go('students', 'debtors')}>Barchasi <ArrowRight className="ml-0.5 h-3 w-3" /></Button>} />
          {debtors.length === 0 ? (
            <p className="py-6 text-center text-[12px] text-t3">Qarzdor yo‘q — barcha kontraktlar to‘langan.</p>
          ) : (
            <ul className="space-y-1.5">
              {debtors.map((d) => (
                <li key={d.s.id} className="flex items-center gap-2 rounded-xl px-1 py-1.5 hover:bg-surface-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-neg/10 text-[10px] font-bold text-neg">{d.s.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[12px] font-medium text-t1">{d.s.name}</span>
                    <span className="block truncate text-[10.5px] text-t3">{byId(db.groups, d.s.groupId)?.name}</span></span>
                  <span className="num shrink-0 text-[11.5px] font-semibold text-neg">{mf(d.debt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Guruhlar bandligi */}
        <Card className="lg:col-span-2">
          <CardHeader title="Guruhlar bandligi" subtitle={`${groups.length} guruh`} icon={<Users className="h-4 w-4" />}
            actions={<Button size="xs" variant="ghost" onClick={() => go('students', 'groups')}>Boshqarish <ArrowRight className="ml-0.5 h-3 w-3" /></Button>} />
          <div className="grid gap-2 sm:grid-cols-2">
            {groups.map(({ g, active, pct }) => (
              <div key={g.id} className="rounded-xl border border-line bg-surface-2/50 p-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-[12px] font-semibold text-t1">{g.name}</p>
                  <span className="num shrink-0 text-[11px] text-t2">{active}/{g.capacity}</span>
                </div>
                <Progress value={pct} tone={pct > 90 ? 'neg' : pct > 70 ? 'warn' : 'accent'} className="mt-1.5" height={5} />
                <p className="mt-1 card-sub text-[10.5px] text-t3">{g.schedule ?? 'jadval yo‘q'} · {mf(g.monthlyFee)}/oy</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Mini trend + tezkor havolalar */}
        <div className="space-y-3">
          <Card className="!p-3.5">
            <p className="card-sub text-[11px] text-t3">Oylik tushum trendi</p>
            <div className="mt-1 flex items-end gap-1.5">
              <p className="num text-[19px] font-bold text-t1">{mf(series[series.length - 1]?.paid ?? 0)}</p>
              <Spark data={series.map((x) => x.paid)} height={28} className="mb-1 flex-1" />
            </div>
            <p className="mt-1 text-[10.5px] text-t3">Joriy oy: {monthLabel(monthKey(TODAY))}</p>
          </Card>
          <Card className="!p-3.5">
            <p className="text-[12px] font-semibold text-t1">Tezkor amallar</p>
            <div className="mt-2 space-y-1.5">
              {[
                { l: 'Kontrakt hisobini chiqarish', m: 'students', t: 'billing', icon: Receipt },
                { l: 'O‘quvchi qabul qilish', m: 'students', t: 'students', icon: Plus },
                { l: 'To‘lovlarni qabul qilish', m: 'students', t: 'debtors', icon: Wallet },
                { l: 'Xato Radar', m: 'ai', t: 'radar', icon: TriangleAlert },
              ].map((q) => { const I = q.icon; return (
                <Link key={q.l} href="#" onClick={(e) => { e.preventDefault(); go(q.m as never, q.t); }}
                  className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-[12px] text-t2 hover:bg-surface-2 hover:text-t1">
                  <I className="h-3.5 w-3.5 text-t3" />{q.l}<ArrowRight className="ml-auto h-3 w-3 text-t3" />
                </Link>
              ); })}
            </div>
          </Card>
          <p className="px-1 text-[10px] text-t3">Ma’lumot sanasi: {fmtDate(TODAY)} · demo</p>
        </div>
      </div>
    </div>
  );
}
