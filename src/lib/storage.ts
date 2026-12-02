/**
 * ─────────────────────────────────────────────────────────────
 * FAYL SAQLASH — muhitga mos yo‘l
 *
 * Vercel/serverless muhitida ilova papkasi **faqat o‘qish** uchun:
 * `process.cwd()` ichiga yozishga urinish EROFS bilan yiqiladi va
 * foydalanuvchi "hisob yaratildi" deb ko‘rsatib, aslida hech narsa
 * saqlanmaydi. Shu sababli yo‘l muhitga qarab tanlanadi:
 *
 *   DATA_DIR berilgan            → o‘sha papka (volume, o‘z serveringiz)
 *   Vercel, DATA_DIR yo‘q        → `/tmp/.data` (yozsa bo‘ladi, lekin
 *                                  instansiya bilan o‘chadi — faqat vaqtinchalik)
 *   boshqa (lokal, Docker)       → `<cwd>/.data`
 *
 * Doimiy saqlash uchun: `DATABASE_URL` (Postgres) yoki `DATA_DIR` ni
 * doimiy volume'ga qo‘yish. `storageInfo()` UI/diagnostika uchun
 * qaysi rejim ishlayotganini ochiq aytadi.
 * ─────────────────────────────────────────────────────────────
 */
import path from 'node:path';

export const isServerless = () => Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NETLIFY);

export const DATA_DIR = (() => {
  const explicit = process.env.DATA_DIR;
  if (explicit) return explicit;
  if (isServerless()) return path.join('/tmp', '.data');
  return path.join(process.cwd(), '.data');
})();

/** Postgres ulanganmi (hisoblar uchun doimiy saqlash). */
export const hasDatabase = () => Boolean(process.env.DATABASE_URL);

export interface StorageInfo {
  /** `postgres` — hisoblar bazada; `file` — diskda (JSON). */
  driver: 'postgres' | 'file';
  /** Fayllar yoziladigan papka. */
  dir: string;
  /** Serverless muhitda fayllar vaqtinchalik (instansiya bilan o‘chadi). */
  ephemeral: boolean;
  /** Doimiy saqlash uchun nima qilish kerak (bo‘sh bo‘lsa — jiddiy muammo yo‘q). */
  warning: string | null;
  /** Maslahat (muammo emas): DATA_DIR ni doimiy volume'ga qo‘yish tavsiyasi. */
  note: string | null;
}

export function storageInfo(): StorageInfo {
  const driver = hasDatabase() ? 'postgres' : 'file';
  // Vaqtinchalik = serverless + fayl drayveri (instansiya bilan /tmp o‘chadi).
  // Vercel + doimiy volume (DATA_DIR) → vaqtinchalik emas. Faqat /tmp bo‘lsa — ha.
  const ephemeral = driver === 'file' && isServerless() && !process.env.DATA_DIR;
  return {
    driver,
    dir: DATA_DIR,
    ephemeral,
    warning: ephemeral
      ? 'Fayl saqlash VAQTINCHALIK: serverless muhitda /tmp instansiya bilan o‘chadi — hisob, hujjat va dalillar yo‘qoladi. DATABASE_URL (Postgres) yoki doimiy DATA_DIR ulang.'
      : null,
    note: driver === 'file' && !isServerless() && !process.env.DATA_DIR
      ? 'DATA_DIR o‘rnatilmagan — fayllar ilova papkasida (.data). Docker/konteynerda doimiy volume ko‘rsating.'
      : null,
  };
}
