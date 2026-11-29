'use client';
/**
 * XATO RADAR — buxgalteriya xatolarini ko‘rish va boshqarish.
 *
 * Har bir topilma uchun: nima, qayerda, nima uchun shubhali, moliyaviy ta’sir,
 * tavsiya, jiddiylik va ko‘rib chiqish holati. Radar **o‘zi hech narsani
 * o‘zgartirmaydi** — tuzatish faqat foydalanuvchi tugmani bosganda, tasdiqlash
 * oynasi orqali bajariladi va audit jurnaliga yoziladi.
 */
import { useMemo, useState } from 'react';
import {
  ShieldAlert, TriangleAlert, CircleCheck, EyeOff, Wrench, ArrowRight, ScanSearch, Filter, CheckCheck,
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { useCtx } from '@/components/dash/hooks';
import { runRadar, severityLabel, kindLabel, type RadarFinding, type RadarSeverity } from '@/lib/audit-radar';
import { PageHeader, Card, CardHeader, Button, Badge, Segmented, cx, DemoTag, Empty, Confirm } from '@/components/ui';

const SEV_TONE: Record<RadarSeverity, 'neg' | 'warn' | 'info' | 'neutral'> = {
  critical: 'neg', high: 'warn', medium: 'info', low: 'neutral',
};

export default function RadarPage() {
  const { db, s, mf } = useCtx();
  const { dispatch, go, role } = useApp();
  const [sev, setSev] = useState<'all' | RadarSeverity>('all');
  const [status, setStatus] = useState<'open' | 'all'>('open');
  const [confirm, setConfirm] = useState<RadarFinding | null>(null);

  const radar = useMemo(() => runRadar(db, s), [db, s]);
  const stateOf = (f: RadarFinding) => db.radarState?.[f.id];

  const visible = useMemo(() => radar.findings.filter((f) => {
    const st = stateOf(f);
    if (status === 'open' && st && st !== 'reviewed') return false;
    if (sev !== 'all' && f.severity !== sev) return false;
    return true;
  }), [radar.findings, sev, status, db.radarState]);

  const setStatusOf = (f: RadarFinding, v: 'reviewed' | 'resolved' | 'ignored') =>
    dispatch('radar.review', { id: f.id, status: v }, { success: v === 'resolved' ? 'Hal qilindi deb belgilandi' : v === 'ignored' ? 'E’tiborsiz qoldirildi' : 'Ko‘rib chiqildi' });

  return (
    <div>
      <PageHeader title="Xato Radar" crumbs={['AI CFO', 'Xato Radar']}
        subtitle={<span className="flex items-center gap-2">Buxgalteriya xatolari va shubhali operatsiyalar — har biri izoh, ta’sir va tavsiya bilan <DemoTag /></span>}
        actions={<Segmented options={[{ id: 'open', label: 'Ochiq' }, { id: 'all', label: 'Barchasi' }]} value={status} onChange={(v) => setStatus(v as 'open' | 'all')} />}
      />

      {/* Xulosa */}
      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <div className="rounded-2xl border border-line bg-surface-solid p-3">
          <p className="text-[11px] text-t3">Jami ta’sir</p>
          <p className="num mt-0.5 truncate text-[17px] font-bold text-neg">{mf(radar.impact)}</p>
          <p className="text-[10.5px] text-t3">{radar.findings.length} ta topilma</p>
        </div>
        {(['critical', 'high', 'medium', 'low'] as RadarSeverity[]).map((k) => (
          <button key={k} onClick={() => setSev(sev === k ? 'all' : k)}
            className={cx('rounded-2xl border p-3 text-left transition', sev === k ? 'border-accent bg-accent-soft' : 'border-line bg-surface-solid hover:border-line-strong')}>
            <p className="text-[11px] text-t3">{severityLabel[k]}</p>
            <p className={cx('num mt-0.5 text-[17px] font-bold', k === 'critical' ? 'text-neg' : k === 'high' ? 'text-warn' : 'text-t1')}>{radar.counts[k]}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-2.5">
          {visible.length === 0 ? (
            <Card><Empty icon={<CheckCheck className="h-5 w-5" />} title="Shubhali yozuv topilmadi" body="Hozircha barcha tekshiruvlar toza. Radar har safar ma’lumot o‘zgarganda qayta hisoblanadi." /></Card>
          ) : visible.map((f) => {
            const st = stateOf(f);
            return (
              <div key={f.id} className="rounded-2xl border border-line bg-surface-solid p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={SEV_TONE[f.severity]} dot>{severityLabel[f.severity]}</Badge>
                      <Badge>{kindLabel[f.kind]}</Badge>
                      {st === 'reviewed' && <Badge tone="info">Ko‘rib chiqilgan</Badge>}
                      {st === 'resolved' && <Badge tone="pos"><CircleCheck className="mr-0.5 inline h-3 w-3" />Hal qilingan</Badge>}
                      {st === 'ignored' && <Badge tone="neutral"><EyeOff className="mr-0.5 inline h-3 w-3" />E’tiborsiz</Badge>}
                    </div>
                    <p className="mt-1.5 text-[13.5px] font-semibold leading-snug text-t1">{f.title}</p>
                    <p className="text-[11.5px] text-t3">{f.where}</p>
                  </div>
                  {f.impact > 0 && (
                    <div className="text-right">
                      <p className="text-[10.5px] text-t3">Moliyaviy ta’sir</p>
                      <p className="num text-[13px] font-bold text-neg">{mf(f.impact)}</p>
                    </div>
                  )}
                </div>

                <p className="mt-2 text-[12px] leading-relaxed text-t2"><b className="text-t1">Nima uchun:</b> {f.why}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-t2"><b className="text-t1">Tavsiya:</b> {f.fix}</p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {f.action && (
                    <Button size="xs" variant="primary" icon={<Wrench className="h-3.5 w-3.5" />} onClick={() => setConfirm(f)}>{f.action.label}</Button>
                  )}
                  {f.nav && (
                    <Button size="xs" variant="secondary" icon={<ArrowRight className="h-3.5 w-3.5" />} onClick={() => go(f.nav!.module as never, f.nav!.tab, f.nav!.params)}>
                      Hujjatni ochish
                    </Button>
                  )}
                  {st !== 'resolved' && (
                    <Button size="xs" variant="ghost" icon={<CheckCheck className="h-3.5 w-3.5" />} onClick={() => setStatusOf(f, 'resolved')}>Hal qilindi</Button>
                  )}
                  {st !== 'ignored' && (
                    <Button size="xs" variant="ghost" icon={<EyeOff className="h-3.5 w-3.5" />} onClick={() => setStatusOf(f, 'ignored')}>E’tiborsiz</Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-3">
          <Card className="!p-3.5">
            <div className="flex items-center gap-1.5"><ScanSearch className="h-4 w-4 text-accent" /><h3 className="text-[12.5px] font-semibold text-t1">Nima tekshirildi</h3></div>
            <ul className="mt-2 space-y-1">
              {radar.checked.map((c) => <li key={c} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-t2"><CheckCheck className="mt-0.5 h-3 w-3 shrink-0 text-pos" />{c}</li>)}
            </ul>
            <p className="mt-2.5 rounded-lg bg-surface-2 p-2 text-[10.5px] leading-relaxed text-t3">
              Radar hech narsani o‘zi o‘zgartirmaydi. Har bir tuzatish sizning tasdiqlashingizdan keyin bajariladi va audit jurnaliga yoziladi.
            </p>
          </Card>
          <Card className="!p-3.5">
            <div className="flex items-center gap-1.5"><Filter className="h-4 w-4 text-t3" /><h3 className="text-[12.5px] font-semibold text-t1">Turi bo‘yicha</h3></div>
            <ul className="mt-2 space-y-0.5">
              {Object.entries(radar.findings.reduce((a, f) => { a[f.kind] = (a[f.kind] || 0) + 1; return a; }, {} as Record<string, number>))
                .sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                  <li key={k} className="flex items-center justify-between text-[11.5px]"><span className="text-t2">{kindLabel[k as RadarFinding['kind']]}</span><span className="num font-semibold text-t1">{v}</span></li>
                ))}
            </ul>
          </Card>
        </div>
      </div>

      <Confirm
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.action?.label ?? 'Tuzatishni tasdiqlash'}
        tone={confirm?.kind === 'overdue_receivable' ? 'primary' : 'danger'}
        confirmLabel="Tasdiqlash"
        body={<>Bu amal <b>{confirm?.impact ? mf(confirm.impact) : ''}</b> ta’sirga ega yozuvni o‘zgartiradi va audit jurnaliga yoziladi. Davom etasizmi?</>}
        onConfirm={() => {
          if (confirm?.action) {
            dispatch(confirm.action.type, confirm.action.payload, { success: 'Tuzatish bajarildi' });
            dispatch('radar.review', { id: confirm.id, status: 'resolved' }, { silent: true });
          }
          setConfirm(null);
        }}
      />
    </div>
  );
}

export { ShieldAlert, TriangleAlert };
