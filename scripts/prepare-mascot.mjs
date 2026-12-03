/**
 * BUXAI MASKOT RASMINI TAYYORLASH (build-vaqtida bir marta)
 *
 *   node scripts/prepare-mascot.mjs <kirish.png> [chiqish.png]
 *
 * Nima qiladi:
 *   1. **Fonni shaffof qiladi** — rasm qora fonga chizilgan, lekin robotning
 *      kontakt soyasi ham qora. Shuning uchun chegara yumshoq (alpha ramp):
 *      fon to‘liq shaffof, robot esa tekis qoladi. Natijada robot istalgan
 *      fonda tiniq turadi va "qora kvadrat" ko‘rinmaydi.
 *   2. **Yengil aniqlashtirish** — kichraytirishda sifat yo‘qolmasligi uchun
 *      LANCZOS bilan 2× kattalashtirib, keyin kerakli o‘lchamga tushiradi
 *      (retina ekranlar uchun yetarli).
 *   3. orig-rasmni saqlaydi (kelajakda qayta ishlash uchun).
 *
 * Chiqish: `public/buxai/robot.png` (matn/robot) — `next/image` bilan
 * ishlatiladi, shuning uchun hajmi optimal bo‘lishi kerak.
 */
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import path from 'node:path';

const require_ = createRequire(import.meta.url);
const { createCanvas, loadImage } = require_(path.join(process.cwd(), 'node_modules/@napi-rs/canvas'));

const src = process.argv[2];
const out = process.argv[3] || 'public/buxai/robot.png';
if (!src || !existsSync(src)) {
  console.error('Ishlatish: node scripts/prepare-mascot.mjs <rasm.png> [chiqish.png]');
  process.exit(2);
}

/**
 * Qora fonni shaffofga aylantiradi ("black matte" usuli).
 *
 * Muammo: rasm toza qora ([0,0,0]) fonga chizilgan, robot esa **oq**. Chet
 * piksellari = alpha*oq + (1-alpha)*qora, ya'ni yorqinlik = alpha * obyekt.
 * Demak chet piksellarining haqiqiy rangi `kuzatilgan / alpha`, alfa esa
 * chetdagi yorqinlikdan tiklanadi (unpremultiply).
 *
 * Robotning o'zida ham qora bo'yoq bor (oyoq kiyimi, bo'g'inlar, yuz ekrani).
 * Ularni fon bilan aralashtirib yubormaslik uchun:
 *   1. Fon faqat **chetlardan flood-fill** bilan topiladi (toza qora, <= 6).
 *   2. Faqat shu fon chegarasidagi **yupqa halqa** (2 px) qayta ishlanadi.
 *   3. Halqadagi piksel uchun "haqiqiy obyekt yorqinligi" eng yaqin **ichki**
 *      pikseldan olinadi. Ichki piksel ham qora bo'lsa (oyoq kiyimi) — alfa
 *      255 qoladi, ya'ni hech qanday sizib chiqish bo'lmaydi.
 */
function removeBlackBackground(ctx, w, h, threshold = 6) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const N = w * h;
  const BG = 1, OBJ = 2;
  const label = new Uint8Array(N);

  const lumAt = (k) => (d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2]) / 3;

  // 1) Chetlardan flood-fill: faqat toza qora fon
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const k = y * w + x;
    if (label[k] || lumAt(k) > threshold) return;
    label[k] = BG;
    stack.push(k);
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const k = stack.pop();
    const x = k % w, y = (k - x) / w;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }

  for (let k = 0; k < N; k++) if (!label[k]) label[k] = OBJ;

  // 2) Fon chegarasidagi yupqa halqani belgilash (2 px)
  const ring = new Uint8Array(N);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (label[k] !== OBJ) continue;
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          if (label[yy * w + xx] === BG) { near = true; break; }
        }
      }
      if (near) ring[k] = 1;
    }
  }

  // 3) Halqadagi har bir piksel uchun eng yaqin ichki (halqa bo'lmagan) piksel yorqinligi
  const innerLum = (x, y) => {
    for (let r = 1; r <= 6; r++) {
      let sum = 0, n = 0;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue; // faqat halqa
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const kk = yy * w + xx;
          if (label[kk] === OBJ && !ring[kk]) { sum += lumAt(kk); n++; }
        }
      }
      if (n) return sum / n;
    }
    return 0;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (label[k] === BG) { d[k * 4 + 3] = 0; continue; }
      if (!ring[k]) continue;
      const lum = lumAt(k);
      const objLum = innerLum(x, y);
      // Ichki piksel ham qorong'i (robot qorasi) yoki yorqinlik juda past —
      // alfa 255 qoladi. Aks holda unpremultiply.
      if (objLum < 45 || lum < 4) { d[k * 4 + 3] = 255; continue; }
      const a = Math.min(1, lum / objLum);
      if (a >= 0.985) { d[k * 4 + 3] = 255; continue; }
      d[k * 4 + 3] = Math.round(a * 255);
      // Rangni tiklash: kuzatilgan = a * rang  →  rang = kuzatilgan / a
      for (let c = 0; c < 3; c++) {
        d[k * 4 + c] = Math.min(255, Math.round(d[k * 4 + c] / Math.max(a, 0.08)));
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Shaffof bo‘sh chetlarni kesadi (alpha bbox + kichik nafas joyi).
 * Natijada robot kadrni to‘liq egallaydi — ekranda kattaroq va tiniqroq
 * ko‘rinadi, `object-fit: contain` esa uni cho‘zmaydi.
 */
function trimTransparent(ctx, w, h, pad = 8) {
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] < 12) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX <= minX) return { x: 0, y: 0, w, h };
  const x = Math.max(0, minX - pad), y = Math.max(0, minY - pad);
  const cw = Math.min(w - x, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - y, maxY - minY + 1 + pad * 2);
  return { x, y, w: cw, h: ch };
}

async function main() {
  const img = await loadImage(src);
  // Native o‘lchamda ishlaymiz — kichraytirish keyin, kesishdan keyin bo‘ladi.
  const w = img.width;
  const h = img.height;

  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // 1) Yuqori sifatli kichraytirish
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  // 2) Fonni shaffof qilish
  removeBlackBackground(ctx, w, h);

  // 3) Bo‘sh chetlarni kesish
  const box = trimTransparent(ctx, w, h);
  const finalCanvas = createCanvas(box.w, box.h);
  const fctx = finalCanvas.getContext('2d');
  fctx.drawImage(canvas, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);

  // 4) Retina uchun yetarli o‘lchamga keltiramiz (robot ~820px keng native)
  const OUT_W = 820;
  let outCanvas = finalCanvas;
  if (box.w > OUT_W) {
    const oh = Math.round((box.h * OUT_W) / box.w);
    outCanvas = createCanvas(OUT_W, oh);
    const octx = outCanvas.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(finalCanvas, 0, 0, OUT_W, oh);
  }

  // 5) Saqlash — PNG (zaxira) + WebP (asosiy, ~10× kichik)
  const buf = outCanvas.toBuffer('image/png');
  const { writeFileSync, mkdirSync, existsSync: ex } = await import('node:fs');
  const { execFileSync } = await import('node:child_process');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, buf);

  const webpOut = out.replace(/\.png$/, '.webp');
  let webpSize = 0;
  try {
    execFileSync('convert', [out, '-strip', '-quality', '88', '-define', 'webp:method=6', webpOut]);
    if (ex(webpOut)) webpSize = (await import('node:fs')).statSync(webpOut).size;
  } catch {
    console.warn('WebP yaratilmadi (ImageMagick yo‘q) — PNG ishlatiladi.');
  }

  // Statistika
  const data = outCanvas.getContext('2d').getImageData(0, 0, outCanvas.width, outCanvas.height).data;
  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] === 0) transparent++;
  const OW = outCanvas.width, OH = outCanvas.height;
  console.log(`${out}: ${OW}x${OH} (nisbat ${(OW / OH).toFixed(4)}), PNG ${(buf.length / 1024).toFixed(0)} KB` +
    (webpSize ? `, WebP ${(webpSize / 1024).toFixed(0)} KB` : '') +
    `, shaffof: ${((transparent / (OW * OH)) * 100).toFixed(1)}%`);
}

await main();
