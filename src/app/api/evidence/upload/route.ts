/**
 * YUKLASH DALILI FOTOSI — SERVERDA SAQLASH
 *
 * Muammo: avval yuklash fotosi faqat brauzerdagi sale buyurtma obyektida
 * (localStorage) data-URL sifatida turardi. Ya'ni "o'zgarmas dalil" aslida
 * foydalanuvchi qurilmasida edi — tozalanadi, boshqa qurilmada ko'rinmaydi.
 *
 * Endi foto serverga yuklanadi va diskda saqlanadi:
 *   DATA_DIR/evidence/<accId>/<sha256>.<ext>
 *
 * Qoidalar:
 *  • faqat avtorizatsiya qilingan hisob yuklaydi (tenant papkasi bo'yicha);
 *  • tur **magic bytes** bilan aniqlanadi (kengaytmaga ishonilmaydi);
 *  • hajm 4 MB, bir so'rovda 1 foto;
 *  • sha256 — faylning barmoq izi; takroriy fayl qayta yozilmaydi;
 *  • yuklash audit jurnaliga yoziladi (kim, qachon, qaysi buyurtma);
 *  • javobda URL qaytadi — u buyurtmaning `shipment.photos[].url` maydoniga
 *    yoziladi, shunda dalil boshqa qurilmada ham ochiladi.
 *
 * Cheklov ochiq aytiladi: `storage: 'local'` — serverless muhitda vaqtinchalik
 * disk bo'lishi mumkin; doimiy saqlash uchun `DATA_DIR` ni doimiy volume yoki
 * S3'ga ko'chirish kerak (keyingi bosqich).
 */
import { NextResponse } from 'next/server';
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { loadAccount, rateLimit, clientIp } from '@/lib/billing/server';
import { audit } from '@/lib/billing/persist';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), '.data');
const MAX_BYTES = 4 * 1024 * 1024;

/** JPEG / PNG / WEBP — magic bytes bo'yicha. */
function detect(buf: Uint8Array): { ext: string; mime: string } | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: 'png', mime: 'image/png' };
  // RIFF....WEBP
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46
    && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return { ext: 'webp', mime: 'image/webp' };
  return null;
}

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ error: 'Avtorizatsiya kerak' }, { status: 401 });

  const rl = rateLimit(`ev:${clientIp(req)}:${acc.id}`, 60, 60_000);
  if (!rl.ok) return NextResponse.json({ error: 'Juda ko‘p yuklash — birozdan keyin urinib ko‘ring', retryAfter: rl.retryAfter }, { status: 429 });

  const len = Number(req.headers.get('content-length') || 0);
  if (len > MAX_BYTES + 2048) return NextResponse.json({ error: `Foto hajmi ${MAX_BYTES / 1048576} MB dan oshmasligi kerak` }, { status: 413 });

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: 'multipart/form-data kutilgan' }, { status: 400 }); }

  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: '«file» maydoni kerak' }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ error: 'Bo‘sh fayl' }, { status: 422 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: `Foto hajmi ${MAX_BYTES / 1048576} MB dan oshmasligi kerak` }, { status: 413 });

  const buf = new Uint8Array(await file.arrayBuffer());
  const kind = detect(buf);
  if (!kind) return NextResponse.json({ error: 'Faqat JPG, PNG yoki WEBP rasm qabul qilinadi' }, { status: 415 });

  // Buyurtma raqami faqat audit uchun — fayl yo'li unga bog'liq emas
  const orderNo = String(form.get('orderNo') || '').slice(0, 40).replace(/[^\w-]/g, '');
  const source = form.get('source') === 'camera' ? 'camera' : 'file';

  const hash = createHash('sha256').update(buf).digest('hex');
  const dir = path.join(DATA_DIR, 'evidence', acc.id);
  const stored = `${hash}.${kind.ext}`;
  const target = path.join(dir, stored);
  let deduped = false;
  try { await stat(target); deduped = true; } catch {
    await mkdir(dir, { recursive: true });
    await writeFile(target, buf);
  }

  void audit({
    accountId: acc.id, actor: acc.user?.email, action: 'evidence.upload',
    target: orderNo || stored,
    detail: { bytes: file.size, sha256: hash.slice(0, 16), source, deduped, mime: kind.mime },
  });

  return NextResponse.json({
    ok: true,
    sha256: hash,
    url: `/api/evidence/${hash}?ext=${kind.ext}`,
    mime: kind.mime,
    size: file.size,
    source,
    deduped,
    storage: 'local',
    uploadedAt: new Date().toISOString(),
  });
}
