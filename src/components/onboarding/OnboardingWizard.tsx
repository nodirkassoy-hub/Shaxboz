'use client';
/**
 * ONBOARDING — tashkilot turini tanlash va profilni to‘ldirish.
 *
 * Ikki qadam, lekin bitta oqim:
 *  1. Tur kartalari (maktab / kompaniya / zavod / korxona / savdo / xizmat).
 *  2. **Faqat shu turga tegishli** savollar + umumiy yuridik ma’lumotlar.
 *
 * Tur serverga `PUT /api/billing/organization` bilan yoziladi va butun
 * interfeys (menyu, dashboard, hisobotlar) shunga moslashadi.
 */
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, ArrowLeft, Briefcase, Building, Building2, Check, Factory, GraduationCap,
  Loader2, Sparkles, TriangleAlert, Truck,
} from 'lucide-react';
import { useBilling } from '@/lib/billing/store';
import { ORG_TYPES, fieldsFor, type OrgType } from '@/lib/config/org';
import { cx } from '@/components/ui';

const ICONS: Record<string, typeof Building2> = {
  GraduationCap, Building2, Factory, Building, Truck, Briefcase,
};

export function OnboardingWizard({ initialType = null, mode = 'app' }: { initialType?: OrgType | null; mode?: 'app' | 'page' }) {
  const router = useRouter();
  const account = useBilling((s) => s.account);
  const setOrgType = useBilling((s) => s.setOrgType);
  const saveOrgProfile = useBilling((s) => s.saveOrgProfile);
  const server = useBilling((s) => s.server);

  const startType = initialType ?? account?.org?.type ?? null;
  const [step, setStep] = useState<1 | 2>(startType ? 2 : 1);
  const [type, setType] = useState<OrgType | null>(startType);
  const [data, setData] = useState<Record<string, string>>(() => ({ ...(account?.org?.data ?? {}) }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [top, setTop] = useState<string | null>(null);

  // Serverdan kelgan profil kechiksa — maydonlarni to‘ldiramiz (bir marta).
  useEffect(() => {
    const d = server?.account?.org?.data;
    if (d && Object.keys(d).length && !Object.keys(data).length) setData({ ...d });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server?.account?.org?.data]);

  const defs = useMemo(() => (type ? fieldsFor(type) : []), [type]);
  const typeDef = type ? ORG_TYPES.find((t) => t.id === type) : null;

  const pick = async (t: OrgType) => {
    setType(t); setErrors({}); setTop(null);
    const r = await setOrgType(t);
    if (!r.ok) { setTop(r.error || 'Turni saqlab bo‘lmadi.'); return; }
    setStep(2);
  };

  const submit = async () => {
    if (!type) return;
    setTop(null);
    // Lokal tekshiruv (serverniki ham bor — bu tez javob uchun)
    const e: Record<string, string> = {};
    for (const f of defs) {
      if (f.required && !String(data[f.key] ?? '').trim()) e[f.key] = `“${f.label}” to‘ldirilishi shart.`;
      if (f.kind === 'number' && String(data[f.key] ?? '').trim() && !(Number(data[f.key]) >= 0)) e[f.key] = 'Musbat raqam kiriting.';
    }
    if (Object.keys(e).length) { setErrors(e); setTop('Belgilangan maydonlarni to‘ldiring.'); return; }

    setBusy(true);
    const r = await saveOrgProfile(type, data);
    setBusy(false);
    if (!r.ok) {
      if (r.errors?.length) setErrors(Object.fromEntries(r.errors.map((x) => [x.field, x.message])));
      setTop(r.error || 'Profilni saqlab bo‘lmadi.');
      return;
    }
    router.push('/app');
  };

  return (
    <div className={cx('mx-auto w-full', mode === 'page' ? 'max-w-5xl px-4 py-10 sm:px-6' : 'max-w-4xl')}>
      {/* Qadam ko‘rsatkichi */}
      <ol className="mb-6 flex items-center gap-3 text-[12px]">
        {[{ n: 1, l: 'Tashkilot turi' }, { n: 2, l: 'Ma’lumotlar' }].map((s, i) => (
          <li key={s.n} className="flex items-center gap-2">
            <span className={cx('num grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold',
              step > s.n ? 'bg-pos/15 text-pos' : step === s.n ? 'bg-accent text-white' : 'bg-surface-3 text-t3')}>
              {step > s.n ? <Check className="h-3.5 w-3.5" /> : s.n}
            </span>
            <span className={cx('font-semibold', step === s.n ? 'text-t1' : 'text-t3')}>{s.l}</span>
            {i === 0 && <span className="mx-1 h-px w-8 bg-line-strong sm:w-14" />}
          </li>
        ))}
      </ol>

      {top && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-neg/30 bg-neg/8 p-3 text-[12.5px] text-neg">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {top}
        </div>
      )}

      {step === 1 ? (
        <>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent-soft text-accent"><Sparkles className="h-4 w-4" /></span>
            <div>
              <h1 className="text-[20px] font-extrabold tracking-[-0.02em] text-t1 sm:text-[24px]">Tashkilotingiz turi qanday?</h1>
              <p className="text-[12.5px] text-t2">Tanlovingiz menyu, boshqaruv paneli va hisobotlarni belgilaydi — keyin o‘zgartirish mumkin.</p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ORG_TYPES.map((t) => {
              const Icon = ICONS[t.icon] ?? Building2;
              const active = type === t.id;
              return (
                <button
                  key={t.id} onClick={() => void pick(t.id)} disabled={busy}
                  aria-pressed={active}
                  className={cx('group relative flex flex-col items-start gap-2 overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200',
                    'hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-lg focus-visible:-translate-y-0.5',
                    active ? 'border-accent bg-accent-soft shadow-lg' : 'border-line bg-surface-solid')}
                >
                  <span className={cx('absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full border transition',
                    active ? 'border-accent bg-accent text-white' : 'border-line-strong text-transparent group-hover:border-accent/40')}>
                    <Check className="h-3 w-3" />
                  </span>
                  <span className={cx('grid h-10 w-10 place-items-center rounded-xl transition-colors',
                    active ? 'bg-accent text-white' : 'bg-surface-2 text-accent group-hover:bg-accent-soft')}>
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                  </span>
                  <span className="mt-0.5 pr-6 text-[14px] font-bold leading-tight text-t1">{t.name}</span>
                  <span className="text-[12px] leading-relaxed text-t2">{t.desc}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    {t.modules.filter((m) => !['dashboard', 'settings', 'notifications', 'documents'].includes(m)).slice(0, 4).map((m) => (
                      <span key={m} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-t3">{MODULE_SHORT[m] ?? m}</span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-[11.5px] text-t3">
            Har bir tur uchun savollar va modullar farq qiladi. Masalan, maktabda o‘quvchilar va kontrakt to‘lovlari, zavodda esa BOM va tannarx birinchi o‘rinda turadi.
          </p>
        </>
      ) : (
        typeDef && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white">
                  {(() => { const I = ICONS[typeDef.icon] ?? Building2; return <I className="h-4 w-4" />; })()}
                </span>
                <div>
                  <h1 className="text-[19px] font-extrabold tracking-[-0.02em] text-t1 sm:text-[22px]">{typeDef.name} — ma’lumotlar</h1>
                  <p className="text-[12px] text-t2">Faqat shu turga tegishli savollar. Keyin ham to‘ldirish mumkin.</p>
                </div>
              </div>
              <button onClick={() => setStep(1)} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-t2 hover:bg-surface-2">
                <ArrowLeft className="h-3.5 w-3.5" /> Turini o‘zgartirish
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {defs.map((f) => {
                const err = errors[f.key];
                const val = data[f.key] ?? '';
                const set = (v: string) => { setData((d) => ({ ...d, [f.key]: v })); setErrors((e) => ({ ...e, [f.key]: '' })); };
                return (
                  <label key={f.key} className={cx('block', f.kind === 'textarea' && 'sm:col-span-2')}>
                    <span className="mb-1 flex items-center gap-1 text-[11.5px] font-semibold text-t2">
                      {f.label}{f.required && <span className="text-neg">*</span>}
                    </span>
                    {f.kind === 'select' ? (
                      <select value={val} onChange={(e) => set(e.target.value)}
                        className={cx('field h-9 w-full text-[12.5px]', err && 'border-neg')}>
                        <option value="">— tanlang —</option>
                        {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : (
                      <input
                        value={val} onChange={(e) => set(e.target.value)}
                        inputMode={f.kind === 'number' ? 'numeric' : 'text'}
                        placeholder={f.placeholder}
                        className={cx('field h-9 w-full text-[12.5px]', err && 'border-neg')}
                      />
                    )}
                    {err ? <span className="mt-0.5 block text-[11px] text-neg">{err}</span>
                      : f.hint ? <span className="mt-0.5 block text-[10.5px] text-t3">{f.hint}</span> : null}
                  </label>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button onClick={() => void submit()} disabled={busy}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                {mode === 'page' ? 'Saqlash va panelni ochish' : 'Saqlash'}
              </button>
              <button onClick={() => router.push('/app')} className="inline-flex h-10 items-center gap-1 rounded-xl px-3 text-[12.5px] font-medium text-t2 hover:bg-surface-2">
                Keyinroq to‘ldiraman <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )
      )}
    </div>
  );
}

const MODULE_SHORT: Record<string, string> = {
  students: 'O‘quvchilar', accounting: 'Buxgalteriya', finance: 'Moliya', sales: 'Sotuv',
  purchasing: 'Xarid', inventory: 'Ombor', warehouse: 'Omborlar', manufacturing: 'Ishlab chiqarish',
  crm: 'CRM', hr: 'HR', taxes: 'Soliqlar', assets: 'Asosiy vositalar', projects: 'Loyihalar',
  reports: 'Hisobotlar', analytics: 'Analitika', approvals: 'Tasdiqlash', ai: 'AI CFO',
};
