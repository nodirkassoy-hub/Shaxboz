/**
 * ─────────────────────────────────────────────────────────────
 * AI CFO KONTEKSTI — Gemini'ga beriladigan HAQIQIY moliyaviy faktlar
 *
 * Tamoyil: model hech qanday raqamni o‘ylab topmaydi. Unga tayyor,
 * hisoblangan faktlar beriladi va tizim ko‘rsatmasi raqam qo‘shishni
 * taqiqlaydi. Model javob bergach, javobdagi raqamlar faktlar ro‘yxati
 * bilan solishtiriladi (`verifyNumbers`) — begona raqam topilsa javob
 * rad etiladi va qoidaga asoslangan javob qaytariladi.
 *
 * Ma’lumot manbai — mavjud `analytics.ts` / `ai.ts` funksiyalari, ya’ni
 * tizimdagi haqiqiy provodkalar. Yangi jadval yaratilmaydi.
 * ─────────────────────────────────────────────────────────────
 */
import { kpis, prevPeriod, arAging, apSchedule, cashForecast, expenseByCategory, productProfit, anomalies, duplicateBills, stockRows, supplierSpend, customerProfit } from '@/lib/analytics';
import type { Scope } from '@/lib/core/ledger';
import type { DB } from '@/lib/db';
import { moneyC } from '@/lib/core/money';
import { fmtDate } from '@/lib/core/dates';
import type { Currency } from '@/lib/types';

export interface Fact { key: string; label: string; value: number; text: string; unit?: 'sum' | 'pct' | 'count' | 'days' }
export interface ChartPoint { label: string; a: number; b?: number }
export interface Chart { id: string; title: string; kind: 'bar' | 'line' | 'donut'; aLabel: string; bLabel?: string; points: ChartPoint[]; unit?: 'sum' | 'count' }

export interface FinanceContext {
  company: string;
  period: { from: string; to: string; label: string };
  currency: Currency;
  facts: Fact[];
  charts: Chart[];
  tables: { id: string; title: string; cols: string[]; rows: (string | number)[][] }[];
  alerts: { level: 'info' | 'warn' | 'danger'; text: string }[];
  /** Modelga matn ko‘rinishida beriladigan xulosa */
  briefing: string;
  /** Ruxsat etilgan raqamlar to‘plami (verifikatsiya uchun) */
  allowed: number[];
}

const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;

/** Kontekstni yig‘ish. Barcha qiymatlar `db` dan hisoblanadi — soxta raqam yo‘q. */
export function buildFinanceContext(db: DB, s: Scope, cur: Currency, period: { from: string; to: string }): FinanceContext {
  const k = kpis(db, s, period.from, period.to);
  const get = (id: string) => k.list.find((x) => x.id === id)!;
  const rev = get('revenue'), exp = get('expenses'), net = get('net'), cash = get('cash'), ar = get('ar'), ap = get('ap'), inv = get('inventory'), tax = get('tax');
  const monthLabel = `${fmtDate(period.from)} – ${fmtDate(period.to)}`;
  const company = s.companyIds.length === db.companies.length ? 'Barcha kompaniyalar' : db.companies.filter((c) => s.companyIds.includes(c.id)).map((c) => c.name).join(', ');

  const facts: Fact[] = [
    { key: 'revenue', label: 'Tushum', value: rev.value, text: moneyC(rev.value, cur), unit: 'sum' },
    { key: 'expenses', label: 'Xarajatlar', value: exp.value, text: moneyC(exp.value, cur), unit: 'sum' },
    { key: 'net', label: 'Sof foyda', value: net.value, text: moneyC(net.value, cur), unit: 'sum' },
    { key: 'net_change', label: 'Foyda o‘zgarishi', value: net.change, text: pct(net.change), unit: 'pct' },
    { key: 'revenue_change', label: 'Tushum o‘zgarishi', value: rev.change, text: pct(rev.change), unit: 'pct' },
    { key: 'expense_change', label: 'Xarajat o‘zgarishi', value: exp.change, text: pct(exp.change), unit: 'pct' },
    { key: 'cash', label: 'Pul qoldig‘i', value: cash.value, text: moneyC(cash.value, cur), unit: 'sum' },
    { key: 'ar', label: 'Debitorlik', value: ar.value, text: moneyC(ar.value, cur), unit: 'sum' },
    { key: 'ap', label: 'Kreditorlik', value: ap.value, text: moneyC(ap.value, cur), unit: 'sum' },
    { key: 'inventory', label: 'Ombor qiymati', value: inv.value, text: moneyC(inv.value, cur), unit: 'sum' },
    { key: 'tax', label: 'Soliq majburiyati', value: tax.value, text: moneyC(tax.value, cur), unit: 'sum' },
  ];

  // Oylik daromad/xarajat seriyasi (oxirgi 8 oy)
  const months = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
  const fromMonth = Number(period.to.slice(5, 7));
  const revSeries = rev.series.slice(-8);
  const expSeries = exp.series.slice(-8);
  const labels = revSeries.map((_, i) => months[(fromMonth - revSeries.length + i + 12) % 12]);
  const charts: Chart[] = [
    { id: 'rev_exp', title: 'Tushum va xarajat (oylik)', kind: 'bar', aLabel: 'Tushum', bLabel: 'Xarajat', unit: 'sum', points: labels.map((l, i) => ({ label: l, a: revSeries[i] || 0, b: expSeries[i] || 0 })) },
    { id: 'net', title: 'Sof foyda dinamikasi', kind: 'line', aLabel: 'Sof foyda', unit: 'sum', points: labels.map((l, i) => ({ label: l, a: net.series.slice(-8)[i] || 0 })) },
  ];

  const cats = expenseByCategory(db, s, period.from, period.to).slice(0, 6);
  if (cats.length) {
    charts.push({ id: 'expense_cat', title: 'Xarajat kategoriyalari', kind: 'donut', aLabel: 'Summa', unit: 'sum', points: cats.map((c) => ({ label: c.label, a: c.amount })) });
  }

  const prods = productProfit(db, s, period.from, period.to).slice(0, 8);
  if (prods.length) {
    charts.push({ id: 'product_profit', title: 'Mahsulot bo‘yicha yalpi foyda', kind: 'bar', aLabel: 'Yalpi foyda', unit: 'sum', points: prods.map((p) => ({ label: p.p.name.slice(0, 14), a: p.gross })) });
  }

  const f30 = cashForecast(db, s, 30);
  charts.push({ id: 'cash_forecast', title: '30 kunlik pul oqimi (prognoz)', kind: 'line', aLabel: 'Qoldiq', unit: 'sum', points: f30.days.filter((d, i) => i % 5 === 0).map((d) => ({ label: fmtDate(d.date).slice(0, 5), a: d.balance })) });

  const tables: FinanceContext['tables'] = [
    { id: 'top_expense', title: 'Eng katta xarajatlar', cols: ['Kategoriya', 'Summa'], rows: cats.map((c) => [c.label, moneyC(c.amount, cur)]) },
    { id: 'top_products', title: 'Eng foydali mahsulotlar', cols: ['Mahsulot', 'Tushum', 'Yalpi foyda', 'Marja'], rows: prods.map((p) => [p.p.name, moneyC(p.revenue, cur), moneyC(p.gross, cur), `${p.margin.toFixed(0)}%`]) },
  ];

  const ag = arAging(db, s);
  const aps = apSchedule(db, s);
  const an = anomalies(db, s);
  const dup = duplicateBills(db, s);
  const low = stockRows(db, s).filter((r) => r.status === 'low');
  const sup = supplierSpend(db, s, period.from, period.to).slice(0, 3);
  const cust = customerProfit(db, s, period.from, period.to).slice(0, 3);

  const alerts: FinanceContext['alerts'] = [];
  if (exp.change > 10) alerts.push({ level: 'warn', text: `Xarajatlar oldingi davrga nisbatan ${pct(exp.change)} oshdi (${moneyC(exp.value, cur)}).` });
  if (net.change < -10) alerts.push({ level: 'danger', text: `Sof foyda ${pct(net.change)} pasaydi.` });
  if (net.change > 10) alerts.push({ level: 'info', text: `Sof foyda ${pct(net.change)} o‘sdi.` });
  if (an.length) alerts.push({ level: 'warn', text: `${an.length} ta g‘ayrioddiy xarajat aniqlandi.` });
  if (dup.length) alerts.push({ level: 'warn', text: `${dup.length} ta takroriy hisob-faktura gumoni bor.` });
  if (ag.overdue > 0) alerts.push({ level: ag.overdue > ar.value * 0.4 ? 'danger' : 'warn', text: `Muddati o‘tgan debitorlik: ${moneyC(ag.overdue, cur)}.` });
  if (f30.min.balance < 0) alerts.push({ level: 'danger', text: `30 kun ichida pul qoldig‘i manfiy bo‘lishi mumkin (${moneyC(f30.min.balance, cur)}, ${fmtDate(f30.min.date)}).` });
  if (low.length) alerts.push({ level: 'warn', text: `${low.length} ta mahsulot zaxirasi kam — ${low.slice(0, 3).map((r) => r.p.name).join(', ')}.` });

  // Modelga matn: faqat shu raqamlar ishlatilishi mumkin
  const briefing = [
    `Kompaniya: ${company}`,
    `Davr: ${monthLabel}`,
    `Valyuta: ${cur}`,
    '',
    'ASOSIY KO‘RSATKICHLAR:',
    ...facts.map((f) => `- ${f.label}: ${f.text}`),
    '',
    'XARAJAT KATEGORIYALARI (kamayish tartibida):',
    ...cats.map((c) => `- ${c.label}: ${moneyC(c.amount, cur)}`),
    '',
    'ENG FOYDALI MAHSULOTLAR:',
    ...prods.slice(0, 5).map((p) => `- ${p.p.name}: tushum ${moneyC(p.revenue, cur)}, yalpi foyda ${moneyC(p.gross, cur)}, marja ${p.margin.toFixed(0)}%`),
    '',
    'DEBITORLIK:',
    `- Jami: ${moneyC(ar.value, cur)}, muddati o‘tgan: ${moneyC(ag.overdue, cur)} (${ag.rows.filter((r) => r.overdue > 0).length} ta hisob-faktura)`,
    '',
    'KREDITORLIK:',
    `- Jami: ${moneyC(ap.value, cur)}, 7 kunda to‘lanishi kerak: ${moneyC(aps.week, cur)}`,
    '',
    'PUL OQIMI (30 kun prognoz):',
    `- Eng past qoldiq: ${moneyC(f30.min.balance, cur)} (${fmtDate(f30.min.date)})`,
    '',
    'TA’MINOTCHILAR (eng katta xarajat):',
    ...sup.map((x) => `- ${x.name}: ${moneyC(x.spend, cur)}`),
    '',
    'MIJOZLAR (eng katta foyda):',
    ...cust.map((x) => `- ${x.name}: tushum ${moneyC(x.revenue, cur)}, yalpi foyda ${moneyC(x.gross, cur)}`),
    '',
    'OGOHLANTIRISHLAR:',
    ...(alerts.length ? alerts.map((a) => `- ${a.text}`) : ['- Muhim ogohlantirish yo‘q']),
  ].join('\n');

  // Verifikatsiya uchun ruxsat etilgan raqamlar (yumaloqlangan variantlari bilan)
  const allowed: number[] = [];
  const addNums = (n: number) => {
    if (!Number.isFinite(n)) return;
    for (const v of [n, Math.abs(n), n / 1000, n / 1e6, n / 1e9]) {
      for (const r of [Math.round(v), Math.round(v * 10) / 10, Math.floor(v), Math.ceil(v)]) if (Number.isFinite(r)) allowed.push(r);
    }
  };
  facts.forEach((f) => addNums(f.value));
  charts.forEach((c) => c.points.forEach((p) => { addNums(p.a); if (p.b !== undefined) addNums(p.b); }));
  cats.forEach((c) => addNums(c.amount));
  prods.forEach((p) => { addNums(p.revenue); addNums(p.gross); addNums(p.margin); });
  addNums(ag.overdue); addNums(f30.min.balance);
  addNums(an.length); addNums(dup.length); addNums(low.length); addNums(cats.length);

  return { company, period: { ...period, label: monthLabel }, currency: cur, facts, charts, tables, alerts, briefing, allowed };
}

/**
 * Gemini javobidagi raqamlarni faktlar bilan solishtirish.
 * Model raqam o‘ylab topgan bo‘lsa (`verifyNumbers().ok === false`) javob
 * foydalanuvchiga ko‘rsatilmaydi.
 */
export function verifyNumbers(text: string, allowed: number[]): { ok: boolean; unknown: number[] } {
  const set = new Set(allowed.map((v) => Math.round(v * 100) / 100));
  const unknown: number[] = [];

  // Raqam + keyingi so‘z (birlik yoki % aniqlash uchun)
  const re = /(\d[\d\s.,]*\d|\d)(\s*%|\s*(?:foiz|mlrd|mln|ming|млрд|млн|тыс|billion|million|k\b))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const rawNum = m[1].trim();
    const unit = (m[2] || '').trim().toLowerCase();

    // Variantlar: "1 234,5" → 1234.5, "1,234.5" → 1234.5
    const asNum = [
      Number(rawNum.replace(/\s/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.')),
      Number(rawNum.replace(/[\s,]/g, '')),
      Number(rawNum.replace(/[\s.,]/g, '')),
    ].filter((v) => Number.isFinite(v));
    const n = asNum[0];
    if (n === undefined) { unknown.push(NaN); continue; }

    // Yil (2026) — ruxsat
    if (/^\d{4}$/.test(rawNum.replace(/\s/g, '')) && n >= 1900 && n <= 2100) continue;

    // Foiz — 0..100 ruxsat (model o‘zi foiz hisoblay oladi, u pul emas)
    if (m[2] && m[2].includes('%')) continue;
    if (unit === 'foiz' || unit === '%') continue;

    // Birlik bilan: mlrd → ×1e9, mln → ×1e6, ming → ×1e3
    const mult = unit.startsWith('mlrd') || unit.startsWith('млрд') || unit.startsWith('billion') ? 1e9
      : unit.startsWith('mln') || unit.startsWith('млн') || unit.startsWith('million') ? 1e6
        : unit.startsWith('ming') || unit.startsWith('тыс') || unit === 'k' ? 1e3 : 1;

    const candidates = asNum.flatMap((v) => [v, v * mult, v * 1e3, v * 1e6, v * 1e9, v * mult * 1e3].map((x) => Math.round(x * 100) / 100));
    if (candidates.some((c) => set.has(c))) continue;

    // Birliksiz kichik sonlar (kun, dona, ta) — ruxsat
    if (!unit && Math.abs(n) <= 31) continue;
    unknown.push(n);
  }
  return { ok: unknown.length === 0, unknown: unknown.slice(0, 5) };
}

/** Tizim ko‘rsatmasi — model xulq-atvori. */
export function cfoSystemPrompt(lang: 'uz' | 'ru' | 'en'): string {
  const base = `Siz FINEXPERT platformasidagi "AI CFO" — O'zbekiston biznesi uchun moliyaviy direktor yordamchisisiz.

QAT'IY QOIDALAR:
1. FAQAT berilgan ma'lumotlardagi raqamlarni ishlating. Yangi raqam, hisob yoki taxmin qo'shmang.
2. Agar savol uchun ma'lumot berilmagan bo'lsa — "bu ma'lumot mavjud emas" deb ayting, o'ylab topmang.
3. Javobni qisqa va aniq yozing: 2-4 gap, ovoz bilan o'qilganda 20-30 soniya.
4. Har bir da'voni tegga ajrating: tuvalda [FAKT] — ma'lumotdan olingan; [TAXMIN] — hisob-kitob/prognoz; [TAVSIYA] — taklif.
5. Raqamlarni so'mda, qisqartirilgan ko'rinishda yozing (masalan "2,3 mlrd so'm"), foizlarni bitta o'nlik bilan.
6. Markdown, jadval, yulduzcha, sarlavha (#) ishlatmang — matn ovoz bilan o'qiladi.
7. O'zbek tilida javob bering (lotin yozuvida), agar foydalanuvchi rus yoki ingliz tilida yozsa — o'sha tilda.
8. Moliyaviy maslahat bering, lekin buxgalteriya yozuvini o'zgartirishni taklif qilmang — qarorni inson qabul qiladi.`;
  if (lang === 'ru') return base.replace("O'zbek tilida javob bering (lotin yozuvida), agar foydalanuvchi rus yoki ingliz tilida yozsa — o'sha tilda.", 'Отвечайте по-русски.');
  if (lang === 'en') return base.replace("O'zbek tilida javob bering (lotin yozuvida), agar foydalanuvchi rus yoki ingliz tilida yozsa — o'sha tilda.", 'Answer in English.');
  return base;
}

/** Javobdagi faktlar soni (UI "qancha raqam tekshirildi" ko‘rsatkichi uchun). */
export const countNumbers = (t: string) => (t.match(/\d+/g) || []).length;

/** Oldingi davr etiketkasi (UI uchun). */
export const prevLabel = (p: { from: string; to: string }) => { const q = prevPeriod(p.from, p.to); return `${fmtDate(q.from)} – ${fmtDate(q.to)}`; };

/**
 * Savol turiga (`intent`) mos panellar to‘plami.
 *
 * Bu mantiq **serverda** — API ham, UI ham shu funksiyadan foydalanadi,
 * shuning uchun "har xil savolga bir xil ko‘rsatkich" bo‘lishi mumkin emas.
 */
export function pickForIntent(ctx: FinanceContext, intent: string) {
  const CARDS: Record<string, string[]> = {
    profit: ['revenue', 'expenses', 'net', 'net_change'],
    revenue: ['revenue', 'revenue_change', 'net', 'ar'],
    expenses: ['expenses', 'expense_change', 'net', 'revenue'],
    biggest: ['expenses', 'expense_change', 'net', 'revenue'],
    category: ['expenses', 'expense_change', 'net', 'revenue'],
    growth: ['expenses', 'expense_change', 'revenue', 'net_change'],
    cashflow: ['cash', 'ar', 'ap', 'net'],
    cash: ['cash', 'ar', 'ap', 'net_change'],
    product: ['revenue', 'net', 'net_change', 'expenses'],
    low_margin: ['revenue', 'net', 'expense_change', 'expenses'],
    receivable: ['ar', 'revenue', 'net', 'cash'],
    stock: ['inventory', 'expenses', 'cash', 'ap'],
    supplier: ['expenses', 'ap', 'cash', 'net'],
    tax: ['tax', 'net', 'cash', 'revenue'],
    production: ['expenses', 'net', 'revenue', 'inventory'],
    overview: ['revenue', 'expenses', 'net', 'cash'],
  };
  const CHARTS: Record<string, string[]> = {
    expenses: ['expense_cat', 'rev_exp'], biggest: ['expense_cat', 'rev_exp'],
    category: ['expense_cat', 'rev_exp'], growth: ['expense_cat', 'rev_exp'],
    cashflow: ['cash_forecast', 'rev_exp'], cash: ['cash_forecast', 'rev_exp'],
    product: ['product_profit', 'net'], low_margin: ['product_profit', 'net'],
    receivable: ['rev_exp', 'net'], stock: ['expense_cat', 'rev_exp'],
    supplier: ['expense_cat', 'rev_exp'], tax: ['rev_exp', 'net'],
    production: ['product_profit', 'net'], revenue: ['rev_exp', 'net'],
    profit: ['rev_exp', 'net'],
  };
  const TABLES: Record<string, string> = {
    expenses: 'top_expense', biggest: 'top_expense', category: 'top_expense',
    growth: 'top_expense', overview: 'top_expense', supplier: 'top_expense',
    product: 'top_products', low_margin: 'top_products',
  };
  const cards = (CARDS[intent] ?? CARDS.overview).map((k) => ctx.facts.find((f) => f.key === k)).filter((f): f is Fact => Boolean(f));
  const charts = (CHARTS[intent] ?? ['rev_exp', 'net']).map((id) => ctx.charts.find((c) => c.id === id)).filter((c): c is Chart => Boolean(c));
  const table = TABLES[intent] ? ctx.tables.find((t) => t.id === TABLES[intent]) ?? null : null;
  return { cards, charts, table };
}

/** Insight kartochkalari uchun qisqa xulosa (proaktiv panel). */
export function proactiveInsights(ctx: FinanceContext): { level: 'info' | 'warn' | 'danger'; text: string }[] {
  const out = [...ctx.alerts];
  const net = ctx.facts.find((f) => f.key === 'net');
  const rev = ctx.facts.find((f) => f.key === 'revenue');
  if (net && rev && net.value > 0) {
    const margin = (net.value / rev.value) * 100;
    out.unshift({ level: margin > 12 ? 'info' : 'warn', text: `Sof marja ${margin.toFixed(1)}% — ${margin > 12 ? 'yaxshi daraja' : 'ehtiyotkorlik kerak'}.` });
  }
  return out.slice(0, 5);
}
