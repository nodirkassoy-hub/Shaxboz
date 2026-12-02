'use client';
/**
 * SOZLAMALAR → TASHKILOT
 *
 * Kompaniyalar, filiallar, omborlar va xodimlar — bitta joyda ko'rish va
 * tahrirlash. Bu yerda faqat mavjud ma'lumot ko'rsatiladi va o'zgartiriladi;
 * yangi kompaniya ochish huquq (approve) talab qiladi va demo rejimda yopiq.
 */
import { useState } from 'react';
import { Building2, GitBranch, Warehouse, Users, ArrowUpRight, Search, Pencil, Check, X } from 'lucide-react';
import { useApp } from '@/lib/store';
import { useCtx } from '@/components/dash/hooks';
import { Card, CardHeader, Button, Badge, Input, Field, cx, Modal } from '@/components/ui';
import { DataTable } from '@/components/ui/DataTable';
import { fmtDate } from '@/lib/core/dates';
import type { Employee } from '@/lib/types';

export function OrganizationSettings() {
  const { db } = useCtx();
  const go = useApp((s) => s.go);
  const filters = useApp((s) => s.filters);
  const setFilters = useApp((s) => s.setFilters);
  const [edit, setEdit] = useState<Employee | null>(null);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Kompaniyalar" subtitle="Har bir kompaniya — alohida yuridik shaxs, o‘z hisob raqamlari va soliq hisobi bilan" icon={<Building2 className="h-4 w-4" />} />
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {db.companies.map((c) => {
            const brs = c.branchIds.length;
            const whs = db.warehouses.filter((w) => w.companyId === c.id).length;
            const active = filters.companyId === c.id;
            return (
              <button key={c.id} onClick={() => setFilters({ companyId: c.id, branchId: 'all', warehouseId: 'all' })}
                className={cx('rounded-xl border p-3 text-left transition', active ? 'border-accent bg-accent-soft/40' : 'border-line hover:border-line-strong')}>
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: c.color + '22', color: c.color }}><Building2 className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-t1">{c.name}</p>
                    <p className="text-[11px] text-t3">{c.kind === 'manufacturing' ? 'Ishlab chiqarish' : c.kind === 'trading' ? 'Savdo' : 'Xizmat'} · STIR {c.stir}</p>
                  </div>
                  {active && <Badge tone="accent">Joriy</Badge>}
                </div>
                <p className="mt-2 flex gap-3 text-[11px] text-t3"><span>{brs} filial</span><span>{whs} ombor</span><span>QQS {c.vatPayer ? 'to‘lovchi' : 'to‘lovchi emas'}</span></p>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-t3">Kartochkani bosish — butun tizim filtri shu kompaniyaga o‘tadi. Yangi kompaniya qo‘shish uchun menejerga murojaat qiling (tarif va yuridik hujjatlar talab qilinadi).</p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Filiallar" subtitle={`${db.branches.length} ta`} icon={<GitBranch className="h-4 w-4" />} />
          <div className="space-y-2">
            {db.companies.flatMap((c) => c.branchIds.map((bid) => ({ c, b: db.branches.find((x) => x.id === bid) }))).filter((x) => x.b).map(({ c, b }) => (
              <div key={`${c.id}-${b!.id}`} className="flex flex-wrap items-center gap-2 rounded-xl border border-line px-3 py-2 text-[12.5px]">
                <span className="font-medium text-t1">{b!.name}</span>
                <span className="text-[11px] text-t3">{b!.city}</span>
                <span className="ml-auto flex items-center gap-2">
                  <span className="rounded-md px-1.5 py-0.5 text-[10.5px]" style={{ background: c.color + '1a', color: c.color }}>{c.name}</span>
                  <span className="num text-[11px] text-t3">{db.warehouses.filter((w) => w.branchId === b!.id).length} ombor</span>
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Omborlar" subtitle={`${db.warehouses.length} ta`} icon={<Warehouse className="h-4 w-4" />} actions={<Button size="xs" variant="ghost" onClick={() => go('warehouse', 'stock')}>Qoldiqlar<ArrowUpRight className="h-3 w-3" /></Button>} />
          <div className="space-y-2">
            {db.warehouses.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line px-3 py-2 text-[12.5px]">
                <span className="font-mono text-[11px] text-t3">{w.code}</span>
                <span className="font-medium text-t1">{w.name}</span>
                <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[10.5px] text-t3">{w.kind === 'raw' ? 'Xomashyo' : w.kind === 'finished' ? 'Tayyor mahsulot' : 'Tovar'}</span>
                <span className="ml-auto text-[11px] text-t3">{w.manager} · {db.branches.find((b) => b.id === w.branchId)?.name}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Xodimlar" subtitle={`${db.employees.length} ta xodim · ish haqi va bo‘lim ma’lumotlari`} icon={<Users className="h-4 w-4" />} actions={<Button size="xs" variant="ghost" onClick={() => go('hr', 'employees')}>HR bo‘limi<ArrowUpRight className="h-3 w-3" /></Button>} />
        <DataTable rows={db.employees} rowKey={(e) => e.id} search={(e) => `${e.name} ${e.code} ${e.department} ${e.position}`} pageSize={8} dense
          onRow={(e) => setEdit(e)}
          searchPlaceholder="Ism, bo‘lim yoki lavozim…"
          cols={[
            { key: 'n', header: 'Xodim', primary: true, cell: (e) => <span className="font-medium">{e.name}</span> },
            { key: 'p', header: 'Lavozim', cell: (e) => <span className="text-t2">{e.position}</span> },
            { key: 'd', header: 'Bo‘lim', hideMobile: true, cell: (e) => <Badge>{e.department}</Badge> },
            { key: 'b', header: 'Filial', hideMobile: true, cell: (e) => db.branches.find((b) => b.id === e.branchId)?.name || '—' },
            { key: 's', header: 'Ish haqi', align: 'right', cell: (e) => <span className="num">{e.salary.toLocaleString('ru-RU').replace(/\u00a0/g, ' ')}</span> },
            { key: 'h', header: 'Qabul', hideMobile: true, cell: (e) => fmtDate(e.hired) },
          ]} />
      </Card>

      <EmployeeModal emp={edit} onClose={() => setEdit(null)} />
    </div>
  );
}

function EmployeeModal({ emp, onClose }: { emp: Employee | null; onClose: () => void }) {
  const dispatch = useApp((s) => s.dispatch);
  const { db } = useCtx();
  const [phone, setPhone] = useState(emp?.phone || '');
  const [email, setEmail] = useState(emp?.email || '');
  const [pos, setPos] = useState(emp?.position || '');
  // Har ochilganda yangi xodim ma'lumoti bilan to'ldirish
  const key = emp?.id || 'none';
  const [last, setLast] = useState(key);
  if (key !== last) { setLast(key); setPhone(emp?.phone || ''); setEmail(emp?.email || ''); setPos(emp?.position || ''); }
  if (!emp) return null;
  const dirty = phone !== (emp.phone || '') || email !== (emp.email || '') || pos !== emp.position;
  return (
    <Modal open onClose={onClose} title={emp.name} subtitle={`${emp.code} · ${db.branches.find((b) => b.id === emp.branchId)?.name || ''}`} icon={<Users className="h-4 w-4" />} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Bekor</Button>
        <Button variant="primary" disabled={!dirty} icon={<Check className="h-3.5 w-3.5" />}
          onClick={() => { const r = dispatch('emp.update', { id: emp.id, patch: { phone, email, position: pos } }, { success: 'Xodim ma’lumoti saqlandi' }); if (r) onClose(); }}>Saqlash</Button></>}>
      <div className="space-y-2">
        <Field label="Lavozim"><Input value={pos} onChange={(e) => setPos(e.target.value)} maxLength={60} /></Field>
        <Field label="Telefon"><Input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={24} /></Field>
        <Field label="Email"><Input value={email} onChange={(e) => setEmail(e.target.value)} maxLength={60} type="email" /></Field>
        <p className="text-[11px] text-t3">O‘zgarish audit jurnaliga yoziladi (kim, qachon, nima o‘zgartirdi).</p>
      </div>
    </Modal>
  );
}
