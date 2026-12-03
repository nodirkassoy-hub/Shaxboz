'use client';
/**
 * ─────────────────────────────────────────────────────────────
 * AI CFO — DINAMIK MOLIYAVIY PANELLAR
 *
 * Savol turiga (`intent`) qarab **boshqa** ko‘rsatkichlar to‘plami
 * ko‘rsatiladi. Barcha raqamlar serverdan keladi (`context.facts` /
 * `charts` / `tables`) — komponent hech narsani o‘zi hisoblamaydi,
 * shuning uchun raqam bilan provodka hech qachon ajralib ketmaydi.
 *
 * Savol turi → panel:
 *   profit / revenue  → foyda: tushum, xarajat, sof foyda, o‘sish, oylik grafik
 *   expenses / biggest / category / growth → xarajat: top-5, solishtirish, anomaliya
 *   cashflow / cash   → pul: kirim/chiqim prognozi, eng past nuqta, xavf
 *   product / margin  → mahsulot: foyda, marja, reyting
 *   receivable        → debitorlik: jami, muddati o‘tgan, kim qarzdor
 *   stock / supplier  → ombor/ta’minot
 *   tax               → soliqlar
 *   overview          → umumiy xulosa
 * ─────────────────────────────────────────────────────────────
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { TrendingUp, TrendingDown, Wallet, Users, Package, Receipt, AlertTriangle, Sparkles, ArrowUpRight } from 'lucide-react';
import { cx } from '@/components/ui';
import { moneyC } from '@/lib/core/money';
import { fmtDate } from '@/lib/core/dates';
import type { Currency } from '@/lib/types';
import type { Chart, Fact, FinanceContext } from '@/lib/ai/finance-context';

export interface PanelData {
  company: string;
  period: { from: string; to: string; label: string };
  facts: Fact[];
  charts: Chart[];
  tables: FinanceContext['tables'];
  alerts: FinanceContext['alerts'];
  /** Server tanlagan to‘plam (savolga mos) — mavjud bo‘lsa shu ishlatiladi. */
  pick?: { cards: Fact[]; charts: Chart[]; table: FinanceContext['tables'][number] | null };
}

type Intent = string;

/** Intent → qaysi kartalar ko‘rinadi. */
function cardsFor(intent: Intent): string[] {
  switch (intent) {
    case 'profit': return ['revenue', 'expenses', 'net', 'net_change'];
    case 'revenue': return ['revenue', 'revenue_change', 'net', 'ar'];
    case 'expenses':
    case 'biggest':
    case 'category':
    case 'growth': return ['expenses', 'expense_change', 'net', 'revenue'];
    case 'cashflow': return ['cash', 'ar', 'ap', 'net'];
    case 'cash': return ['cash', 'ar', 'ap', 'net_change'];
    case 'product':
    case 'low_margin': return ['revenue', 'net', 'net_change', 'expenses'];
    case 'receivable': return ['ar', 'revenue', 'net', 'cash'];
    case 'stock': return ['inventory', 'expenses', 'cash', 'ap'];
    case 'supplier': return ['expenses', 'ap', 'cash', 'net'];
    case 'tax': return ['tax', 'net', 'cash', 'revenue'];
    case 'production': return ['expenses', 'net', 'revenue', 'inventory'];
    default: return ['revenue', 'expenses', 'net', 'cash'];
  }
}

/** Intent → qaysi grafik. */
function chartsFor(intent: Intent): string[] {
  switch (intent) {
    case 'expenses':
    case 'biggest':
    case 'category':
    case 'growth': return ['expense_cat', 'rev_exp'];
    case 'cashflow':
    case 'cash': return ['cash_forecast', 'rev_exp'];
    case 'product':
    case 'low_margin': return ['product_profit', 'net'];
    case 'receivable': return ['rev_exp', 'net'];
    default: return ['rev_exp', 'net'];
  }
}

const ICONS: Record<string, typeof Wallet> = { revenue: TrendingUp, expenses: TrendingDown, net: Sparkles, cash: Wallet, ar: Users, ap: Receipt, inventory: Package, tax: Receipt, net_change: TrendingUp, revenue_change: TrendingUp, expense_change: TrendingDown };

/** Raqamni "sanash" animatsiyasi (ovoz bilan bir vaqtda chiroyli chiqadi). */
function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    const from = prev.current; prev.current = target;
    if (from === target) { setV(target); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setV(from + (target - from) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function MetricCard({ fact, cur, compact }: { fact: Fact; cur: Currency; compact?: boolean }) {
  const Icon = ICONS[fact.key] ?? Wallet;
  const isPct = fact.unit === 'pct';
  const pos = isPct ? fact.value >= 0 : fact.value >= 0;
  const goodDown = fact.key.startsWith('expense');
  const good = goodDown ? !pos : pos;
  const shown = useCountUp(fact.value);
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[.07] bg-[#111]/80 p-3.5 backdrop-blur-xl transition hover:border-orange-500/30">
      <div aria-hidden className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full opacity-0 blur-2xl transition group-hover:opacity-100"
        style={{ background: good ? 'rgba(47,224,160,.35)' : 'rgba(255,121,0,.35)' }} />
      <div className="flex items-center justify-between">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-white/40">{fact.label}</span>
        <Icon className={cx('h-3.5 w-3.5', good ? 'text-emerald-400' : 'text-orange-400')} />
      </div>
      <p className={cx('num mt-1.5 font-semibold leading-none text-white', compact ? 'text-[19px]' : 'text-[23px]')}>
        {isPct
          ? <>{shown >= 0 ? '+' : ''}{shown.toFixed(1)}<span className="text-[13px] text-white/50">%</span></>
          : moneyC(shown, cur)}
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[.06]">
        <div className={cx('h-full rounded-full transition-all duration-1000', good ? 'bg-emerald-400/70' : 'bg-orange-500/70')}
          style={{ width: `${Math.min(100, Math.max(8, Math.abs(fact.value) > 0 ? 42 + Math.abs((fact.value % 1000) / 10) : 8))}%` }} />
      </div>
    </div>
  );
}

/** Oddiy SVG grafik — tashqi kutubxonasiz, telefonda ham silliq. */
function MiniChart({ chart, cur }: { chart: Chart; cur: Currency }) {
  const [hover, setHover] = useState<number | null>(null);
  // Himoya: serverdan `points` kelmasa (yoki bo‘sh bo‘lsa) panel yiqilmasin.
  // Bo‘sh grafik — javob shakli buzilgani belgisi, lekin sahifa ishlashda davom etadi.
  const pts = Array.isArray(chart?.points) ? chart.points : [];
  if (!pts.length) return null;
  const max = Math.max(...pts.map((p) => Math.max(Math.abs(p.a), Math.abs(p.b ?? 0))), 1);
  const W = 300, H = 96;

  if (chart.kind === 'donut') {
    const total = pts.reduce((s, p) => s + Math.abs(p.a), 0) || 1;
    let acc = 0;
    const R = 34, C = 2 * Math.PI * R;
    const COLORS = ['#FF7900', '#FFAA32', '#FF5A2E', '#B8763B', '#8a6a52', '#5b4a3e'];
    return (
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 96 96" className="h-[86px] w-[86px] shrink-0 -rotate-90">
          {pts.slice(0, 6).map((p, i) => {
            const frac = Math.abs(p.a) / total;
            const dash = `${frac * C} ${C}`;
            const off = -acc * C; acc += frac;
            return <circle key={i} cx="48" cy="48" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="13" strokeDasharray={dash} strokeDashoffset={off} opacity={hover === null || hover === i ? 1 : 0.35}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ transition: 'opacity 160ms' }} />;
          })}
        </svg>
        <div className="min-w-0 flex-1 space-y-1">
          {pts.slice(0, 5).map((p, i) => (
            <div key={i} className={cx('flex items-center gap-1.5 text-[11px] transition', hover === i ? 'text-white' : 'text-white/60')}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="min-w-0 flex-1 truncate">{p.label}</span>
              <span className="num shrink-0 text-white/80">{moneyC(p.a, cur)}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (chart.kind === 'bar') {
    const bw = W / pts.length;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[104px] w-full" role="img" aria-label={chart.title}>
        {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1="0" x2={W} y1={H - g * (H - 18)} y2={H - g * (H - 18)} stroke="rgba(255,255,255,.05)" strokeWidth="1" />)}
        {pts.map((p, i) => {
          const h = (Math.max(0, p.a) / max) * (H - 20);
          const h2 = p.b !== undefined ? (Math.max(0, p.b) / max) * (H - 20) : 0;
          const x = i * bw;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={x + bw * 0.12} y={H - 14 - h} width={bw * (p.b !== undefined ? 0.34 : 0.7)} height={Math.max(2, h)} rx="2.5"
                fill="url(#bux-bar-a)" opacity={hover === null || hover === i ? 1 : 0.45} style={{ transition: 'opacity 140ms' }} />
              {p.b !== undefined && (
                <rect x={x + bw * 0.52} y={H - 14 - h2} width={bw * 0.34} height={Math.max(2, h2)} rx="2.5" fill="rgba(255,255,255,.22)" opacity={hover === null || hover === i ? 1 : 0.35} />
              )}
              <text x={x + bw / 2} y={H - 2} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,.35)">{p.label}</text>
            </g>
          );
        })}
        <defs>
          <linearGradient id="bux-bar-a" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFAA32" /><stop offset="100%" stopColor="#FF7900" stopOpacity=".55" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  // line / area
  const step = W / Math.max(1, pts.length - 1);
  const y = (v: number) => H - 14 - (Math.max(0, v) / max) * (H - 22);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)} ${y(p.a).toFixed(1)}`).join(' ');
  const area = `${d} L${W} ${H - 10} L0 ${H - 10} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[104px] w-full" role="img" aria-label={chart.title}>
      <defs>
        <linearGradient id="bux-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF7900" stopOpacity=".38" /><stop offset="100%" stopColor="#FF7900" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#bux-area)" />
      <path d={d} fill="none" stroke="#FF8A1F" strokeWidth="2" strokeLinecap="round" className="bux-line" style={{ strokeDasharray: 900, strokeDashoffset: 0 }} />
      {pts.map((p, i) => (
        <circle key={i} cx={i * step} cy={y(p.a)} r={hover === i ? 3.4 : 2} fill="#FFAA32" opacity={hover === null || hover === i ? 1 : 0.4}
          onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
      ))}
      <text x="2" y="10" fontSize="8" fill="rgba(255,255,255,.35)">{moneyC(max, cur)}</text>
    </svg>
  );
}

function ChartCard({ chart, cur }: { chart: Chart; cur: Currency }) {
  return (
    <div className="rounded-2xl border border-white/[.07] bg-[#0f0f0f]/80 p-3.5 backdrop-blur-xl transition hover:border-white/[.12]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-semibold text-white/80">{chart.title}</p>
        {chart.bLabel && (
          <div className="flex items-center gap-2 text-[9.5px] text-white/40">
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-orange-500" />{chart.aLabel}</span>
            <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-white/25" />{chart.bLabel}</span>
          </div>
        )}
      </div>
      <MiniChart chart={chart} cur={cur} />
    </div>
  );
}

export interface AnalyticsPanelsProps {
  data: PanelData | null;
  intent: Intent;
  cur: Currency;
  loading?: boolean;
}

/** Asosiy panel to‘plami. Savol turi o‘zgarsa — mazmun ham o‘zgaradi. */
export function AnalyticsPanels({ data, intent, cur, loading }: AnalyticsPanelsProps) {
  const facts = useMemo(() => {
    if (!data) return [];
    if (data.pick?.cards?.length) return data.pick.cards;
    const want = cardsFor(intent);
    const out = want.map((k) => data.facts.find((f) => f.key === k)).filter(Boolean) as Fact[];
    return out.length ? out : data.facts.slice(0, 4);
  }, [data, intent]);

  const charts = useMemo(() => {
    if (!data) return [];
    if (data.pick?.charts?.length) return data.pick.charts;
    const want = chartsFor(intent);
    const out = want.map((id) => data.charts.find((c) => c.id === id)).filter(Boolean) as Chart[];
    return out.length ? out : data.charts.slice(0, 2);
  }, [data, intent]);

  const table = useMemo(() => {
    if (!data) return null;
    if (data.pick) return data.pick.table;
    if (['expenses', 'biggest', 'category', 'growth', 'overview'].includes(intent)) return data.tables.find((t) => t.id === 'top_expense') ?? null;
    if (['product', 'low_margin'].includes(intent)) return data.tables.find((t) => t.id === 'top_products') ?? null;
    return null;
  }, [data, intent]);

  if (loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[104px] animate-pulse rounded-2xl border border-white/[.06] bg-white/[.03]" style={{ animationDelay: `${i * 90}ms` }} />
        ))}
      </div>
    );
  }
  if (!data) return null;

  return (
    <div className="space-y-3">
      {/* Davr va kompaniya */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-white/40">
          <span className="font-semibold text-white/70">{data.company}</span> · {data.period.label}
        </p>
        <span className="rounded-full border border-orange-500/25 bg-orange-500/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-orange-300">
          {panelTitle(intent)}
        </span>
      </div>

      {/* Ko‘rsatkichlar — savolga qarab boshqacha */}
      <div key={intent} className="grid gap-2.5 sm:grid-cols-2">
        {facts.map((f) => <MetricCard key={f.key} fact={f} cur={cur} compact />)}
      </div>

      {/* Grafiklar */}
      <div key={`c-${intent}`} className="grid gap-2.5">
        {charts.slice(0, 2).map((c) => <ChartCard key={c.id} chart={c} cur={cur} />)}
      </div>

      {/* Jadval (xarajat / mahsulot savollarida) */}
      {table && table.rows.length > 0 && (
        <div className="rounded-2xl border border-white/[.07] bg-[#0f0f0f]/80 p-3 backdrop-blur-xl">
          <p className="mb-2 text-[11.5px] font-semibold text-white/80">{table.title}</p>
          <div className="space-y-1">
            {table.rows.slice(0, 5).map((r, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-[11px] transition hover:bg-white/[.04]">
                <span className="num grid h-4 w-4 shrink-0 place-items-center rounded bg-white/[.07] text-[9px] text-white/50">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-white/70">{String(r[0])}</span>
                <span className="num shrink-0 text-white/90">{String(r[r.length - 1])}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ogohlantirishlar — faqat haqiqiy signallar */}
      {data.alerts.length > 0 && (
        <div className="space-y-1.5">
          {data.alerts.slice(0, 3).map((a, i) => (
            <div key={i} className={cx('flex items-start gap-2 rounded-xl border px-2.5 py-2 text-[11px] leading-snug',
              a.level === 'danger' ? 'border-red-500/25 bg-red-500/[.07] text-red-200'
                : a.level === 'warn' ? 'border-orange-500/25 bg-orange-500/[.07] text-orange-200'
                  : 'border-emerald-500/25 bg-emerald-500/[.07] text-emerald-200')}>
              {a.level === 'info' ? <TrendingUp className="mt-px h-3.5 w-3.5 shrink-0" /> : <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />}
              <span>{a.text}</span>
            </div>
          ))}
        </div>
      )}

      <p className="flex items-center gap-1 px-1 text-[10px] text-white/25">
        <ArrowUpRight className="h-3 w-3" /> Raqamlar tizimdagi provodkalardan hisoblangan · {fmtDate(data.period.to)}
      </p>
    </div>
  );
}

function panelTitle(intent: Intent): string {
  switch (intent) {
    case 'profit': return 'Foyda tahlili';
    case 'revenue': return 'Savdo dinamikasi';
    case 'expenses': case 'biggest': case 'category': case 'growth': return 'Xarajat tahlili';
    case 'cashflow': case 'cash': return 'Pul oqimi';
    case 'product': case 'low_margin': return 'Mahsulot foydasi';
    case 'receivable': return 'Debitorlik';
    case 'stock': return 'Ombor holati';
    case 'supplier': return 'Ta’minotchilar';
    case 'tax': return 'Soliqlar';
    case 'production': return 'Ishlab chiqarish';
    default: return 'Umumiy holat';
  }
}
