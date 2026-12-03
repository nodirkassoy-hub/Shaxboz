/**
 * ROBOT RENDER — WebGL'siz, software rasterizator
 *
 *   node scripts/render-robot.mjs [state] [chiqish.png]
 *
 * Nega kerak: serverda brauzer/WebGL yo'q, lekin robotning **haqiqiy
 * ko'rinishini** tekshirish zarur. three.js sahna ma'lumotidan (geometriya,
 * material, matritsalar) uchburchaklarni o'zimiz proyeksiya qilamiz va
 * z-buffer bilan PNG ga chizamiz. Bu WebGL renderiga juda yaqin natija beradi
 * (yorug'lik modeli soddaroq, lekin shakl/rang/proporsiya aniq ko'rinadi).
 *
 * Talab: `@napi-rs/canvas` va `jsdom` (dev-only, package.json da emas).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();
const state = process.argv[2] || 'idle';
const out = process.argv[3] || '/tmp/robot.png';

// ESM ichida `require` yo'q — createRequire bilan yuklaymiz
import { createRequire } from 'node:module';
const require_ = createRequire(import.meta.url);
const jsdomPath = path.join(ROOT, 'qa-lab/node_modules/jsdom');
const napiPath = path.join(ROOT, 'node_modules/@napi-rs/canvas');
if (!existsSync(jsdomPath) || !existsSync(napiPath)) {
  console.error('Kerak: qa-lab/node_modules/jsdom va node_modules/@napi-rs/canvas');
  process.exit(2);
}

// Sahna bundle'i
const bundle = path.join(ROOT, '.render/robot3d.cjs');
execFileSync(path.join(ROOT, 'node_modules/.bin/esbuild'), [
  'src/lib/ai/robot3d.ts', '--bundle', '--platform=node', '--format=cjs',
  `--outfile=${bundle}`, '--loader:.ts=ts', '--log-level=error',
]);

const { JSDOM } = require_(jsdomPath);
const { createCanvas } = require_(napiPath);
const dom = new JSDOM('<!doctype html><html><body><canvas id="c"></canvas></body></html>', { pretendToBeVisual: true });
global.window = dom.window; global.document = dom.window.document;

const THREE = require_(path.join(ROOT, 'node_modules/three/build/three.cjs'));
const mod = require_(bundle);

const W = 560, H = 660;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
const img = ctx.createImageData(W, H);
const depth = new Float32Array(W * H).fill(Infinity);

// Fon: radial to'q sariq nur
for (let i = 0; i < W * H; i++) {
  const x = i % W, y = (i / W) | 0;
  const dx = (x - W / 2) / (W / 2), dy = (y - H * 0.44) / (H / 2);
  const g = Math.max(0, 1 - Math.hypot(dx, dy) * 1.15);
  img.data[i * 4] = 8 + g * 54;
  img.data[i * 4 + 1] = 7 + g * 24;
  img.data[i * 4 + 2] = 6 + g * 8;
  img.data[i * 4 + 3] = 255;
}

let sceneRef = null, camRef = null;
const fake = { setClearColor() {}, setPixelRatio() {}, setSize() {}, dispose() {}, render(s, c) { sceneRef = s; camRef = c; } };

const scene = mod.createRobotScene({
  canvas: dom.window.document.getElementById('c'),
  state,
  rendererOverride: fake,
});

setTimeout(() => {
  if (!sceneRef) { console.error('sahna qurilmadi'); process.exit(1); }
  sceneRef.updateMatrixWorld(true);
  const cam = camRef;
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);

  const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const L1 = new THREE.Vector3(0.45, 0.75, 0.55).normalize();
  const L2 = new THREE.Vector3(-0.6, 0.15, 0.5).normalize();

  const meshes = [];
  sceneRef.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });

  let tris = 0, px = 0;
  for (const m of meshes) {
    const geo = m.geometry;
    const pos = geo.attributes.position;
    const nor = geo.attributes.normal;
    if (!pos) continue;
    const idx = geo.index;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;

    let base = [210, 212, 220];
    let isNeon = false;
    if (mat) {
      if (mat.color) base = [mat.color.r, mat.color.g, mat.color.b].map((v) => Math.min(1, v) * 255);
      if (mat.toneMapped === false) { isNeon = true; if (mat.emissive) base = [mat.emissive.r, mat.emissive.g, mat.emissive.b].map((v) => Math.min(1, v) * 255); }
    }

    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    const count = idx ? idx.count : pos.count;
    for (let i = 0; i < count; i += 3) {
      const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
      const pts = [ia, ib, ic].map((k) => {
        const v = new THREE.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)).applyMatrix4(m.matrixWorld);
        const n = nor ? new THREE.Vector3(nor.getX(k), nor.getY(k), nor.getZ(k)).applyMatrix3(nm).normalize() : new THREE.Vector3(0, 1, 0);
        return { v, n, p: v.clone().applyMatrix4(vp) };
      });
      const s = pts.map((q) => ({ x: (q.p.x * 0.5 + 0.5) * W, y: (1 - (q.p.y * 0.5 + 0.5)) * H, z: q.p.z, n: q.n }));
      if (s.some((q) => q.z < -1 || q.z > 1)) continue;
      tris++;

      const avgN = new THREE.Vector3().add(s[0].n).add(s[1].n).add(s[2].n).normalize();
      const d1 = Math.max(0, avgN.dot(L1)), d2 = Math.max(0, avgN.dot(L2));
      // Yuz normali kameraga qarasa — yorqinroq (specular taqlidi)
      const facing = Math.max(0, avgN.dot(new THREE.Vector3(0, 0, 1)));
      const col = isNeon
        ? base.map((c) => Math.min(255, c * 1.25))
        : base.map((c) => Math.min(255, c * (0.34 + d1 * 0.68 + d2 * 0.22 + Math.pow(facing, 8) * 0.35)));

      const A = s[0], B = s[1], C = s[2];
      const minX = Math.max(0, Math.floor(Math.min(A.x, B.x, C.x)));
      const maxX = Math.min(W - 1, Math.ceil(Math.max(A.x, B.x, C.x)));
      const minY = Math.max(0, Math.floor(Math.min(A.y, B.y, C.y)));
      const maxY = Math.min(H - 1, Math.ceil(Math.max(A.y, B.y, C.y)));
      const den = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y);
      if (Math.abs(den) < 1e-9) continue;
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const w1 = ((B.y - C.y) * (x - C.x) + (C.x - B.x) * (y - C.y)) / den;
          const w2 = ((C.y - A.y) * (x - C.x) + (A.x - C.x) * (y - C.y)) / den;
          const w3 = 1 - w1 - w2;
          if (w1 < -1e-6 || w2 < -1e-6 || w3 < -1e-6) continue;
          const z = w1 * A.z + w2 * B.z + w3 * C.z;
          const k = y * W + x;
          if (z >= depth[k]) continue;
          depth[k] = z;
          img.data[k * 4] = col[0]; img.data[k * 4 + 1] = col[1]; img.data[k * 4 + 2] = col[2];
          px++;
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  writeFileSync(out, canvas.toBuffer('image/png'));
  console.log(`holat: ${state} | mesh: ${meshes.length} | uchburchak: ${tris} | piksel: ${px} → ${out}`);
  scene.dispose();
  process.exit(0);
}, 140);
