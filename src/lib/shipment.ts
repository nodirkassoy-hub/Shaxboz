// ─────────────────────────────────────────────────────────────
// YUKLASH (JO'NATISH) JARAYONI — dalil va nazorat
//
// Buyurtma yaratish va jismoniy jo'natish — ALohida jarayonlar.
// Bu modul faqat jo'natish bosqichini boshqaradi:
//
//   draft → pending → confirmed → preparing → loading → loaded → dispatched → delivered
//                                                                  ↘ cancelled
//
// Qat'iy qoidalar (buzib bo'lmaydi):
//  1. Jismoniy tovarni jo'natish uchun **yuklash fotosi** majburiy.
//  2. Foto yuklash joyi, vaqti, foydalanuvchisi va roli bilan yoziladi.
//  3. Mas'ul shaxs tasdiqlagandan keyin foto o'zgarmas (immutable);
//     faqat `sales.approve` huquqi bo'lgan menejer tuzatishi mumkin va
//     har bir tuzatish audit jurnaliga tushadi.
//  4. Foto, mashina davlat raqami va yuklangan qatorlar snapshot'i
//     bitta yozuvda — keyin buyurtma o'zgarsa ham dalil o'zgarmaydi.
//  5. Ombor qoldig'i faqat **tasdiqlangan jo'natishda** kamayadi.
//  6. Xizmatlar uchun foto talab qilinmaydi (fizik tovar yo'q).
// ─────────────────────────────────────────────────────────────
import type { DB, Ctx } from './db';
import { audit, byId, fail } from './db';
import type { SalesOrder, SOStage, LoadingPhoto } from './types';
import { addDoc } from './ops';
import { nextId, productOf, postEntry, docTotals, INV_ACCOUNT, COGS_ACCOUNT } from './db';
import { takeStock } from './core/inventory';

import type { JournalLine } from './types';

/** Bosqichlar tartibi — oldinga faqat bittadan sakrash mumkin. */
export const STAGES: SOStage[] = ['draft', 'pending', 'confirmed', 'preparing', 'loading', 'loaded', 'dispatched', 'delivered'];

export const STAGE_LABEL: Record<SOStage, string> = {
  draft: 'Qoralama',
  pending: 'Tasdiqlash kutilmoqda',
  confirmed: 'Tasdiqlangan',
  preparing: 'Yig‘ilmoqda',
  loading: 'Yuklanmoqda',
  loaded: 'Yuklandi',
  dispatched: 'Yo‘lga chiqdi',
  delivered: 'Topshirildi',
  cancelled: 'Bekor qilindi',
};

/** Mijozga ko'rinadigan qisqa holat (jadval uchun). */
export const STAGE_SHORT: Record<SOStage, string> = {
  draft: 'Qoralama', pending: 'Kutilmoqda', confirmed: 'Tasdiqlangan', preparing: 'Yig‘ilmoqda',
  loading: 'Yuklash', loaded: 'Yuklandi', dispatched: 'Yo‘lda', delivered: 'Topshirildi', cancelled: 'Bekor',
};

/** Buyurtmadagi bosqich (eski buyurtmalarda `stage` yo'q — moliyaviy holatdan chiqaramiz). */
export function stageOf(so: SalesOrder): SOStage {
  if (so.stage) return so.stage;
  switch (so.status) {
    case 'quote': return 'draft';
    case 'cancelled': return 'cancelled';
    case 'confirmed': return 'confirmed';
    case 'in_production': return 'preparing';
    case 'delivered': return 'delivered';
    case 'invoiced':
    case 'paid': return 'delivered';
    default: return 'confirmed';
  }
}

/** Buyurtmada fizik tovar bormi? Xizmatlarga yuklash dalili kerak emas. */
export function needsLoadingEvidence(db: DB, so: SalesOrder): boolean {
  return so.lines.some((l) => l.productId && productOf(db, l.productId).kind !== 'service');
}

/** Shu bosqichga o'tish uchun nima yetishmayapti? (bo'sh massiv = ruxsat) */
export function blockersFor(db: DB, so: SalesOrder, to: SOStage): string[] {
  const out: string[] = [];
  const from = stageOf(so);
  if (from === 'cancelled') out.push('Bekor qilingan buyurtma bilan amal bajarilmaydi.');
  if (to === 'dispatched' || to === 'delivered') {
    if (needsLoadingEvidence(db, so)) {
      if (!so.shipment?.photos?.length) out.push('Yuklash fotosi yo‘q — mashinaga yuklangan tovarni suratga oling.');
      if (!so.shipment?.vehiclePlate?.trim()) out.push('Mashina davlat raqami kiritilmagan.');
      if (!so.shipment?.loadedItems?.length) out.push('Yuklangan tovarlar ro‘yxati tasdiqlanmagan.');
      if (!so.shipment?.approvedBy) out.push('Mas’ul shaxs tasdig‘i yo‘q.');
    } else if (!so.shipment?.photos?.length) {
      out.push('Xizmat buyurtmasi uchun foto shart emas, lekin jo‘natishni tasdiqlash kerak.');
      out.pop();
    }
  }
  if (to === 'loaded' && needsLoadingEvidence(db, so)) {
    if (!so.shipment?.photos?.length) out.push('Kamida bitta yuklash fotosi kerak.');
    if (!so.shipment?.vehiclePlate?.trim()) out.push('Mashina davlat raqami kerak.');
  }
  return out;
}

function stageTo(so: SalesOrder, to: SOStage, ctx: Ctx, note?: string) {
  const from = stageOf(so);
  so.stage = to;
  so.stageHistory = [...(so.stageHistory || []), { at: `${ctx.date}T${ctx.time || '00:00'}`, stage: to, by: ctx.user, role: ctx.role, note }];
  // Moliyaviy holatni bosqich bilan sinxronlash
  if (to === 'cancelled') so.status = 'cancelled';
  else if (to === 'dispatched' && ['confirmed', 'in_production'].includes(so.status)) so.status = 'delivered';
  else if (to === 'delivered' && so.status === 'confirmed') so.status = 'delivered';
  else if (['confirmed', 'preparing', 'loading', 'loaded'].includes(to) && so.status === 'quote') so.status = 'confirmed';
  return { from, to };
}

// ── 1. Buyurtma yaratish: bosqich `draft` yoki `pending` ─────────

/** Tasdiqlashni talab qiladigan holatlar (chegirma limiti, katta summa). */
export function needsApproval(db: DB, lines: { discount: number }[], total: number): string | null {
  const maxDisc = Math.max(0, ...lines.map((l) => l.discount || 0));
  if (maxDisc > 5) return `Chegirma ${maxDisc}% — 5% limitdan yuqori, tasdiqlash kerak.`;
  if (total > 100_000_000) return `Summa ${Math.round(total / 1e6)} mln so‘m — 100 mln limitdan yuqori, tasdiqlash kerak.`;
  return null;
}

// ── 2. Foto dalil ───────────────────────────────────────────────

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Rasm yozuvini tekshirish — server tomonda ham shu qoidalar. */
export function validatePhoto(p: { type: string; size: number; dataUrl: string }): string | null {
  if (!OK_TYPES.includes(p.type)) return `Fayl turi qabul qilinmaydi (${p.type || 'noma’lum'}). JPG, PNG yoki WEBP yuboring.`;
  if (p.size > MAX_PHOTO_BYTES) return `Foto hajmi ${(p.size / 1024 / 1024).toFixed(1)} MB — 4 MB dan oshmasligi kerak.`;
  if (!p.dataUrl?.startsWith('data:image/')) return 'Foto ma’lumoti buzilgan — qayta yuklang.';
  return null;
}

/**
 * Fotoni buyurtmaga qo'shish.
 * Tasdiqlangandan keyin (approvedAt bor) foto QO'SHILMAYDI ham, o'chirilmaydi ham —
 * faqat `amendShipment()` orqali, audit yozuvi bilan.
 */
export function addLoadingPhotos(db: DB, soId: string, photos: (Omit<LoadingPhoto, 'id' | 'hash' | 'uploadedAt' | 'uploadedBy' | 'uploadedByRole'> & { sha256?: string })[], ctx: Ctx) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  const st = stageOf(so);
  if (so.shipment?.approvedBy) fail('Dalil yopilgan: mas’ul shaxs tasdiqlagan. O‘zgartirish faqat menejer tuzatishi orqali, audit yozuvi bilan.');
  if (!['confirmed', 'preparing', 'loading', 'loaded'].includes(st)) fail(`“${STAGE_LABEL[st]}” bosqichida foto yuklanmaydi. Avval buyurtmani tasdiqlang.`);
  if (!photos.length) fail('Foto tanlanmadi.');
  for (const p of photos) { const err = validatePhoto(p); if (err) fail(err); }
  so.shipment = so.shipment || emptyShipment();
  const ts = `${ctx.date}T${ctx.time || '00:00'}`;
  for (const p of photos) {
    so.shipment.photos.push({
      ...p,
      id: `ph_${so.id}_${so.shipment.photos.length + 1}_${Date.now().toString(36)}`,
      hash: p.sha256 || hashOf(p.dataUrl),
      uploadedAt: ts, uploadedBy: ctx.user, uploadedByRole: ctx.role,
    });
  }
  audit(db, ctx, `Yuklash fotosi qo‘shildi (${photos.length} ta)`, 'sales', so.no, `Jami ${so.shipment.photos.length} ta foto`);
  return so.shipment;
}

/** Mashina va haydovchi ma'lumoti. */
export function setShipmentInfo(db: DB, soId: string, info: { vehiclePlate?: string; driverName?: string; driverPhone?: string; transport?: string }, ctx: Ctx) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  if (so.shipment?.approvedBy) fail('Dalil yopilgan — transport ma’lumoti faqat menejer tuzatishi orqali o‘zgaradi.');
  so.shipment = { ...(so.shipment || emptyShipment()), ...info };
  if (info.vehiclePlate !== undefined) {
    const plate = info.vehiclePlate.trim().toUpperCase();
    // Anti-fraud: bir xil raqam bilan boshqa faol jo'natma bo'lsa ogohlantiramiz
    const dup = db.salesOrders.find((o) => o.id !== so.id && stageOf(o) === 'dispatched' && o.shipment?.vehiclePlate?.toUpperCase() === plate && o.date === so.date);
    if (dup) audit(db, ctx, 'Diqqat: bir xil mashina raqami bilan ikkinchi jo‘natma', 'sales', so.no, `Boshqa buyurtma: ${dup.no}`);
  }
  audit(db, ctx, 'Transport ma’lumoti kiritildi', 'sales', so.no, `${info.vehiclePlate || '—'} / ${info.driverName || '—'}`);
  return so.shipment;
}

/** Yuklangan tovarlar snapshot'i (buyurtma qatorlaridan). */
export function snapshotLoadedItems(db: DB, soId: string, ctx: Ctx) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  so.shipment = so.shipment || emptyShipment();
  so.shipment.loadedItems = so.lines.map((l) => ({ productId: l.productId, description: l.description, qty: l.qty }));
  so.shipment.loadedAt = `${ctx.date}T${ctx.time || '00:00'}`;
  so.shipment.loadedBy = ctx.user;
  audit(db, ctx, `Yuklangan tovarlar qayd etildi (${so.lines.length} qator)`, 'sales', so.no);
  return so.shipment;
}

/** Mas'ul shaxs tasdig'i — dalilni yopadi. */
export function approveShipment(db: DB, soId: string, note: string | undefined, ctx: Ctx) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  const st = stageOf(so);
  if (so.shipment?.approvedBy) fail('Bu jo‘natma allaqachon tasdiqlangan.');
  if (!['loading', 'loaded'].includes(st)) fail(`“${STAGE_LABEL[st]}” bosqichida tasdiqlash mumkin emas. Yuklashni boshlang.`);
  if (needsLoadingEvidence(db, so)) {
    if (!so.shipment?.photos.length) fail('Fotosiz tasdiqlash mumkin emas — yuklangan tovarni suratga oling.');
    if (!so.shipment?.vehiclePlate?.trim()) fail('Mashina davlat raqamisiz tasdiqlash mumkin emas.');
    if (!so.shipment?.loadedItems?.length) fail('Yuklangan tovarlar ro‘yxati qayd etilmagan.');
    // Zaxira yetarliligini tasdiqlash paytida tekshiramiz
    for (const l of so.lines) {
      if (!l.productId) continue;
      const p = productOf(db, l.productId); if (p.kind === 'service') continue;
      const have = peekQty(db, l.productId, so.warehouseId);
      if (have < l.qty) fail(`${p.name}: omborda ${Math.floor(have)} ${p.unit}, kerak ${l.qty} — jo‘natishni tasdiqlab bo‘lmaydi.`);
    }
  }
  so.shipment = so.shipment || emptyShipment();
  so.shipment.approvedAt = `${ctx.date}T${ctx.time || '00:00'}`;
  so.shipment.approvedBy = ctx.user;
  so.shipment.approverRole = ctx.role;
  so.shipment.approvalNote = note;
  stageTo(so, 'loaded', ctx, note);
  audit(db, ctx, 'Yuklash dalili tasdiqlandi (dalil yopildi)', 'sales', so.no,
    `${so.shipment.photos.length} foto · ${so.shipment.vehiclePlate} · ${so.shipment.loadedItems.length} qator`);
  return so;
}

/**
 * Menejer tuzatishi: tasdiqlangan dalilga o'zgartirish.
 * Faqat audit yozuvi bilan; eski holat saqlanadi.
 */
export function amendShipment(db: DB, soId: string, note: string, patch: { vehiclePlate?: string; driverName?: string }, ctx: Ctx) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  const ship = so.shipment;
  if (!ship) return fail('Bu buyurtmada yuklash dalili yo‘q.');
  if (!ship.approvedBy) return fail('Dalil hali yopilmagan — bevosita tahrirlang.');
  if (!note?.trim()) return fail('Tuzatish sababi majburiy (audit uchun).');
  ship.amendments = ship.amendments || [];
  ship.amendments.push({ at: `${ctx.date}T${ctx.time || '00:00'}`, by: ctx.user, role: ctx.role, note, photoCountBefore: ship.photos.length });
  if (patch.vehiclePlate !== undefined) ship.vehiclePlate = patch.vehiclePlate;
  if (patch.driverName !== undefined) ship.driverName = patch.driverName;
  audit(db, ctx, 'Tasdiqlangan yuklash dalili tuzatildi', 'sales', so.no, note);
  return ship;
}

function emptyShipment() {
  return { vehiclePlate: '', driverName: '', photos: [], loadedItems: [], amendments: [] } as unknown as SalesOrder['shipment'] & object;
}

/** Tannarx usuli — kompaniya sozlamasidan. */
function methodOf(db: DB, companyId: string) {
  return byId(db.companies, companyId)?.costing ?? 'FIFO';
}

/** Ombor harakati yozuvi (kirim/chiqim jurnali). */
function moveStock(db: DB, ctx: Ctx, date: string, productId: string, whId: string, qty: number, cost: number, kind: DB['moves'][number]['kind'], ref: string, batch?: string) {
  const companyId = byId(db.warehouses, whId)?.companyId || fail('Ombor topilmadi');
  db.moves.push({ id: nextId(db, 'mv'), date, productId, warehouseId: whId, qty, cost, kind, ref, companyId, batch, user: ctx.user });
}

function peekQty(db: DB, productId: string, whId: string) {
  let q = 0;
  for (const m of db.moves) if (m.productId === productId && m.warehouseId === whId) q += m.qty;
  return q;
}

/** Kichik hash — fotoni barmoq izi kabi bog'lash uchun (dublikat aniqlash). */
function hashOf(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function photoHash(s: string) { return hashOf(s); }

// ── 3. Bosqich o'zgartirish ─────────────────────────────────────

export function setStage(db: DB, soId: string, to: SOStage, ctx: Ctx, note?: string) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  const from = stageOf(so);
  if (from === to) return so;
  const blocked = blockersFor(db, so, to);
  if (blocked.length) fail(blocked[0]);
  if (to === 'dispatched' && stageOf(so) !== 'loaded') fail('Avval yuklash dalilini tasdiqlang (“Yuklandi” bosqichi).');
  if (to === 'delivered' && !['dispatched', 'loaded'].includes(stageOf(so))) fail('Topshirishdan oldin jo‘natish kerak.');
  stageTo(so, to, ctx, note);
  audit(db, ctx, `Jo‘natish bosqichi: ${STAGE_LABEL[from]} → ${STAGE_LABEL[to]}`, 'sales', so.no, note);
  return so;
}

/**
 * Tasdiqlangan jo'natish = ombordan chiqim + tannarx provodkasi.
 * Bu yagona joyda qoldiq kamayadi (tranzaksiya: barcha qatorlar yoki hech biri).
 */
export function dispatchShipment(db: DB, soId: string, ctx: Ctx) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  const st = stageOf(so);
  if (st === 'dispatched' || st === 'delivered') fail('Bu buyurtma allaqachon jo‘natilgan.');
  if (st !== 'loaded') fail('Jo‘natish faqat tasdiqlangan yuklashdan keyin (dalil bilan) amalga oshiriladi.');
  if (needsLoadingEvidence(db, so) && !so.shipment?.approvedBy) fail('Yuklash dalili tasdiqlanmagan.');

  // 1) Zaxira tekshiruvi — hammasi oldindan (atomar)
  for (const l of so.lines) {
    if (!l.productId) continue;
    const p = productOf(db, l.productId); if (p.kind === 'service') continue;
    const have = peekQty(db, l.productId, so.warehouseId);
    if (have < l.qty) fail(`${p.name}: omborda ${Math.floor(have)} ${p.unit}, kerak ${l.qty}. Jo‘natish bekor qilindi — qoldiq o‘zgarmadi.`);
  }
  // 2) Chiqim + provodka
  const method = methodOf(db, so.companyId);
  const lines: JournalLine[] = [];
  for (const l of so.lines) {
    if (!l.productId) continue;
    const p = productOf(db, l.productId); if (p.kind === 'service') continue;
    const { value, batches } = takeStock(db.stock, method, p.id, so.warehouseId, l.qty);
    moveStock(db, ctx, ctx.date, p.id, so.warehouseId, -l.qty, value, 'issue', so.no, batches[0]);
    lines.push({ account: COGS_ACCOUNT[p.kind], debit: value, credit: 0, productId: p.id, partyId: so.customerId, costCenter: 'Sotuv' });
    lines.push({ account: INV_ACCOUNT[p.kind], debit: 0, credit: value, productId: p.id });
  }
  if (lines.length) {
    postEntry(db, { date: ctx.date, companyId: so.companyId, branchId: so.branchId, memo: `Jo‘natish ${so.no} — tannarx`, source: { type: 'delivery', id: so.id, no: so.no }, lines }, ctx);
  }
  // Yuk xati — hujjatlar arxiviga tushadi (yuklash dalili bilan bog'langan)
  addDoc(db, { kind: 'waybill', title: `Yuk xati — ${so.no}`, date: ctx.date, companyId: so.companyId, partyId: so.customerId, amount: docTotals(so.lines).total, status: 'signed', linkedId: so.id, registry: true }, ctx);

  // 3) Dalil snapshot'ini yopish: qatorlar va vaqt muzlatiladi
  const ship = (so.shipment = so.shipment || emptyShipment()) as NonNullable<SalesOrder['shipment']>;
  ship.loadedItems = ship.loadedItems?.length ? ship.loadedItems : so.lines.map((l) => ({ productId: l.productId, description: l.description, qty: l.qty }));
  ship.loadedAt = ship.loadedAt || `${ctx.date}T${ctx.time || '00:00'}`;
  ship.loadedBy = ship.loadedBy || ctx.user;
  if (!needsLoadingEvidence(db, so) && !ship.approvedBy) {
    // Xizmat: fizik yuk yo'q — tasdiqlash avtomatik, lekin iz qoladi
    ship.approvedAt = `${ctx.date}T${ctx.time || '00:00'}`;
    ship.approvedBy = ctx.user;
    ship.approverRole = ctx.role;
    ship.approvalNote = 'Xizmat buyurtmasi — fizik yuk yo‘q';
  }
  stageTo(so, 'dispatched', ctx, 'Ombordan chiqim qilindi');
  audit(db, ctx, 'Jo‘natildi: ombordan chiqim va tannarx provodkasi', 'sales', so.no, `${ship.photos.length} foto dalil · ${ship.vehiclePlate || 'transport yo‘q'}`);
  return so;
}

/** Mijozga topshirildi. */
export function deliverShipment(db: DB, soId: string, ctx: Ctx, note?: string) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  if (stageOf(so) !== 'dispatched') fail('Faqat yo‘lga chiqqan buyurtma topshiriladi.');
  stageTo(so, 'delivered', ctx, note || 'Mijoz qabul qildi');
  audit(db, ctx, 'Mijozga topshirildi', 'sales', so.no, note);
  return so;
}

/** Bekor qilish — sabab majburiy, tarix saqlanadi. */
export function cancelShipment(db: DB, soId: string, reason: string, ctx: Ctx) {
  const so = byId(db.salesOrders, soId) || fail('Buyurtma topilmadi');
  const st = stageOf(so);
  if (['dispatched', 'delivered'].includes(st)) fail('Yo‘lga chiqqan buyurtma bekor qilinmaydi — qaytarish (return) rasmiylashtiring.');
  if (!reason?.trim()) fail('Bekor qilish sababi majburiy.');
  const hadEvidence = !!so.shipment?.photos.length;
  stageTo(so, 'cancelled', ctx, reason);
  so.cancelledAt = `${ctx.date}T${ctx.time || '00:00'}`;
  so.cancelReason = reason;
  audit(db, ctx, 'Jo‘natish bekor qilindi', 'sales', so.no, `${reason}${hadEvidence ? ' · dalil fotolari saqlanadi' : ''}`);
  return so;
}

/**
 * Anti-fraud: dublikat buyurtmalarni topish.
 * Bir mijoz, bir xil summa va qatorlar — 24 soat ichida ikki marta?
 */
export function findDuplicates(db: DB, so: SalesOrder) {
  const t = docTotals(so.lines).total;
  return db.salesOrders.filter((o) => o.id !== so.id && o.customerId === so.customerId && stageOf(o) !== 'cancelled'
    && Math.abs(docTotals(o.lines).total - t) < 1
    && o.lines.length === so.lines.length
    && o.lines.every((l, i) => l.productId === so.lines[i].productId && l.qty === so.lines[i].qty));
}

/** Jo'natish yozuvi to'liqligi (0..100) — UI progressi uchun. */
export function evidenceProgress(db: DB, so: SalesOrder) {
  if (!needsLoadingEvidence(db, so)) return 100;
  const sh = so.shipment;
  const steps = [
    stageOf(so) !== 'draft' && stageOf(so) !== 'pending',
    !!sh?.loadedItems?.length,
    !!sh?.photos?.length,
    !!sh?.vehiclePlate,
    !!sh?.approvedBy,
  ];
  return Math.round((steps.filter(Boolean).length / steps.length) * 100);
}
