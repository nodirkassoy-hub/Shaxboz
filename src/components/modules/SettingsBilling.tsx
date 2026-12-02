'use client';
/**
 * SOZLAMALAR → OBUNA VA TARIFLAR
 *
 * Bu bo'lim ilgari har sahifa tepasidagi bannerlarda ("Tarifni tanlash",
 * sinov hisoblagichi, demo rejim) takrorlanardi. Endi bitta joyda:
 *  • joriy tarif, holat, muddat va chegirma
 *  • tarifni o'zgartirish (tasdiqlash bilan)
 *  • to'lovlar tarixi — holat haqiqiy (pending → to'lov tasdiqlangach paid)
 *  • obunani bekor qilish (davr oxirigacha amal qiladi)
 *  • to'lovni tasdiqlash — FAQAT to'lov provayderi javobidan keyin
 */
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CreditCard, Check, ArrowRight, FileText, Trash2, ShieldCheck, Percent, CalendarClock, AlertTriangle, Loader2 } from 'lucide-react';
import { useBilling, useEntitlements } from '@/lib/billing/store';
import { PAYMENT_METHODS } from '@/lib/billing';
import { PLANS, planOf, priceOf, annualPrice, DISCOUNT_PERCENT, DISCOUNT_ENDS_AT, discountActive, listMonthly, splitVat, VAT_RATE } from '@/lib/config/pricing';
import { fmtDate } from '@/lib/core/dates';
import { Card, CardHeader, Button, Badge, Modal, cx, Segmented } from '@/components/ui';

const nf = (n: number) => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

export function SubscriptionSettings() {
  const account = useBilling((s) => s.account);
  const pay = useBilling((s) => s.pay);
  const choosePlan = useBilling((s) => s.choosePlan);
  const cancel = useBilling((s) => s.cancel);
  const ent = useEntitlements();
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(account?.subscription.cycle || 'monthly');
  const [changePlan, setChangePlan] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [paying, setPaying] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);

  // Hisob hali yuklanmagan / demo rejimda yo'q — bo'sh oyna o'rniga tushunarli holat
  if (!account) {
    return (
      <Card>
        <CardHeader title="Joriy obuna" subtitle="To‘lov hisobi yuklanmadi" icon={<CreditCard className="h-4 w-4" />} />
        <div className="rounded-xl border border-dashed border-line py-8 text-center">
          <FileText className="mx-auto h-6 w-6 text-t3" />
          <p className="mt-1.5 text-[12.5px] font-medium text-t1">To‘lov hisobi topilmadi</p>
          <p className="text-[11.5px] text-t3">Demo rejimda obuna sinov davrida. Hisob yaratish uchun ro‘yxatdan o‘ting yoki demo ma’lumotlarni tiklang.</p>
          <Link href="/signup" className="mt-3 inline-flex h-9 items-center rounded-xl bg-accent px-3.5 text-[12.5px] font-semibold text-white">Bepul boshlash</Link>
        </div>
      </Card>
    );
  }
  const plan = planOf(account.subscription.planId);
  const statusMap = { trial: 'Sinov davri', active: 'Faol', readonly: 'O‘qish rejimi', cancelled: 'Bekor qilingan' } as const;
  const pendingInvoices = account.invoices.filter((i) => i.status === 'pending');
  const paidInvoices = account.invoices.filter((i) => i.status === 'paid');

  const doPay = (id: string) => {
    setPaying(id);
    const r = pay(id);
    setPaying(null);
    if (!r.ok) setPayError(r.error || 'To‘lov tasdiqlanmadi — provayder javobini tekshiring.');
  };

  return (
    <div className="space-y-4">
      {/* Joriy holat */}
      <Card>
        <CardHeader title="Joriy obuna" subtitle="Tarif, muddat va to‘lov holati" icon={<CreditCard className="h-4 w-4" />}
          actions={<Badge tone={ent.status === 'active' ? 'pos' : ent.status === 'trial' ? 'accent' : ent.status === 'cancelled' ? 'warn' : 'neg'}>{statusMap[ent.status]}</Badge>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Box label="Tarif" value={plan.name} sub={plan.tagline} />
          <Box label={ent.status === 'trial' ? 'Sinov tugaydi' : 'Keyingi to‘lov'} value={fmtDate(ent.periodEnd)} sub={ent.status === 'trial' ? `${ent.trialDaysLeft} kun qoldi` : `${account.subscription.cycle === 'annual' ? 'yillik' : 'oylik'} tsikl`} />
          <Box label="Summa" value={plan.monthly ? `${nf(priceOf(plan, account.subscription.cycle) ?? 0)} so‘m` : 'Kelishuv'} sub={discountActive() && plan.monthly ? `asosiy narx ${nf(listMonthly(plan)!)} so‘m` : `QQS ${VAT_RATE}% ichida`} />
          <Box label="AI CFO limiti" value={ent.aiQuestions === null ? 'Cheksiz' : `${ent.aiUsed} / ${ent.aiQuestions}`} sub="bu oy savol limiti" />
        </div>
        {discountActive() && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-accent/30 bg-accent-soft px-3 py-2 text-[12px]">
            <Percent className="h-3.5 w-3.5 text-accent" />
            <span className="font-semibold text-t1">{DISCOUNT_PERCENT}% chegirma amal qilmoqda</span>
            <span className="text-t2">· {DISCOUNT_ENDS_AT ? `${fmtDate(DISCOUNT_ENDS_AT)} gacha (keyin asosiy narx)` : 'muddatsiz'}</span>
          </div>
        )}
        {ent.status === 'readonly' && (
          <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-neg/10 px-3 py-2 text-[12px] text-neg"><AlertTriangle className="h-3.5 w-3.5" />O‘qish rejimi: yangi yozuvlar yopiq. Tarifni yangilang yoki to‘lovni tasdiqlang.</p>
        )}
      </Card>

      {/* To'lov kutilayotgan hisob-fakturalar */}
      {pendingInvoices.length > 0 && (
        <Card>
          <CardHeader title="To‘lov kutilmoqda" subtitle="To‘lov tasdiqlanmaguncha obuna faollashtirilmaydi" icon={<Loader2 className="h-4 w-4" />} />
          <div className="space-y-2">
            {pendingInvoices.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-warn/25 bg-warn/[.06] px-3 py-2 text-[12.5px]">
                <span className="font-mono text-[11.5px] text-t2">{i.no}</span>
                <span className="text-t2">{planOf(i.planId).name} · {i.cycle === 'annual' ? '12 oy' : '1 oy'}</span>
                <span className="num font-semibold text-t1">{nf(i.amount)} so‘m</span>
                <span className="text-[11.5px] text-t3">{PAYMENT_METHODS.find((m) => m.id === i.method)?.name}</span>
                <Button size="xs" variant="primary" className="ml-auto" onClick={() => doPay(i.id)} disabled={paying === i.id} icon={paying === i.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}>
                  {paying === i.id ? 'Tasdiqlanmoqda…' : 'To‘lovni tasdiqlash'}
                </Button>
              </div>
            ))}
            {payError && <p className="flex items-center gap-1.5 rounded-lg bg-neg/10 px-2 py-1.5 text-[11.5px] text-neg"><AlertTriangle className="h-3.5 w-3.5" />{payError}</p>}
            <p className="text-[11px] text-t3">“To‘lovni tasdiqlash” tugmasi provayderning haqiqiy javobini kutadi. Javob kelmasa holat “kutilmoqda” bo‘lib qoladi — obuna oldindan faollashtirilmaydi. Demo rejimda to‘lov <b className="text-t2">TEST</b> belgisi bilan qayd etiladi.</p>
          </div>
        </Card>
      )}

      {/* Tarifni o'zgartirish */}
      <Card>
        <CardHeader title="Tarifni o‘zgartirish" icon={<ArrowRight className="h-4 w-4" />}
          actions={<Segmented size="xs" value={cycle} onChange={(c) => setCycle(c as 'monthly')} options={[{ id: 'monthly', label: 'Oylik' }, { id: 'annual', label: 'Yillik · 2 oy bepul' }]} />} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => {
            const current = p.id === account.subscription.planId;
            const price = priceOf(p, cycle);
            const list = listMonthly(p);
            return (
              <div key={p.id} className={cx('relative flex flex-col rounded-xl border p-3', current ? 'border-accent bg-accent-soft/40' : 'border-line')}>
                {p.popular && <span className="absolute -top-2 left-3 rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">Eng ommabop</span>}
                <p className="text-[11.5px] font-bold uppercase tracking-wide text-accent">{p.name}</p>
                {price === null ? <p className="mt-1 text-[15px] font-bold text-t1">Kelishuv</p> : (
                  <>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <p className="num text-[17px] font-bold text-t1">{nf(price)}</p>
                      {discountActive() && list !== null && (
                        <p className="num text-[11px] text-t3 line-through">{nf(cycle === 'annual' ? annualPrice(list) : list)}</p>
                      )}
                    </div>
                    <p className="text-[10.5px] text-t3">so‘m / {cycle === 'annual' ? 'yil' : 'oy'} · QQS ichida</p>
                  </>
                )}
                <div className="mt-auto pt-2">
                  {current ? <p className="text-center text-[11.5px] font-semibold text-accent">Joriy tarif</p>
                    : p.contact ? <Link href="/contact?plan=korporativ" className="block rounded-lg border border-line py-1.5 text-center text-[11.5px] font-semibold text-t1 hover:border-line-strong">Bog‘lanish</Link>
                    : <Button size="xs" className="w-full" onClick={() => setChangePlan(p.id)}>Tanlash</Button>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* To'lovlar tarixi */}
      <Card>
        <CardHeader title="To‘lovlar tarixi" subtitle={`${paidInvoices.length} ta to‘langan · ${account.invoices.length} ta jami`} icon={<FileText className="h-4 w-4" />} />
        {account.invoices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line py-8 text-center">
            <FileText className="mx-auto h-6 w-6 text-t3" />
            <p className="mt-1.5 text-[12.5px] font-medium text-t1">Hozircha to‘lovlar yo‘q</p>
            <p className="text-[11.5px] text-t3">Sinov davridasiz — tarifni tanlab birinchi hisob-fakturani yaratishingiz mumkin.</p>
          </div>
        ) : (
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[620px] text-[12px]">
              <thead className="bg-surface-2 text-t3"><tr>{['№', 'Sana', 'Tarif', 'Tsikl', 'Summa', 'QQS', 'Usul', 'Holat', ''].map((h) => <th key={h} className="px-2.5 py-1.5 text-left font-semibold">{h}</th>)}</tr></thead>
              <tbody>{account.invoices.slice().reverse().map((i) => (
                <tr key={i.id} className="border-t border-line">
                  <td className="px-2.5 py-1.5 font-mono text-[11px]">{i.no}{i.test && <span className="ml-1 rounded bg-warn/12 px-1 text-[9px] font-bold text-warn">TEST</span>}</td>
                  <td className="px-2.5 py-1.5">{fmtDate(i.date)}</td>
                  <td className="px-2.5 py-1.5">{planOf(i.planId).name}</td>
                  <td className="px-2.5 py-1.5">{i.cycle === 'annual' ? '12 oy' : '1 oy'}</td>
                  <td className="num px-2.5 py-1.5 text-right">{nf(i.amount)}</td>
                  <td className="num px-2.5 py-1.5 text-right">{nf(i.vat)}</td>
                  <td className="px-2.5 py-1.5">{PAYMENT_METHODS.find((m) => m.id === i.method)?.name}</td>
                  <td className="px-2.5 py-1.5"><Badge tone={i.status === 'paid' ? 'pos' : i.status === 'pending' ? 'warn' : 'neg'}>{i.status === 'paid' ? 'To‘langan' : i.status === 'pending' ? 'Kutilmoqda' : 'Rad etilgan'}</Badge></td>
                  <td className="px-2.5 py-1.5 text-right">{i.status === 'paid' ? <span className="text-[10.5px] text-t3">{i.paidAt ? fmtDate(i.paidAt) : '—'}</span> : <Link href="/account" className="text-[10.5px] font-semibold text-accent">Batafsil</Link>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Bekor qilish */}
      {account.subscription.status === 'active' && (
        <Card>
          <CardHeader title="Obunani bekor qilish" subtitle="Joriy to‘langan davr oxirigacha barcha modullar ochiq qoladi" icon={<Trash2 className="h-4 w-4" />} />
          <Button variant="danger" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setCancelOpen(true)}>Obunani bekor qilish</Button>
        </Card>
      )}

      {/* Tarif o'zgartirishni tasdiqlash */}
      <Modal open={!!changePlan} onClose={() => setChangePlan(null)} title="Tarifni o‘zgartirish" icon={<CreditCard className="h-4 w-4" />} size="sm"
        footer={<><Button variant="ghost" onClick={() => setChangePlan(null)}>Bekor</Button>
          <Button variant="primary" onClick={() => { if (changePlan) choosePlan(changePlan as never, cycle); setChangePlan(null); }}>
            {cycle === 'annual' ? 'Yillik tarifga o‘tish' : 'Oylik tarifga o‘tish'}
          </Button></>}>
        {changePlan && (() => {
          const p = planOf(changePlan as never);
          const price = priceOf(p, cycle);
          const v = price ? splitVat(price) : null;
          return (
            <div className="space-y-2 text-[12.5px] text-t2">
              <p>Yangi tarif: <b className="text-t1">{p.name}</b> · {cycle === 'annual' ? '12 oy' : '1 oy'}</p>
              {price !== null && v ? (
                <>
                  <p>Summa: <b className="num text-t1">{nf(price)} so‘m</b> (QQS {nf(v.vat)} so‘m ichida)</p>
                  {discountActive() && <p className="text-pos">{DISCOUNT_PERCENT}% chegirma qo‘llanadi — asosiy narx {nf(priceOf(p, cycle)!)} so‘m.</p>}
                </>
              ) : <p>Narx kelishuv asosida — menejer bilan bog‘laning.</p>}
              <p className="flex items-start gap-1.5 rounded-lg bg-surface-2 p-2 text-[11.5px] text-t3"><ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" />Tarif o‘zgarishi hisob-faktura yaratadi. Obuna faqat to‘lov tasdiqlangandan keyin faollashadi.</p>
            </div>
          );
        })()}
      </Modal>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Obunani bekor qilish" icon={<AlertTriangle className="h-4 w-4" />} size="sm"
        footer={<><Button variant="ghost" onClick={() => setCancelOpen(false)}>Qaytish</Button><Button variant="danger" onClick={() => { cancel(); setCancelOpen(false); }}>Bekor qilish</Button></>}>
        <p className="text-[12.5px] leading-relaxed text-t2">
          Obuna bekor qilinadi va davr oxirida (<b className="text-t1">{fmtDate(ent.periodEnd)}</b>) o‘qish rejimiga o‘tadi.
          Ma’lumotlar o‘chirilmaydi. Istalgan vaqtda qayta faollashtirishingiz mumkin.
        </p>
      </Modal>
    </div>
  );
}

function Box({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-2.5">
      <p className="text-[10.5px] font-medium uppercase tracking-wide text-t3">{label}</p>
      <p className="mt-0.5 text-[14px] font-semibold text-t1">{value}</p>
      {sub && <p className="text-[10.5px] text-t3">{sub}</p>}
    </div>
  );
}
