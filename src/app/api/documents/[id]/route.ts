/**
 * HUJJAT FAYLINI YUKLAB OLISH — faqat egasi (tenant izolyatsiyasi)
 *
 * `id` — fayl sha256'ining birinchi 32 belgisi. Hisob papkasi bo‘yicha
 * qidiriladi, shuning uchun boshqa hisobning faylini ID orqali ham olib
 * bo‘lmaydi. Javob `Content-Disposition: attachment` bilan keladi.
 */
import { NextResponse } from 'next/server';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { loadAccount } from '@/lib/billing/server';

export const dynamic = 'force-dynamic';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), '.data');
const MIME: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  zip: 'application/zip',
};

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const acc = await loadAccount(req);
  if (!acc) return NextResponse.json({ error: 'Avtorizatsiya kerak' }, { status: 401 });

  const { id } = await params;
  if (!/^[a-f0-9]{16,64}$/i.test(id)) return NextResponse.json({ error: 'Noto‘g‘ri ID' }, { status: 400 });

  const dir = path.join(DATA_DIR, 'documents', acc.id);
  let files: string[];
  try {
    files = await readdir(dir);
  } catch {
    return NextResponse.json({ error: 'Fayl topilmadi' }, { status: 404 });
  }
  const name = files.find((f) => f.startsWith(id));
  if (!name) return NextResponse.json({ error: 'Fayl topilmadi' }, { status: 404 });

  const ext = name.split('.').pop() || '';
  const nameQ = new URL(req.url).searchParams.get('name');
  const download = new URL(req.url).searchParams.get('download') === '1';
  try {
    const buf = await readFile(path.join(dir, name));
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        'content-type': MIME[ext] || 'application/octet-stream',
        'content-length': String(buf.length),
        'content-disposition': `${download ? 'attachment' : 'inline'}; filename="${(nameQ || name).replace(/["\\]/g, '')}"`,
        'cache-control': 'private, max-age=300',
        // Yuklangan fayl hech qachon HTML sifatida bajarilmasin
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
      },
    });
  } catch {
    return NextResponse.json({ error: 'Faylni o‘qib bo‘lmadi' }, { status: 500 });
  }
}
