/**
 * ─────────────────────────────────────────────────────────────
 * XATO RADAR — buxgalteriya xatolarini avtomatik aniqlash
 *
 * Bu **deterministik** tekshiruvlar to‘plami (LLM emas): har bir topilma
 * haqiqiy ledger/subledger ma’lumotidan hisoblanadi, sonlar o‘ylab
 * topilmaydi. Har bir topilma uchun: nima, qayerda, nima uchun shubhali,
 * moliyaviy ta’sir, tavsiya, jiddiylik va ko‘rib chiqish holati.
 *
 * Muhim: radar **hech narsani avtomatik o‘zgartirmaydi**. Tuzatish faqat
 * foydalanuvchi tasdiqlagandan keyin (tasdiqlash oqimi orqali) bajariladi.
 * ─────────────────────────────────────────────────────────────
 */
import type { DB } from './db';
import { byId } from './db';
import type { Scope } from './core/ledger';
import { TODAY, addDays, addMonths, monthKey } from './core/dates';
import { ACC } from './core/coa';

export type RadarSeverity = 'critical' | 'high' | 'medium' | 'low';
export type RadarStatus = 'open' | 'reviewed' | 'resolved' | 'ignored';

export interface RadarFinding {
  id: string;
  kind:
    | 'duplicate_payment' | 'duplicate_invoice' | 'unbalanced_entry' | 'negative_stock'
    | 'missing_invoice' | 'unusual_expense' | 'wrong_account' | 'bank_unmatched'
    | 'overdue_receivable' | 'unusual_supplier' | 'cost_jump' | 'missing_document'
    | 'stale_draft';
  severity: RadarSeverity;
  title: string;
  /** Qayerda: hujjat raqami / sana / hisob */
  where: string;
  /** Nima uchun shubhali */
  why: string;
  /** Moliyaviy ta’sir (so‘m) */
  impact: number;
  /** Tavsiya etilgan tuzatish */
  fix: string;
  /** Tuzatish amali (tasdiqlangandan keyin bajariladi) */
  action?: { type: string; payload: Record<string, unknown>; label: string };
  /** Ochiladigan modul */
  nav?: { module: string; tab?: string; params?: Record<string, string> };
  refs: string[];
}

export interface RadarSummary {
  findings: RadarFinding[];
  counts: Record<RadarSeverity, number>;
  impact: number;
  checked: string[];
}

const sevOrder: Record<RadarSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const SEV_WEIGHT: Record<RadarSeverity, number> = { critical: 4, high: 3, medium: 2, low: 1 };

/** Jiddiylikni moliyaviy ta’sirga qarab aniqlash. */
function severityOf(impact: number, base: RadarSeverity = 'medium'): RadarSeverity {
  if (impact >= 50_000_000) return 'critical';
  if (impact >= 10_000_000) return 'high';
  if (impact >= 1_000_000) return 'medium';
  return impact > 0 ? 'low' : base;
}

const fmt = (n: number) => `${Math.round(Math.abs(n)).toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} so‘m`;

/**
 * Barcha tekshiruvlar. `checks` — qaysi tekshiruvlar bajarilgani (UI'da
 * "nima tekshirildi" ro‘yxati uchun; yashirin "sehr" yo‘q).
 */
export function runRadar(db: DB, s: Scope, opts: { from: string; to: string } = { from: addMonths(TODAY, -3), to: TODAY }): RadarSummary {
  const findings: RadarFinding[] = [];
  const inScope = <T extends { companyId: string }>(x: T) => s.companyIds.includes(x.companyId);
  let n = 0;
  const add = (f: Omit<RadarFinding, 'id'>) => findings.push({ ...f, id: `rd${++n}` });

  // ── 1. Takroriy to‘lovlar (bir kunda, bir tomonga, bir xil summa) ──
  const payGroups = new Map<string, typeof db.payments>();
  for (const p of db.payments) {
    if (!inScope(p) || p.date < opts.from || p.date > opts.to) continue;
    const key = `${p.date}|${p.partyId}|${p.direction}|${p.amount}`;
    const arr = payGroups.get(key) ?? [];
    arr.push(p);
    payGroups.set(key, arr);
  }
  for (const [key, list] of payGroups) {
    if (list.length < 2) continue;
    const [date, partyId, dir, amount] = key.split('|');
    const party = byId(db.parties, partyId);
    const extra = Number(amount) * (list.length - 1);
    add({
      kind: 'duplicate_payment',
      severity: severityOf(extra, 'high'),
      title: `${list.length} ta bir xil to‘lov — ${party?.name ?? 'kontragent'}`,
      where: `${date} · ${list.map((p) => p.no).join(', ')}`,
      why: `Bir kunda bir tomonga ${fmt(Number(amount))} summa ${list.length} marta o‘tkazilgan. Bu ikki marta kiritilgan to‘lov bo‘lishi mumkin.`,
      impact: extra,
      fix: 'To‘lovlarni ochib, bank ko‘chirmasi bilan solishtiring. Ortiqchasi storno bilan qaytariladi.',
      action: { type: 'pay.reverse', payload: { id: list[list.length - 1].id, reason: 'Takroriy to‘lov (Xato Radar)' }, label: 'Ortiqcha to‘lovni storno qilish' },
      nav: { module: 'finance', tab: 'cash' },
      refs: list.map((p) => p.id),
    });
  }

  // ── 2. Takroriy hisob-fakturalar (bir mijoz, bir summa, bir sana) ──
  const invGroups = new Map<string, typeof db.invoices>();
  for (const i of db.invoices) {
    if (!inScope(i) || i.kind !== 'sales' || i.date < opts.from || i.date > opts.to) continue;
    const key = `${i.date}|${i.customerId}|${i.total}`;
    const arr = invGroups.get(key) ?? [];
    arr.push(i);
    invGroups.set(key, arr);
  }
  for (const [key, list] of invGroups) {
    if (list.length < 2) continue;
    const [date, customerId, total] = key.split('|');
    add({
      kind: 'duplicate_invoice',
      severity: severityOf(Number(total) * (list.length - 1), 'high'),
      title: `${list.length} ta bir xil hisob-faktura — ${byId(db.parties, customerId)?.name ?? ''}`,
      where: `${date} · ${list.map((i) => i.no).join(', ')}`,
      why: `Bir kunda bir mijozga ${fmt(Number(total))} uchun ${list.length} hisob chiqarilgan.`,
      impact: Number(total) * (list.length - 1),
      fix: 'Takroriy hisobni kredit-nota bilan bekor qiling.',
      action: { type: 'inv.credit', payload: { invoiceId: list[list.length - 1].id, amount: Number(total), reason: 'Takroriy hisob-faktura (Xato Radar)' }, label: 'Kredit-nota bilan bekor qilish' },
      nav: { module: 'sales', tab: 'invoices' },
      refs: list.map((i) => i.id),
    });
  }

  // ── 3. Balanslanmagan provodkalar (Debet ≠ Kredit) ──
  for (const e of db.entries) {
    if (!inScope(e) || e.date < opts.from || e.date > opts.to) continue;
    const d = e.lines.reduce((a, l) => a + l.debit, 0);
    const c = e.lines.reduce((a, l) => a + l.credit, 0);
    if (d === c) continue;
    add({
      kind: 'unbalanced_entry',
      severity: 'critical',
      title: `Balanslanmagan provodka ${e.no}`,
      where: `${e.date} · ${e.memo}`,
      why: `Debet ${fmt(d)} ≠ Kredit ${fmt(c)}. Farq ${fmt(d - c)}. Buxgalteriya balansi buzilgan.`,
      impact: Math.abs(d - c),
      fix: 'Provodkani tekshirib, yetishmayotgan qatorni qo‘shing yoki storno qiling.',
      nav: { module: 'accounting', tab: 'journal', params: { q: e.no } },
      refs: [e.id],
    });
  }

  // ── 4. Manfiy ombor qoldig‘i ──
  for (const [productId, perWh] of Object.entries(db.stock)) {
    for (const [whId, cell] of Object.entries(perWh ?? {})) {
    const qty = cell?.qty ?? 0;
    if (qty >= 0) continue;
    const p = byId(db.products, productId);
    const w = byId(db.warehouses, whId);
    if (!p || !w || !s.companyIds.includes(w.companyId)) continue;
    add({
      kind: 'negative_stock',
      severity: severityOf(Math.abs(qty) * p.stdCost, 'high'),
      title: `Manfiy qoldiq: ${p.name}`,
      where: `${w.name} · ${qty} ${p.unit}`,
      why: `Omborda ${Math.abs(qty)} ${p.unit} yetishmayapti — kirim qilinmagan holda chiqim bo‘lgan.`,
      impact: Math.abs(qty) * p.stdCost,
      fix: 'Kirim hujjatini kiriting yoki inventarizatsiya tuzatishini tasdiqlang.',
      nav: { module: 'inventory', tab: 'balances', params: { q: p.sku } },
      refs: [p.id, w.id],
    });
    }
  }

  // ── 5. Yetkazilgan, lekin hisob chiqarilmagan buyurtmalar ──
  for (const so of db.salesOrders) {
    if (!inScope(so) || so.status !== 'delivered' || so.date > opts.to) continue;
    if (so.invoiceId) continue;
    const amount = so.lines.reduce((a, l) => a + l.qty * l.price, 0);
    add({
      kind: 'missing_invoice',
      severity: severityOf(amount, 'high'),
      title: `Hisob chiqarilmagan yetkazish — ${so.no}`,
      where: `${so.date} · ${byId(db.parties, so.customerId)?.name ?? ''}`,
      why: 'Tovar yetkazilgan, ammo hisob-faktura yo‘q — tushum tan olinmagan.',
      impact: amount,
      fix: 'Buyurtmadan hisob-faktura chiqaring.',
      action: { type: 'so.invoice', payload: { id: so.id }, label: 'Hisob-faktura chiqarish' },
      nav: { module: 'sales', tab: 'orders', params: { q: so.no } },
      refs: [so.id],
    });
  }

  // ── 6. Nostandart xarajatlar (o‘rtachadan 3σ dan yuqori) ──
  const expenses = db.bills.filter((b) => inScope(b) && b.date >= addMonths(opts.from, -6) && b.date <= opts.to);
  const byCat = new Map<string, number[]>();
  for (const b of expenses) {
    const cat = b.category === 'expense' ? (b.expenseAccount ?? 'xarajat') : 'tovar xaridi';
    const arr = byCat.get(cat) ?? [];
    arr.push(b.total);
    byCat.set(cat, arr);
  }
  for (const [cat, values] of byCat) {
    if (values.length < 4) continue;
    const mean = values.reduce((a, v) => a + v, 0) / values.length;
    const sd = Math.sqrt(values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length);
    if (sd === 0) continue;
    const outliers = expenses.filter((b) => (b.category === 'expense' ? (b.expenseAccount ?? 'xarajat') : 'tovar xaridi') === cat && b.total > mean + 3 * sd);
    for (const b of outliers) {
      add({
        kind: 'unusual_expense',
        severity: severityOf(b.total - mean, 'medium'),
        title: `Nostandart xarajat — ${b.no}`,
        where: `${b.date} · ${byId(db.parties, b.supplierId)?.name ?? ''}`,
        why: `Bu xarajat “${cat}” bo‘yicha o‘rtacha ${fmt(mean)} dan ${(b.total / mean).toFixed(1)}× yuqori.`,
        impact: b.total - mean,
        fix: 'Hujjatni (shartnoma/akt) tekshiring, xarajat hisobi to‘g‘riligini tasdiqlang.',
        nav: { module: 'purchasing', tab: 'orders' },
        refs: [b.id],
      });
    }
  }

  // ── 7. Moslashtirilmagan bank ko‘chirmalari ──
  for (const b of db.bankLines) {
    if (!inScope(b) || b.status === 'matched') continue;
    if (b.date < addDays(opts.to, -45)) continue;
    add({
      kind: 'bank_unmatched',
      severity: severityOf(b.amount, 'medium'),
      title: `Moslashtirilmagan bank qatori — ${b.date}`,
      where: `${b.date} · ${b.description ?? ''}`.trim(),
      why: 'Bank ko‘chirmasidagi bu summa hech qanday to‘lovga bog‘lanmagan.',
      impact: Math.abs(b.amount),
      fix: 'To‘lovni toping va moslashtiring (yoki yangi to‘lov sifatida kiriting).',
      nav: { module: 'finance', tab: 'cash' },
      refs: [b.id],
    });
  }

  // ── 8. Muddati o‘tgan debitorlik ──
  for (const inv of db.invoices) {
    if (!inScope(inv) || inv.kind !== 'sales') continue;
    const open = inv.total - inv.paid - inv.credited;
    if (open <= 0 || inv.dueDate >= addDays(TODAY, -30)) continue;
    const daysLate = Math.round((Date.parse(TODAY) - Date.parse(inv.dueDate)) / 86_400_000);
    add({
      kind: 'overdue_receivable',
      severity: daysLate > 90 ? 'high' : severityOf(open, 'medium'),
      title: `Muddati o‘tgan qarz — ${inv.no}`,
      where: `${byId(db.parties, inv.customerId)?.name ?? ''} · ${daysLate} kun`,
      why: `Hisob ${fmt(open)} miqdorida ${daysLate} kundan beri to‘lanmagan.`,
      impact: open,
      fix: 'Eslatma yuboring yoki qarzni undirish rejasini tuzing.',
      action: { type: 'inv.remind', payload: { ids: [inv.id] }, label: 'Eslatma yuborish' },
      nav: { module: 'sales', tab: 'debtors' },
      refs: [inv.id],
    });
  }

  // ── 9. Qoralama holatida qotib qolgan hujjatlar ──
  const staleDays = 14;
  for (const po of db.purchaseOrders) {
    if (!inScope(po) || po.status !== 'request') continue;
    if (po.date > addDays(TODAY, -staleDays)) continue;
    add({
      kind: 'stale_draft',
      severity: 'low',
      title: `Qoralamada qotgan xarid — ${po.no}`,
      where: `${po.date} · ${byId(db.parties, po.supplierId)?.name ?? 'ta’minotchi tanlanmagan'}`,
      why: `${staleDays} kundan ortiq vaqt davomida qoralama holatida.`,
      impact: 0,
      fix: 'Tasdiqlang yoki bekor qiling.',
      nav: { module: 'purchasing', tab: 'orders', params: { q: po.no } },
      refs: [po.id],
    });
  }

  // ── 10. Noto‘g‘ri hisob tanlovi: kassa hisobiga xarajat, debitorlikka daromad va h.k. ──
  for (const e of db.entries) {
    if (!inScope(e) || e.date < opts.from || e.date > opts.to) continue;
    for (const l of e.lines) {
      const acc = ACC[l.account];
      if (!acc) {
        add({
          kind: 'wrong_account',
          severity: 'high',
          title: `Hisoblar rejasida yo‘q hisob: ${l.account}`,
          where: `${e.date} · ${e.no} — ${e.memo}`,
          why: `“${l.account}” kodi hisoblar rejasida topilmadi — hisobotlarda bu summa yo‘qoladi.`,
          impact: Math.max(l.debit, l.credit),
          fix: 'Hisobni to‘g‘ri kodga almashtiring.',
          nav: { module: 'accounting', tab: 'journal', params: { q: e.no } },
          refs: [e.id],
        });
      }
    }
    // Xarajat hisobi kreditlangan (kamaygan) — odatda noto‘g‘ri
    const expenseCredits = e.lines.filter((l) => ACC[l.account]?.type === 'expense' && l.credit > 0 && e.source.type !== 'reversal' && e.source.type !== 'adjustment');
    const bigExpCredit = expenseCredits.find((l) => l.credit >= 5_000_000);
    if (bigExpCredit) {
      add({
        kind: 'wrong_account',
        severity: 'medium',
        title: `Xarajat hisobi kreditlangan — ${e.no}`,
        where: `${e.date} · ${ACC[bigExpCredit.account]?.name ?? bigExpCredit.account}`,
        why: `${fmt(bigExpCredit.credit)} xarajat hisobidan kreditga yozilgan. Qaytarish bo‘lmasa, bu xarajatni kamaytirib ko‘rsatadi.`,
        impact: bigExpCredit.credit,
        fix: 'Manba hujjatni tekshiring: qaytarish bo‘lsa kredit-nota, aks holda provodkani tuzating.',
        nav: { module: 'accounting', tab: 'journal', params: { q: e.no } },
        refs: [e.id],
      });
    }
  }

  findings.sort((a, b) => SEV_WEIGHT[b.severity] - SEV_WEIGHT[a.severity] || b.impact - a.impact);
  const counts: Record<RadarSeverity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;
  return {
    findings,
    counts,
    impact: findings.reduce((a, f) => a + Math.abs(f.impact), 0),
    checked: [
      'Takroriy to‘lovlar', 'Takroriy hisob-fakturalar', 'Provodka balansi (Dt = Kt)',
      'Manfiy ombor qoldig‘i', 'Hisobsiz yetkazishlar', 'Nostandart xarajatlar (3σ)',
      'Moslashtirilmagan bank qatorlari', 'Muddati o‘tgan debitorlik', 'Qotib qolgan qoralamalar',
      'Hisoblar rejasi muvofiqligi',
    ],
  };
}

export const severityLabel: Record<RadarSeverity, string> = {
  critical: 'Kritik', high: 'Yuqori', medium: 'O‘rta', low: 'Past',
};

export const kindLabel: Record<RadarFinding['kind'], string> = {
  duplicate_payment: 'Takroriy to‘lov', duplicate_invoice: 'Takroriy hisob',
  unbalanced_entry: 'Balanssiz provodka', negative_stock: 'Manfiy qoldiq',
  missing_invoice: 'Hisobsiz yetkazish', unusual_expense: 'Nostandart xarajat',
  wrong_account: 'Noto‘g‘ri hisob', bank_unmatched: 'Bank moslashtirilmagan',
  overdue_receivable: 'Muddati o‘tgan qarz', unusual_supplier: 'Nostandart ta’minotchi',
  cost_jump: 'Xarajat sakrashi', missing_document: 'Hujjat yetishmaydi',
  stale_draft: 'Qotgan qoralama',
};
