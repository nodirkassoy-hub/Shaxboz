/**
 * YUKLASH DALILI — SERVERGA YUKLASH YORDAMCHISI
 *
 * Foto brauzerda kichraytiriladi, so'ng serverga yuboriladi. Server javob
 * bersa `url` (o'zgarmas manzil) buyurtma daliliga yoziladi; javob bermasa
 * foto lokal (`dataUrl`) sifatida saqlanadi va foydalanuvchiga sabab
 * ko'rsatiladi — dalil jimgina yo'qolmaydi.
 *
 * Demo rejim (hisobsiz) ham ishlaydi: 401 kelsa lokal rejimga o'tamiz va
 * buni UI'da "faqat shu qurilmada" deb ochiq yozamiz.
 */

export interface UploadedPhoto {
  url?: string;
  sha256?: string;
  storage: 'stored' | 'local';
  storageError?: string;
}

/** Bitta fotoni serverga yuklash. Hech qachon throw qilmaydi — natija qaytaradi. */
export async function uploadEvidencePhoto(opts: {
  blob: Blob;
  name: string;
  orderNo: string;
  source: 'camera' | 'file';
}): Promise<UploadedPhoto> {
  const fd = new FormData();
  fd.append('file', new File([opts.blob], opts.name, { type: opts.blob.type || 'image/jpeg' }));
  fd.append('orderNo', opts.orderNo);
  fd.append('source', opts.source);
  try {
    const res = await fetch('/api/evidence/upload', { method: 'POST', body: fd });
    const json = (await res.json().catch(() => ({}))) as { url?: string; sha256?: string; error?: string; storage?: string };
    if (!res.ok) {
      const reason = res.status === 401
        ? 'Hisobga kirilmagan — foto faqat shu qurilmada saqlanadi'
        : json.error || `Server javobi: HTTP ${res.status}`;
      return { storage: 'local', storageError: reason };
    }
    if (!json.url) return { storage: 'local', storageError: 'Server manzil qaytarmadi' };
    return { url: json.url, sha256: json.sha256, storage: 'stored' };
  } catch (e) {
    return { storage: 'local', storageError: `Tarmoq xatosi: ${e instanceof Error ? e.message : 'noma’lum'}` };
  }
}

/** Data URL → Blob (brauzerda kichraytirilgan rasmni yuklash uchun). */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(',');
  const mime = /:(.*?);/.exec(head)?.[1] || 'image/jpeg';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}
