/**
 * YUKLASH DALILI FOTOSINI O'QISH — faqat egasi (tenant izolyatsiyasi)
 *
 * `id` — sha256 (yoki uning boshlanishi). Fayl faqat joriy hisob papkasidan
 * qidiriladi, shuning uchun boshqa hisobning dalilini ID bilan ham olib
 * bo'lmaydi. Dalil o'zgarmas bo'lgani uchun keshlash uzoq muddatli.
 */
import { NextResponse } from 'next/server';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { loadAccount } from '@/lib/billing/server';

export const dynamic = 'force-dynamic';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), '.data');
const MIME: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ error: 'Avtorizatsiya kerak' }, { status: 401 });

  const { id } = await params;
  if (!/^[a-f0-9]{16,64}$/i.test(id)) return NextResponse.json({ error: 'Noto‘g‘ri ID' }, { status: 400 });

  const dir = path.join(DATA_DIR, 'evidence', acc.id);
  let files: string[];
  try { files = await readdir(dir); } catch { return NextResponse.json({ error: 'Dalil topilmadi' }, { status: 404 }); }

  const name = files.find((f) => f.startsWith(id));
  if (!name) return NextResponse.json({ error: 'Dalil topilmadi' }, { status: 404 });

  const ext = (name.split('.').pop() || '').toLowerCase();
  const mime = MIME[ext];
  if (!mime) return NextResponse.json({ error: 'Fayl turi qo‘llanmaydi' }, { status: 415 });

  let body: Buffer;
  try { body = await readFile(path.join(dir, name)); } catch { return NextResponse.json({ error: 'Faylni o‘qib bo‘lmadi' }, { status: 500 }); }

  return new NextResponse(new Uint8Array(body), {
    headers: {
      'content-type': mime,
      'content-length': String(body.length),
      // Dalil o'zgarmas: hash bo'yicha uzoq kesh
      'cache-control': 'private, max-age=31536000, immutable',
      'content-disposition': 'inline',
      'x-content-type-options': 'nosniff',
    },
  });
}
