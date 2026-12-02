'use client';
/**
 * DEMO TO'PLAM ALMASHTIRGICHI (yon panelda, ixcham)
 *
 * Ilgari "DEMO REJIM · zavod/savdo · Bepul boshlash" banneri har bir ichki
 * sahifa tepasida turardi va sahifa sarlavhasi bilan takrorlanardi.
 * Endi bu boshqaruv yon panelning pastida — bitta ixcham qator.
 */
import Link from 'next/link';
import { Factory, Store, FlaskConical, ArrowUpRight } from 'lucide-react';
import { useApp } from '@/lib/store';
import { BRANDS } from '@/lib/demo/transform';
import { cx } from '@/components/ui';

export function DemoSwitcher() {
  const brand = useApp((s) => s.brand);
  const setBrand = useApp((s) => s.setBrand);
  const status = useApp((s) => s.status);
  const b = BRANDS[brand];
  if (status !== 'ready' && status !== 'loading') return null;
  return (
    <div className="mt-2 rounded-xl border border-line bg-surface-solid p-2">
      <div className="mb-1.5 flex items-center gap-1.5 px-0.5">
        <FlaskConical className="h-3 w-3 text-t3" />
        <span className="text-[10px] font-semibold uppercase tracking-wide text-t3">Demo to‘plam</span>
        <Link href="/signup" className="ml-auto inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-accent hover:underline">Boshlash<ArrowUpRight className="h-2.5 w-2.5" /></Link>
      </div>
      <div className="flex gap-1" role="group" aria-label="Demo to‘plamni almashtirish">
        {(['factory', 'trade'] as const).map((k) => {
          const I = k === 'factory' ? Factory : Store;
          const active = brand === k;
          return (
            <button key={k} onClick={() => setBrand(k)} aria-pressed={active}
              className={cx('inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[10.5px] font-medium transition',
                active ? 'bg-accent text-white' : 'text-t2 hover:bg-surface-2 hover:text-t1')}>
              <I className="h-3 w-3" />{k === 'factory' ? 'Zavod' : 'Savdo'}
            </button>
          );
        })}
      </div>
      <p className="mt-1 truncate px-0.5 text-[9.5px] text-t3" title={b.legal}>{b.legal}</p>
    </div>
  );
}
