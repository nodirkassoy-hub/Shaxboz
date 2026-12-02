'use client';
/**
 * YUKLASH DALILI PANELI
 *
 * Jismoniy jo'natish bosqichida mashinaga yuklangan tovarni suratga olish,
 * mashina raqami va haydovchi ma'lumotini kiritish, yuklangan qatorlarni
 * qayd etish, so'ngra mas'ul shaxs tomonidan tasdiqlash (dalilni yopish).
 *
 * Foto olishning ikki yo'li: kamera (`capture="environment"`) yoki fayldan
 * tanlash. Telefonda kamera ochiladi, kompyuterda fayl tanlash oynasi.
 * Rasmlar brauzerda kichraytiriladi (4 MB limit, 1600px) — yuklash tez bo'lsin.
 */
import { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, CheckCircle2, ShieldCheck, Lock, AlertTriangle, Trash2, Loader2, Truck, Clock, PenLine, X } from 'lucide-react';
import { useApp } from '@/lib/store';
import { useCtx } from '@/components/dash/hooks';
import { Button, Badge, Field, Input, Modal, cx } from '@/components/ui';
import { byId } from '@/lib/db';
import { uploadEvidencePhoto, dataUrlToBlob } from '@/lib/evidence';
import { stageOf, STAGE_LABEL, needsLoadingEvidence, blockersFor, evidenceProgress } from '@/lib/shipment';
import { can } from '@/lib/rbac';
import type { SalesOrder } from '@/lib/types';

interface Draft { name: string; type: string; size: number; dataUrl: string; source: 'camera' | 'file'; url?: string; storage?: 'stored' | 'local'; storageError?: string }

/** Rasmni brauzerda kichraytirish (1600px, JPEG 0.82) — 4 MB limitdan oshmasin. */
async function shrink(file: File): Promise<Draft> {
  const raw = await new Promise<string>((res, rej) => {
    const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(fr.error); fr.readAsDataURL(file);
  });
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = raw;
    });
    const max = 1600;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
    const ctx2 = canvas.getContext('2d');
    if (!ctx2) throw new Error('canvas');
    ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    return { name: file.name.replace(/\.[^.]+$/, '') + '.jpg', type: 'image/jpeg', size: Math.round((dataUrl.length * 3) / 4), dataUrl, source: 'file' };
  } catch {
    return { name: file.name, type: file.type, size: file.size, dataUrl: raw, source: 'file' };
  }
}

export function LoadingEvidence({ so, onClose }: { so: SalesOrder; onClose: () => void }) {
  const { db } = useCtx();
  const { dispatch, role } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [plate, setPlate] = useState(so.shipment?.vehiclePlate || '');
  const [driver, setDriver] = useState(so.shipment?.driverName || '');
  const [transport, setTransport] = useState(so.shipment?.transport || '');
  const [note, setNote] = useState('');
  const [approveOpen, setApproveOpen] = useState(false);
  const [amendOpen, setAmendOpen] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const st = stageOf(so);
  const ship = so.shipment;
  const locked = !!ship?.approvedBy;
  const goods = needsLoadingEvidence(db, so);
  const progress = evidenceProgress(db, so);
  const blockers = blockersFor(db, so, 'dispatched');
  const editable = !locked && ['confirmed', 'preparing', 'loading', 'loaded'].includes(st);

  const onFiles = async (files: FileList | null, source: 'camera' | 'file') => {
    if (!files?.length) return;
    setBusy(true); setErr(null);
    try {
      const arr: Draft[] = [];
      // 1) Brauzerda kichraytirish (4 MB limit, 1600px)
      const shrunk: Draft[] = [];
      for (const f of Array.from(files).slice(0, 6)) shrunk.push({ ...(await shrink(f)), source });
      // 2) Serverga yuklash — dalil qurilmaga bog‘liq bo‘lib qolmasin
      let localOnly = 0;
      for (const d of shrunk) {
        const up = await uploadEvidencePhoto({ blob: dataUrlToBlob(d.dataUrl), name: d.name, orderNo: so.no, source });
        if (up.storage === 'local') localOnly++;
        arr.push({ ...d, url: up.url, storage: up.storage, storageError: up.storageError });
      }
      const r = dispatch('ship.photo', { id: so.id, photos: arr }, { success: `${arr.length} ta foto dalilga qo‘shildi${localOnly ? ' (mahalliy nusxa)' : ' — serverda saqlandi'}` });
      if (!r) setErr('Foto yuklanmadi — sabab yuqorida ko‘rsatilgan.');
      else if (localOnly) setErr(`${localOnly} ta foto serverga yuborilmadi (sabab: ${arr.find((x) => x.storageError)?.storageError || 'noma’lum'}). Dalil shu qurilmada saqlandi.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Foto o‘qilmadi');
    } finally { setBusy(false); }
  };

  const saveInfo = () => {
    setErr(null);
    if (goods && !plate.trim()) { setErr('Mashina davlat raqamini kiriting — dalilsiz jo‘natish mumkin emas.'); return; }
    dispatch('ship.info', { id: so.id, info: { vehiclePlate: plate.trim().toUpperCase(), driverName: driver.trim(), transport: transport.trim() } }, { success: 'Transport ma’lumoti saqlandi' });
  };

  const startLoading = () => {
    dispatch('ship.stage', { id: so.id, stage: 'loading' }, { success: 'Yuklash boshlandi — endi foto oling' });
  };

  const doApprove = () => {
    const r = dispatch('ship.approve', { id: so.id, note: note.trim() || undefined }, { success: 'Yuklash dalili tasdiqlandi — foto o‘zgarmas yozuv sifatida saqlandi' });
    if (r) setApproveOpen(false); else setErr('Tasdiqlanmadi — quyidagi sababni tekshiring.');
  };

  const doDispatch = () => {
    dispatch('ship.dispatch', { id: so.id }, { success: 'Jo‘natildi — ombordan chiqim qilindi, tannarx provodkasi yaratildi' });
  };

  const doDeliver = () => {
    dispatch('ship.deliver', { id: so.id }, { success: 'Mijozga topshirildi' });
  };

  return (
    <div className="space-y-4">
      {/* 1. Holat va progress */}
      <div className="rounded-xl border border-line bg-surface-2 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-t3">Jo‘natish bosqichi</span>
            <Badge tone={st === 'cancelled' ? 'neg' : st === 'dispatched' ? 'pos' : st === 'loaded' ? 'accent' : 'neutral'}>{STAGE_LABEL[st]}</Badge>
            {goods ? <Badge tone="neutral">Jismoniy tovar</Badge> : <Badge tone="neutral">Xizmat — foto shart emas</Badge>}
            {locked && <Badge tone="pos"><Lock className="mr-0.5 inline h-2.5 w-2.5" />Dalil yopilgan</Badge>}
          </div>
          <span className="num text-[11.5px] text-t3">Dalil to‘liqligi: {progress}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
          <div className={cx('h-full rounded-full transition-all', progress === 100 ? 'bg-pos' : 'bg-accent')} style={{ width: `${progress}%` }} />
        </div>
        {/* Bosqichlar */}
        <div className="no-scrollbar mt-3 flex items-center gap-1 overflow-x-auto">
          {(['draft', 'pending', 'confirmed', 'preparing', 'loading', 'loaded', 'dispatched', 'delivered'] as const).map((x, i, arr) => {
            const cur = st === 'cancelled' ? -1 : ['draft', 'pending', 'confirmed', 'preparing', 'loading', 'loaded', 'dispatched', 'delivered'].indexOf(st);
            const done = cur >= i;
            return (
              <div key={x} className="flex items-center gap-1">
                <span className={cx('whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10.5px] font-medium', done ? 'bg-accent-soft text-accent' : 'text-t3')}>{STAGE_LABEL[x]}</span>
                {i < arr.length - 1 && <span className={cx('h-px w-3', done ? 'bg-accent' : 'bg-line')} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Transport */}
      <div className={cx('rounded-xl border p-3', locked ? 'border-pos/25 bg-pos/[.04]' : 'border-line')}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-t1"><Truck className="h-3.5 w-3.5 text-accent" />Mashina va haydovchi</p>
          {locked && <span className="text-[11px] text-t3">Yopilgan — faqat menejer tuzatishi mumkin</span>}
        </div>
        {locked ? (
          <div className="grid gap-2 text-[12px] sm:grid-cols-3">
            <div><p className="text-[11px] text-t3">Davlat raqami</p><p className="num font-semibold text-t1">{ship!.vehiclePlate || '—'}</p></div>
            <div><p className="text-[11px] text-t3">Haydovchi</p><p className="text-t1">{ship!.driverName || '—'}</p></div>
            <div><p className="text-[11px] text-t3">Transport</p><p className="text-t1">{ship!.transport || '—'}</p></div>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-4">
            <Field label="Davlat raqami" required={goods}><Input value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} placeholder="01A123BC" maxLength={12} className="num" /></Field>
            <Field label="Haydovchi"><Input value={driver} onChange={(e) => setDriver(e.target.value)} placeholder="F.I.Sh." maxLength={60} /></Field>
            <Field label="Transport"><Input value={transport} onChange={(e) => setTransport(e.target.value)} placeholder="Isuzu 5t" maxLength={40} /></Field>
            <div className="flex items-end"><Button className="w-full" variant="secondary" onClick={saveInfo} disabled={!goods && !plate && !driver}>Saqlash</Button></div>
          </div>
        )}
      </div>

      {/* 3. Fotosuratlar */}
      <div className="rounded-xl border border-line p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-t1"><Camera className="h-3.5 w-3.5 text-accent" />Yuklash fotosi {goods && <span className="text-neg">*</span>}</p>
          <span className="text-[11px] text-t3">{(ship?.photos.length || 0)} ta · JPG/PNG/WEBP · har biri ≤4 MB</span>
        </div>
        {!goods && <p className="mb-2 text-[11.5px] text-t3">Bu buyurtmada faqat xizmatlar bor — foto talab qilinmaydi, lekin jo‘natishni tasdiqlash kerak.</p>}
        {editable && (
          <div className="mb-3 flex flex-wrap gap-2">
            <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFiles(e.target.files, 'camera')} />
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => onFiles(e.target.files, 'file')} />
            <Button icon={busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />} variant="primary" disabled={busy} onClick={() => camRef.current?.click()}>Kamera bilan olish</Button>
            <Button icon={<ImageIcon className="h-3.5 w-3.5" />} variant="secondary" disabled={busy} onClick={() => fileRef.current?.click()}>Fayldan tanlash</Button>
            {st !== 'loading' && st !== 'loaded' && <Button icon={<PenLine className="h-3.5 w-3.5" />} variant="ghost" onClick={startLoading}>Yuklashni boshlash</Button>}
          </div>
        )}
        {ship?.photos.length ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ship.photos.map((p) => {
              const src = p.url || p.dataUrl;
              return (
                <button key={p.id} onClick={() => setLightbox(src)} className="group relative overflow-hidden rounded-lg border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={p.name} className="h-24 w-full object-cover transition group-hover:scale-105" />
                  <span className="absolute bottom-0 left-0 right-0 flex items-center gap-1 bg-black/60 px-1.5 py-0.5 text-left text-[9.5px] text-white">
                    {p.storage === 'stored' ? <span className="rounded bg-pos/90 px-1 text-[8.5px] font-bold text-white">SERVER</span> : <span className="rounded bg-warn/90 px-1 text-[8.5px] font-bold text-white">LOKAL</span>}
                    {p.source === 'camera' ? 'Kamera' : 'Fayl'} · {p.uploadedAt.slice(11, 16)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid place-items-center rounded-lg border border-dashed border-line py-6 text-center">
            <ImageIcon className="mb-1 h-6 w-6 text-t3" />
            <p className="text-[12px] text-t2">Foto hali yuklanmagan</p>
            <p className="text-[11px] text-t3">Yuklangan tovar mashinada ko‘rinadigan qilib suratga oling</p>
          </div>
        )}
      </div>

      {/* 4. Yuklangan tovarlar */}
      <div className="rounded-xl border border-line p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[12.5px] font-semibold text-t1">Yuklangan tovarlar</p>
          {!ship?.loadedItems?.length && editable && <Button size="xs" variant="secondary" onClick={() => dispatch('ship.loaded', { id: so.id }, { success: 'Yuklangan tovarlar qayd etildi' })}>Qayd etish</Button>}
        </div>
        {ship?.loadedItems?.length ? (
          <table className="w-full text-[12px]">
            <thead className="text-t3"><tr><th className="py-1 text-left font-medium">Mahsulot</th><th className="py-1 text-right font-medium">Miqdor</th></tr></thead>
            <tbody>{ship.loadedItems.map((l, i) => (
              <tr key={i} className="border-t border-line">
                <td className="py-1 text-t1">{l.description}</td>
                <td className="num py-1 text-right text-t1">{l.qty.toLocaleString('ru-RU')} {byId(db.products, l.productId || '')?.unit || ''}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="text-[11.5px] text-t3">Buyurtma qatorlari yuklangan deb qayd etilmagan.</p>}
      </div>

      {/* 5. Tasdiqlash / tuzatish izi */}
      {locked ? (
        <div className="rounded-xl border border-pos/25 bg-pos/[.05] p-3 text-[12px]">
          <p className="flex items-center gap-1.5 font-semibold text-pos"><ShieldCheck className="h-3.5 w-3.5" />Dalil tasdiqlangan va yopilgan</p>
          <div className="mt-1.5 grid gap-1 text-t2 sm:grid-cols-2">
            <p>Mas’ul: <b className="text-t1">{ship!.approvedBy}</b></p>
            <p>Vaqt: <b className="num text-t1">{ship!.approvedAt?.replace('T', ' ')}</b></p>
            <p>Rol: <b className="text-t1">{ship!.approverRole}</b></p>
            <p>Foto: <b className="num text-t1">{ship!.photos.length} ta</b></p>
          </div>
          {ship!.approvalNote && <p className="mt-1 italic text-t3">“{ship!.approvalNote}”</p>}
          {!!ship!.amendments?.length && (
            <div className="mt-2 rounded-lg border border-line bg-surface-2 p-2">
              <p className="text-[11px] font-semibold text-t3">Tuzatishlar tarixi</p>
              {ship!.amendments.map((a, i) => <p key={i} className="text-[11px] text-t2">{a.at.replace('T', ' ')} · {a.by} ({a.role}) — {a.note}</p>)}
            </div>
          )}
          {can(role, 'sales', 'approve') && <Button className="mt-2" size="xs" variant="ghost" icon={<PenLine className="h-3 w-3" />} onClick={() => setAmendOpen(true)}>Tuzatish kiritish (audit bilan)</Button>}
        </div>
      ) : (
        <div className="rounded-xl border border-line p-3">
          <p className="text-[12.5px] font-semibold text-t1">Mas’ul shaxs tasdig‘i</p>
          <p className="mt-0.5 text-[11.5px] text-t3">Tasdiqlangandan keyin foto va transport ma’lumoti o‘zgarmas yozuvga aylanadi — istalgan tuzatish audit jurnalida qoladi.</p>
          <Field label="Tasdiqlash izohi (ixtiyoriy)"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Masalan: 2 ta foto, haydovchi imzoladi" maxLength={120} /></Field>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="primary" icon={<CheckCircle2 className="h-3.5 w-3.5" />} disabled={st !== 'loading' && st !== 'loaded'} onClick={() => setApproveOpen(true)}>Yuklashni tasdiqlash</Button>
            {st !== 'loading' && st !== 'loaded' && <span className="self-center text-[11.5px] text-t3">Avval “Yuklashni boshlash” bosqichiga o‘ting</span>}
          </div>
        </div>
      )}

      {blockers.length > 0 && !['dispatched', 'delivered', 'cancelled'].includes(st) && (
        <div className="rounded-xl border border-warn/30 bg-warn/[.07] p-3">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-t1"><AlertTriangle className="h-3.5 w-3.5 text-warn" />Jo‘natish uchun to‘siqlar</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[11.5px] text-t2">{blockers.map((b) => <li key={b}>{b}</li>)}</ul>
        </div>
      )}

      {err && <p className="flex items-center gap-1.5 rounded-lg bg-neg/10 px-3 py-2 text-[12px] text-neg"><AlertTriangle className="h-3.5 w-3.5" />{err}</p>}

      {/* Amallar */}
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        {st === 'loaded' && <Button variant="primary" icon={<Truck className="h-3.5 w-3.5" />} onClick={doDispatch}>Yo‘lga chiqarish (ombordan chiqim)</Button>}
        {st === 'dispatched' && <Button variant="primary" icon={<CheckCircle2 className="h-3.5 w-3.5" />} onClick={doDeliver}>Mijozga topshirildi</Button>}
        <Button variant="ghost" onClick={onClose}>Yopish</Button>
      </div>

      {/* Tasdiqlash dialogi */}
      <Modal open={approveOpen} onClose={() => setApproveOpen(false)} title="Yuklashni tasdiqlash" icon={<ShieldCheck className="h-4 w-4" />} size="sm"
        footer={<><Button variant="ghost" onClick={() => setApproveOpen(false)}>Bekor</Button><Button variant="primary" onClick={doApprove}>Tasdiqlash</Button></>}>
        <div className="space-y-2 text-[12.5px] text-t2">
          <p>Quyidagi ma’lumotlar <b className="text-t1">o‘zgarmas dalil</b> sifatida saqlanadi:</p>
          <ul className="list-disc space-y-0.5 pl-5">
            <li>Buyurtma: <b className="text-t1">{so.no}</b> · {byId(db.companies, so.companyId)?.name}</li>
            <li>Ombor: <b className="text-t1">{byId(db.warehouses, so.warehouseId)?.name}</b></li>
            <li>Mashina: <b className="num text-t1">{ship?.vehiclePlate || '—'}</b> · {ship?.driverName || 'haydovchi kiritilmagan'}</li>
            <li>Foto: <b className="num text-t1">{ship?.photos.length || 0} ta</b></li>
            <li>Yuklangan qatorlar: <b className="num text-t1">{ship?.loadedItems?.length || 0} ta</b></li>
            <li>Tasdiqlovchi: <b className="text-t1">{byId(db.employees, '')?.name || role}</b></li>
          </ul>
          {blockers.length > 0 && <p className="rounded-lg bg-warn/10 px-2 py-1 text-[11.5px] text-warn">{blockers[0]}</p>}
        </div>
      </Modal>

      {/* Menejer tuzatishi */}
      <AmendShipment open={amendOpen} so={so} onClose={() => setAmendOpen(false)} />

      {/* Foto kattalashtirish */}
      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title="Yuklash fotosi" size="lg">
        {lightbox && (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightbox} alt="Yuklash fotosi" className="max-h-[70vh] w-full rounded-xl object-contain" />
            <p className="mt-2 text-[11px] text-t3">Bu foto buyurtma raqami, vaqt va foydalanuvchi bilan bog‘langan holda saqlanadi. “SERVER” belgisi — foto serverda, istalgan qurilmada ochiladi; “LOKAL” — faqat shu brauzerda.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function AmendShipment({ open, so, onClose }: { open: boolean; so: SalesOrder; onClose: () => void }) {
  const { dispatch } = useApp();
  const [plate, setPlate] = useState(so.shipment?.vehiclePlate || '');
  const [driver, setDriver] = useState(so.shipment?.driverName || '');
  const [note, setNote] = useState('');
  return (
    <Modal open={open} onClose={onClose} title="Dalilni tuzatish (audit bilan)" icon={<PenLine className="h-4 w-4" />} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Bekor</Button>
        <Button variant="primary" disabled={!note.trim()} onClick={() => { const r = dispatch('ship.amend', { id: so.id, note, patch: { vehiclePlate: plate, driverName: driver } }, { success: 'Tuzatish audit jurnaliga yozildi' }); if (r) onClose(); }}>Tuzatishni saqlash</Button></>}>
      <div className="space-y-2">
        <Field label="Davlat raqami"><Input className="num" value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} maxLength={12} /></Field>
        <Field label="Haydovchi"><Input value={driver} onChange={(e) => setDriver(e.target.value)} maxLength={60} /></Field>
        <Field label="Tuzatish sababi" required><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nima uchun o‘zgartirilyapti?" maxLength={160} /></Field>
        <p className="text-[11px] text-t3">Sabab majburiy: kim, qachon va nima uchun o‘zgartirgani audit jurnalida saqlanadi.</p>
      </div>
    </Modal>
  );
}
