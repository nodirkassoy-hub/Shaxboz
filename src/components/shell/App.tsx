'use client';
import { useEffect, lazy, Suspense, useState } from 'react';
import { useApp } from '@/lib/store';
import { can } from '@/lib/rbac';
import { useT } from '@/lib/i18n';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileNav } from './MobileNav';
import { GlobalSearch } from './GlobalSearch';
import { Toaster, Empty, Skeleton, Button, cx } from '@/components/ui';
import { LogoMark } from './Logo';
import { Lock, Sparkles, AlertTriangle, RefreshCw, WifiOff } from 'lucide-react';
import type { ModuleId } from '@/lib/types';
import { useBilling } from '@/lib/billing/store';
import { UpgradeGate } from '@/components/billing/UpgradeGate';
import { TrialBar } from '@/components/billing/TrialBar';
import { DEMO_ERROR_KEY } from '@/lib/demo/loader';
import { ErrorBoundary } from './ErrorBoundary';

import { SetupBanner } from '@/components/dash/SetupBanner';
import { BuxRobot } from '@/components/ai/BuxRobot';

// Lazy-loaded modules (code-splitting per module)
const MODULES: Record<ModuleId, React.ComponentType> = {
  dashboard: lazy(() => import('@/components/dash/Dashboard')),
  ai: lazy(() => import('@/components/ai/AiPage')),
  approvals: lazy(() => import('@/components/modules/Approvals')),
  accounting: lazy(() => import('@/components/modules/Accounting')),
  finance: lazy(() => import('@/components/modules/Finance')),
  sales: lazy(() => import('@/components/modules/Sales')),
  purchasing: lazy(() => import('@/components/modules/Purchasing')),
  inventory: lazy(() => import('@/components/modules/Inventory')),
  warehouse: lazy(() => import('@/components/modules/Warehouse')),
  manufacturing: lazy(() => import('@/components/modules/Manufacturing')),
  crm: lazy(() => import('@/components/modules/Crm')),
  hr: lazy(() => import('@/components/modules/Hr')),
  taxes: lazy(() => import('@/components/modules/Taxes')),
  documents: lazy(() => import('@/components/modules/Documents')),
  assets: lazy(() => import('@/components/modules/Assets')),
  projects: lazy(() => import('@/components/modules/Projects')),
  reports: lazy(() => import('@/components/modules/Reports')),
  analytics: lazy(() => import('@/components/modules/Analytics')),
  notifications: lazy(() => import('@/components/modules/Notifications')),
  settings: lazy(() => import('@/components/modules/Settings')),
  students: lazy(() => import('@/components/modules/Students')),
  // Obuna — o'z manziliga ega sahifa; quyidagi effekt uni ochadi.
  subscription: () => <PageSkeleton />,
};
const AiDrawer = lazy(() => import('@/components/ai/AiDrawer'));

function PageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-72" /><Skeleton className="h-4 w-96" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
      <div className="grid gap-3 lg:grid-cols-3"><Skeleton className="h-72 lg:col-span-2" /><Skeleton className="h-72" /></div>
    </div>
  );
}

/** Yuklanish holati — 300 ms dan keyin progress ko‘rsatiladi, skeleton 1 s ichida almashadi. */
function Boot({ slow }: { slow: boolean }) {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto anim-pop"><LogoMark size={52} /></div>
        <div className="mt-4 text-[15px] font-semibold text-t1">FINEXPERT</div>
        <div className="mt-1 text-[12.5px] text-t3">{slow ? 'Demo ma’lumotlar yuklanmoqda…' : 'Ish stoli tayyorlanmoqda…'}</div>
        <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-surface-3"><div className="skeleton h-full w-2/3" /></div>
        <div className="mt-6 space-y-2 opacity-60">
          <div className="grid grid-cols-3 gap-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
          <Skeleton className="h-24" />
        </div>
      </div>
    </div>
  );
}

function LoadError({ code, detail, onRetry }: { code: string | null; detail?: string | null; onRetry: () => void }) {
  const t = useT();
  const key = (code && DEMO_ERROR_KEY[code as keyof typeof DEMO_ERROR_KEY]) || 'errors.server';
  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface-solid p-6 text-center shadow-pop">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-neg/10 text-neg"><WifiOff className="h-6 w-6" /></div>
        <h1 className="mt-4 text-[17px] font-semibold text-t1">{t('errors.title')}</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-t2">{t(key)}</p>
        {/* Texnik tafsilot faqat diagnostika uchun, yig‘ilgan holda */}
        {detail && (
          <details className="mt-3 text-left">
            <summary className="cursor-pointer text-[11.5px] text-t3 hover:text-t1">Texnik tafsilot</summary>
            <p className="mt-1.5 max-h-24 overflow-auto break-words rounded-xl bg-surface-2 p-2 font-mono text-[10.5px] leading-relaxed text-t3">{detail}</p>
          </details>
        )}
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Button variant="primary" size="md" icon={<RefreshCw className="h-4 w-4" />} onClick={onRetry}>{t('errors.retry')}</Button>
          <Button size="md" onClick={() => window.location.reload()}>{t('errors.reload')}</Button>
        </div>
        <p className="mt-4 text-[11.5px] leading-relaxed text-t3">
          {t('errors.help')} <a href="/contact" className="text-accent hover:underline">{t('errors.support')}</a>
        </p>
        <a href="/app" className="mt-3 inline-block text-[11.5px] font-medium text-t3 hover:text-t1">← Demoni qaytadan boshlash</a>
      </div>
    </div>
  );
}

export function App() {
  const { status, errorCode, errorDetail, init, retry, nav, role, sidebarCollapsed, aiOpen, openAi, go, readOnly, lang } = useApp();
  const t = useT();
  const initBilling = useBilling((s) => s.init);
  const [slow, setSlow] = useState(false);

  useEffect(() => { void initBilling(); }, [initBilling]);
  useEffect(() => { void init(); }, [init]);
  useEffect(() => {
    if (status !== 'loading') { setSlow(false); return; }
    const id = setTimeout(() => setSlow(true), 350);
    return () => clearTimeout(id);
  }, [status]);

  useEffect(() => { (window as unknown as { __go: typeof go }).__go = go; }, [go]);

  // "Obuna" — alohida manzilli sahifa (/subscription). Ilova ichida modul emas,
  // shuning uchun nav o'zgarganda to'liq sahifaga o'tamiz.
  useEffect(() => {
    if (nav.module === 'subscription' && typeof window !== 'undefined') window.location.assign('/subscription');
  }, [nav.module]);

  if (status === 'error') return <LoadError code={errorCode} detail={errorDetail} onRetry={() => void retry()} />;
  if (status !== 'ready') return <Boot slow={slow} />;

  const Mod = MODULES[nav.module];
  const roleAllowed = can(role, nav.module);
  const planAllowed = useBilling.getState().canUse(nav.module);
  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className={cx('transition-[padding] duration-300 md:pl-[76px]', !sidebarCollapsed && 'lg:pl-[256px]')}>
        <Topbar />
        <main className="mx-auto max-w-[1600px] px-3 pb-28 pt-4 sm:px-5 md:pb-10 lg:px-7" key={nav.module + (nav.tab || '') + (readOnly ? '-ro' : '')}>
          <TrialBar />
          <SetupBanner />
          <ErrorBoundary resetKey={nav.module + (nav.tab || '')} lang={lang}>
          <Suspense fallback={<PageSkeleton />}>
            {!roleAllowed ? (
              <Empty icon={<Lock className="h-5 w-5" />} title={t('common.noAccess')} body="Joriy rolingiz uchun bu bo‘lim yopiq. Rolni profil menyusidan o‘zgartirishingiz mumkin (demo)." action={<Button onClick={() => go('dashboard')}>Boshqaruv paneliga qaytish</Button>} />
            ) : !planAllowed ? (
              <UpgradeGate module={nav.module} />
            ) : (
              <Mod />
            )}
          </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <MobileNav />
      <GlobalSearch />
      {aiOpen && <Suspense fallback={null}><AiDrawer /></Suspense>}
      {!aiOpen && nav.module !== 'ai' && can(role, 'ai') && (
        <button onClick={() => openAi()} className="anim-pop fixed bottom-6 right-6 z-40 hidden items-center gap-2.5 rounded-2xl border border-line bg-surface-solid py-2 pl-2 pr-4 text-[13px] font-semibold text-t1 shadow-pop transition hover:scale-[1.03] hover:border-accent/40 md:flex" aria-label="AI CFO — ovozli yordamchi">
          <BuxRobot state="idle" size={30} showLabel={false} glow={0} />
          <span className="flex flex-col items-start leading-tight">
            <span className="text-[10px] font-medium uppercase tracking-wider text-t3">Ovozli yordamchi</span>
            <span className="text-[13px] font-semibold text-t1">AI CFO</span>
          </span>
          <span className="live-dot ml-0.5 h-2 w-2 rounded-full bg-pos" />
        </button>
      )}
      <UpgradeGate.Modal />
      <Toaster />
    </div>
  );
}

/** Ichki xato uchun zaxira UI (error boundary) — sahifa oq bo‘lib qolmasin. */
export function AppError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface-solid p-6 text-center shadow-pop">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-warn/10 text-warn"><AlertTriangle className="h-6 w-6" /></div>
        <h1 className="mt-4 text-[17px] font-semibold text-t1">Kutilmagan xatolik</h1>
        <p className="mt-1.5 text-[13px] text-t2">Sahifani qayta yuklab ko‘ring. Muammo takrorlansa, bizga xabar bering.</p>
        <p className="mt-2 break-words rounded-xl bg-surface-2 p-2 font-mono text-[11px] text-t3">{error.message}</p>
        <div className="mt-5"><Button variant="primary" size="md" icon={<RefreshCw className="h-4 w-4" />} onClick={reset}>Qayta urinish</Button></div>
      </div>
    </div>
  );
}
