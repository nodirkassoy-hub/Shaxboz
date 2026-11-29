/**
 * HUJJAT FAYLI YUKLASH — haqiqiy saqlash
 *
 * Ilgari hujjat markazida faqat fayl *nomi* yozilardi ("demo fayl, serverga
 * yuklanmaydi"). Endi fayl haqiqatan qabul qilinadi:
 *
 *  • faqat autentifikatsiya qilingan hisob yuklaydi;
 *  • tur va hajm tekshiriladi (magic bytes bo‘yicha, faqat kengaytmaga
 *    ishonilmaydi);
 *  • fayl hisob papkasida `documents/<accId>/<sha256>.<ext>` sifatida saqlanadi
 *    — bir xil fayl ikki marta saqlanmaydi, nomi foydalanuvchi nazoratidan
 *    chiqariladi (path traversal yo‘q);
 *  • yuklash audit jurnaliga yoziladi.
 *
 * Cheklov: saqlash `DATA_DIR` (yoki Postgres bo‘lsa — keyingi bosqichda S3)
 * ichida. Serverless muhitda vaqtinchalik disk bo‘lishi mumkin — shuning
 * uchun javobda `storage: 'local'` ochiq ko‘rsatiladi, yashirilmaydi.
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
const MAX_BYTES = 12 * 1024 * 1024; // 12 MB

/**
 * Ruxsat etilgan turlar. `magic` — fayl boshidagi baytlar; kengaytma emas,
 * mazmun tekshiriladi (fayl nomini o‘zgartirib yuborishning oldini oladi).
 */
const TYPES: { ext: string; mime: string; magic: number[][]; label: string }[] = [
  { ext: 'pdf', mime: 'application/pdf', magic: [[0x25, 0x50, 0x44, 0x46]], label: 'PDF' },
  { ext: 'png', mime: 'image/png', magic: [[0x89, 0x50, 0x4e, 0x47]], label: 'PNG' },
  { ext: 'jpg', mime: 'image/jpeg', magic: [[0xff, 0xd8, 0xff]], label: 'JPEG' },
  // DOCX/XLSX — ZIP konteyner (PK\x03\x04)
  { ext: 'docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', magic: [[0x50, 0x4b, 0x03, 0x04]], label: 'Word' },
  { ext: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', magic: [[0x50, 0x4b, 0x03, 0x04]], label: 'Excel' },
];

function detect(buf: Uint8Array, name: string): { ext: string; mime: string; label: string } | null {
  const declared = (name.split('.').pop() || '').toLowerCase();
  for (const t of TYPES) {
    if (!t.magic.some((m) => m.every((b, i) => buf[i] === b))) continue;
    // ZIP konteynerlar: kengaytma docx/xlsx/zip bo‘lsa — mos keladi
    if (t.ext === 'docx' || t.ext === 'xlsx') {
      if (declared === t.ext) return { ext: t.ext, mime: t.mime, label: t.label };
      if (declared === 'docx' || declared === 'xlsx') continue; // boshqa ofis turi
      return { ext: 'zip', mime: 'application/zip', label: 'Arxiv' };
    }
    return { ext: t.ext, mime: t.mime, label: t.label };
  }
  return null;
}

const safeName = (n: string) => path.basename(n).replace(/[^\w.\-() а-яА-Яʻ‘’']+/gi, '_').slice(0, 120);

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ error: 'Avtorizatsiya kerak' }, { status: 401 });

  const rl = rateLimit(`upl:${clientIp(req)}:${acc.id}`, 40, 60_000);
  if (!rl.ok) return NextResponse.json({ error: 'Juda ko‘p yuklash', retryAfter: rl.retryAfter }, { status: 429 });

  const len = Number(req.headers.get('content-length') || 0);
  if (len > MAX_BYTES + 1024) return NextResponse.json({ error: `Fayl hajmi ${MAX_BYTES / 1048576} MB dan oshmasligi kerak` }, { status: 413 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'multipart/form-data kutilgan' }, { status: 400 });
  }
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: '«file» maydoni kerak' }, { status: 400 });
  if (file.size === 0) return NextResponse.json({ error: 'Bo‘sh fayl' }, { status: 422 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: `Fayl hajmi ${MAX_BYTES / 1048576} MB dan oshmasligi kerak` }, { status: 413 });

  const buf = new Uint8Array(await file.arrayBuffer());
  const kind = detect(buf, file.name);
  if (!kind) {
    return NextResponse.json({ error: 'Fayl turi qo‘llanmaydi. Ruxsat: PDF, Word (docx), Excel (xlsx), JPG, PNG.' }, { status: 415 });
  }

  const hash = createHash('sha256').update(buf).digest('hex');
  const dir = path.join(DATA_DIR, 'documents', acc.id);
  const target = path.join(dir, `${hash}.${kind.ext}`);
  let deduped = false;
  try {
    await stat(target);
    deduped = true;
  } catch {
    await mkdir(dir, { recursive: true });
    await writeFile(target, buf);
  }

  void audit({
    accountId: acc.id, actor: acc.user?.email, action: 'document.upload',
    target: `${hash.slice(0, 12)}.${kind.ext}`,
    detail: { name: file.name, bytes: file.size, type: kind.label, deduped },
  });

  return NextResponse.json({
    ok: true,
    id: hash.slice(0, 32),
    fileName: safeName(file.name),
    storedName: `${hash}.${kind.ext}`,
    size: file.size,
    type: kind.label,
    mime: kind.mime,
    sha256: hash,
    deduped,
    url: `/api/documents/${hash.slice(0, 32)}?ext=${kind.ext}`,
    storage: 'local',
    uploadedAt: new Date().toISOString(),
  });
}
