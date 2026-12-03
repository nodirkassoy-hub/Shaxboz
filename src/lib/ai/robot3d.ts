/**
 * ─────────────────────────────────────────────────────────────────────
 * BUXAI 3D ROBOT — reference rasmga 1:1 (sof three.js)
 *
 * Oldingi versiyadagi ikkita xato tuzatildi:
 *   1. Ko‘z va og‘iz **yuz ekrani ichiga** joylashgan edi — ekran ularni
 *      to‘sib qo‘yardi (robot "ko‘zsiz" ko‘rinardi). Endi ular ekranning
 *      oldida, alohida guruhda turadi.
 *   2. `metalness` baland edi, lekin muhit xaritasi (envMap) yo‘q edi —
 *      materiallar qorayib, "xira" ko‘rinardi. Endi PMREM generatsiyalangan
 *      studiya muhiti + past metalness: korpus yorqin va silliq.
 *
 * Reference dizayn: kumush-oq korpus, katta qora yaltiroq yuz ekrani,
 * to‘q sariq yoy ko‘zlar, to‘q sariq quloqchin (yonida "B"), ko‘krakda "B",
 * ostida yorug‘lik halqasi, yonida suzuvchi grafik kartalar.
 *
 * Har bir holat (8 ta) ko‘z shakli, rang, bosh harakati va qo‘l ishorasini
 * o‘zgartiradi. Hamma animatsiya `requestAnimationFrame` ichida, `dt` ga
 * bog‘liq (kadr tezligidan qat’i nazar bir xil).
 * ─────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';

export type RobotState3D =
  | 'idle' | 'listening' | 'thinking' | 'speaking'
  | 'happy' | 'surprised' | 'warning' | 'success';

export interface RendererLike {
  setClearColor: (c: number, a?: number) => void;
  setPixelRatio: (n: number) => void;
  setSize: (w: number, h: number, updateStyle?: boolean) => void;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
  dispose: () => void;
  toneMapping?: number;
  toneMappingExposure?: number;
  outputColorSpace?: string;
  shadowMap?: { enabled: boolean };
}

export interface RobotSceneOptions {
  canvas: HTMLCanvasElement;
  state?: RobotState3D;
  lowPower?: boolean;
  onStateChange?: (state: RobotState3D) => void;
  /** Testlar uchun: haqiqiy WebGL o‘rniga soxta renderer. */
  rendererOverride?: RendererLike;
}

export interface RobotScene {
  setState: (s: RobotState3D) => void;
  setAmplitude: (a: number) => void;
  setOnTap: (fn: (() => void) | null) => void;
  resize: () => void;
  dispose: () => void;
  stats: () => { meshes: number; state: RobotState3D; amplitude: number; running: boolean };
}

/** Holat ranglari — to‘q sariq asosiy, xavf qizil, muvaffaqiyat yashil. */
export const STATE_COLORS: Record<RobotState3D, { eye: number; glow: number; mouthOpen: number }> = {
  idle: { eye: 0xff7a18, glow: 0xff7a18, mouthOpen: 0.3 },
  listening: { eye: 0xffb03a, glow: 0xffb03a, mouthOpen: 0.34 },
  thinking: { eye: 0xb08cff, glow: 0x9c7bff, mouthOpen: 0.22 },
  speaking: { eye: 0xff8a1f, glow: 0xff8a1f, mouthOpen: 1 },
  happy: { eye: 0xffb23f, glow: 0xffb23f, mouthOpen: 0.7 },
  surprised: { eye: 0xffe08a, glow: 0xffd166, mouthOpen: 0.85 },
  warning: { eye: 0xff5a34, glow: 0xff4d2e, mouthOpen: 0.45 },
  success: { eye: 0x3ef0a8, glow: 0x2fe0a0, mouthOpen: 0.65 },
};

const raf_: (cb: () => void) => number = (cb) => {
  if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(cb);
  return setTimeout(cb, 16) as unknown as number;
};
const caf_: (id: number) => void = (id) => {
  if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
  else clearTimeout(id as unknown as ReturnType<typeof setTimeout>);
};

/* ─────────────────────── Studiya muhiti ─────────────────────── */
/**
 * EnvMap bo‘lmasa metall materiallar qora ko‘rinadi. PMREM bilan oddiy
 * gradient xonadan aks ettirish xaritasi yasaymiz — tashqi fayl kerak emas.
 */
function studioEnvironment(renderer: RendererLike): THREE.Texture | null {
  const r = renderer as unknown as THREE.WebGLRenderer;
  if (typeof r.getRenderTarget !== 'function') return null; // soxta renderer (test)
  try {
    const envScene = new THREE.Scene();
    // Yorug‘ devorlar (yuqori va yon) — silliq oq-yumshoq aks
    const mat = (c: number, i: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) });
    const box = new THREE.BoxGeometry(12, 8, 12);
    const room = new THREE.Mesh(box, mat(0xffffff, 0.32));
    room.material.side = THREE.BackSide;
    envScene.add(room);
    const light = (x: number, y: number, z: number, c: number, i: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.4), mat(c, i));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };
    light(0, 3.4, 0, 0xfff2e2, 3.2);   // yuqoridan yumshoq oq
    light(-3.4, 1.2, 2.4, 0xff9a3c, 2.0); // chapdan to‘q sariq
    light(3.6, 0.6, -2.0, 0xff6a1a, 1.4);  // o‘ngdan issiq
    light(0, -3.2, 0, 0x141414, 1.0);   // pastdan qorong‘i

    const pmrem = new THREE.PMREMGenerator(r);
    const tex = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
    envScene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      (mesh.material as THREE.Material | undefined)?.dispose?.();
    });
    return tex;
  } catch {
    return null;
  }
}

/* ─────────────────────── Materiallar ─────────────────────── */

/** Korpus: yorqin, silliq, ozgina metall — muhit aks etadi. */
const shellMat = (c = 0xf7f8fb) => new THREE.MeshStandardMaterial({
  color: c, roughness: 0.22, metalness: 0.35, envMapIntensity: 1.1,
});

/** Qora yaltiroq yuz ekrani. */
const screenMat = () => new THREE.MeshPhysicalMaterial({
  color: 0x0a0a0d, roughness: 0.06, metalness: 0.2,
  clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6,
});

/** To‘q sariq yorug‘lik (ko‘z, og‘iz, nishon) — HDR, tone-mappingdan tashqari. */
const neon = (color: number, boost = 1) => new THREE.MeshStandardMaterial({
  color: new THREE.Color(color).multiplyScalar(1),
  emissive: new THREE.Color(color).multiplyScalar(2.6 * boost),
  emissiveIntensity: 1, roughness: 0.4, metalness: 0,
  toneMapped: false,
});

/** Ko‘z shakli — reference: katta to‘q sariq yoylar (jilmayish ko‘zlari). */
function eyeGeo(state: RobotState3D): THREE.BufferGeometry {
  switch (state) {
    case 'thinking':
    case 'warning':
      // Tor, e’tiborli ko‘z — qisilgan yoy
      return new THREE.TorusGeometry(0.072, 0.023, 14, 32, Math.PI * 0.9);
    case 'surprised':
      return new THREE.SphereGeometry(0.064, 30, 24);
    default:
      // idle/listening/speaking/happy/success — reference yoy
      return new THREE.TorusGeometry(0.092, 0.031, 16, 40, Math.PI);
  }
}

/* ─────────────────────── Sahna ─────────────────────── */

export function createRobotScene(opts: RobotSceneOptions): RobotScene {
  const { canvas, lowPower = false, onStateChange } = opts;
  let state: RobotState3D = opts.state ?? 'idle';
  let amplitude = 0;
  let targetAmp = 0;
  let running = true;
  let disposed = false;
  let onTap: (() => void) | null = null;

  const renderer: RendererLike = opts.rendererOverride ?? new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: true,
    powerPreference: lowPower ? 'low-power' : 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Tiniqlik: piksel nisbati qurilma nisbatidan past bo'lmasin.
  // Telefon (lowPower) 2.0 gacha, desktop 2.5 gacha — qirralar silliq chiqadi.
  const dpr = () => {
    const device = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    return Math.min(lowPower ? 2.0 : 2.5, Math.max(lowPower ? 1.5 : 2, device));
  };

  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer);
  if (env) scene.environment = env;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0.22, 4.1);
  camera.lookAt(0, 0.12, 0);

  /* ── Yorug‘lik: reference — yorqin oq yuqoridan + issiq yon ── */
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a0d05, 1.15));

  const key = new THREE.DirectionalLight(0xfff6ec, 3.0);
  key.position.set(2.2, 3.2, 3.0);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xff8a2b, 3.2);
  rim.position.set(-2.8, 1.4, -1.8);
  scene.add(rim);

  const rim2 = new THREE.DirectionalLight(0xffb066, 1.6);
  rim2.position.set(2.6, -0.4, -2.2);
  scene.add(rim2);

  const fill = new THREE.PointLight(0xfff0e0, 6, 8);
  fill.position.set(0, 1.4, 2.6);
  scene.add(fill);

  const stateLight = new THREE.PointLight(0xff7a18, 3.2, 7);
  stateLight.position.set(0, -1.1, 1.3);
  scene.add(stateLight);

  /* ── Robot guruhi ── */
  const robot = new THREE.Group();
  robot.position.y = -0.1;
  scene.add(robot);

  /* ── BOSH ── */
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.66, 0);
  robot.add(headGroup);

  // Bosh: keng sfera (reference: katta yumaloq bosh)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, lowPower ? 44 : 72, lowPower ? 32 : 56), shellMat());
  head.scale.set(1.08, 1.0, 0.96);
  headGroup.add(head);

  // Yuz ekrani — bosh old qismidagi qora "shisha", biroz chiqib turadi
  const faceScreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.455, lowPower ? 40 : 64, lowPower ? 30 : 50, 0, Math.PI * 2, 0, Math.PI * 0.66),
    screenMat(),
  );
  faceScreen.position.set(0, -0.02, 0.10);
  faceScreen.scale.set(1.0, 1.04, 1.0);
  faceScreen.rotation.x = 0.06;
  headGroup.add(faceScreen);

  /**
   * KO‘Z VA OG‘IZ — ekranning OLDIDA, alohida guruh.
   * (Oldingi xato: ular ekran ichida qolib, ko‘rinmasdi.)
   */
  const faceGroup = new THREE.Group();
  // Ekran yuzasi ~0.55 da tugaydi → ko‘zlar undan 0.09 oldinda turadi
  faceGroup.position.set(0, 0.05, 0.63);
  headGroup.add(faceGroup);

  const eyeMat = neon(state === 'thinking' || state === 'warning' ? STATE_COLORS[state].eye : STATE_COLORS[state].eye);
  const eyeL = new THREE.Group();
  const eyeR = new THREE.Group();
  // Reference: ko‘zlar katta, yuzning yuqori yarmida
  eyeL.position.set(-0.15, 0.052, 0);
  eyeR.position.set(0.15, 0.052, 0);
  faceGroup.add(eyeL, eyeR);

  let eyeMeshL = new THREE.Mesh(eyeGeo(state), eyeMat);
  let eyeMeshR = new THREE.Mesh(eyeGeo(state), eyeMat);
  eyeL.add(eyeMeshL);
  eyeR.add(eyeMeshR);
  // Yoy pastga qaragan bo‘lishi kerak (jilmayish) — 180° burilish
  /**
   * TorusGeometry(…, Math.PI) yoyi 0°→180° = pastki yarim halqa (∪).
   * Jilmayish ko‘zi uchun teskari (∩) kerak — shuning uchun 180° buriladi.
   * `surprised`da ko‘z shar bo‘ladi (burilish kerak emas).
   */
  const applyEyeRotation = (s: RobotState3D) => {
    // TorusGeometry yoyi 0→π yuqori yarim halqa (∩) beradi — bu jilmayish ko'zi.
    const arc = s !== 'surprised';
    eyeL.rotation.z = 0;
    eyeR.rotation.z = 0;
    // warning: ko‘zlar qiyshiq (xavotirli nigoh)
    if (s === 'warning' && arc) { eyeL.rotation.z = -0.3; eyeR.rotation.z = 0.3; }
  };
  applyEyeRotation(state);

  // Og‘iz — mayda yoy, gapirganda ochiladi
  const mouthMat = neon(STATE_COLORS[state].eye);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.024, 14, 32, Math.PI), mouthMat);
  mouth.position.set(0, -0.15, 0.005);
  mouth.rotation.z = Math.PI;
  faceGroup.add(mouth);

  const buildEyes = (s: RobotState3D) => {
    const c = STATE_COLORS[s].eye;
    eyeMeshL.geometry.dispose();
    eyeMeshR.geometry.dispose();
    const g1 = eyeGeo(s);
    const g2 = eyeGeo(s);
    eyeMeshL.geometry = g1;
    eyeMeshR.geometry = g2;
    // Deyarli barcha holatlarda yoy (reference uslubi), faqat surprised sharsimon
    const sc = s === 'surprised' ? 1 : 1;
    eyeMeshL.scale.setScalar(sc);
    eyeMeshR.scale.setScalar(sc);
    eyeMat.color.set(new THREE.Color(c).multiplyScalar(1));
    eyeMat.emissive.set(new THREE.Color(c).multiplyScalar(2.6));
    mouthMat.color.set(new THREE.Color(c));
    mouthMat.emissive.set(new THREE.Color(c).multiplyScalar(2.2));
    applyEyeRotation(s);
    eyeMeshL.userData.baseY = 1;
    eyeMeshR.userData.baseY = 1;
  };

  /* ── QULOQCHIN (reference: katta, ko‘zga tashlanadigan) ── */
  const phones = new THREE.Group();
  headGroup.add(phones);

  // Tepa halqa (boshni o‘rab turadi)
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.53, 0.042, 12, lowPower ? 28 : 48, Math.PI * 0.82),
    new THREE.MeshStandardMaterial({ color: 0x2b2c33, roughness: 0.35, metalness: 0.55, envMapIntensity: 0.9 }),
  );
  band.rotation.z = Math.PI * 0.09;
  band.position.set(0, 0.04, -0.06);
  phones.add(band);

  // Yon panellar (kubok) — qora, ichida to‘q sariq "B"
  const cupGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.11, lowPower ? 22 : 40);
  const cupMat = new THREE.MeshStandardMaterial({ color: 0x1a1b20, roughness: 0.4, metalness: 0.5, envMapIntensity: 0.8 });
  for (const side of [-1, 1] as const) {
    const cup = new THREE.Mesh(cupGeo, cupMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.52, -0.01, 0.02);
    phones.add(cup);

    // To‘q sariq halqa — yon panel cheti
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 10, 30), neon(0xff7a18, 0.9));
    ring.position.set(side * 0.578, -0.01, 0.02);
    ring.rotation.y = Math.PI / 2;
    phones.add(ring);

    // "B" nishoni — yon panel markazida
    const bGroup = new THREE.Group();
    const bMat = neon(0xff8a1f, 1.0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.1, 0.022), bMat);
    bGroup.add(bar);
    const arcTop = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.014, 8, 16, Math.PI), bMat);
    arcTop.position.set(0.008, 0.042, 0); arcTop.rotation.z = -Math.PI / 2;
    bGroup.add(arcTop);
    const arcBot = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.014, 8, 16, Math.PI), bMat);
    arcBot.position.set(0.008, -0.036, 0); arcBot.rotation.z = Math.PI / 2;
    bGroup.add(arcBot);
    bGroup.position.set(side * 0.612, 0.0, 0.02);
    bGroup.rotation.y = Math.PI / 2;
    phones.add(bGroup);
  }

  /* ── TANA (reference: qisqa, keng, konus) ── */
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.44, 0.6, lowPower ? 26 : 44, 1),
    shellMat(0xf2f4f8),
  );
  body.position.set(0, -0.06, 0);
  robot.add(body);

  // Ko‘krak paneli — qora oval + to‘q sariq "B"
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, lowPower ? 22 : 36, lowPower ? 18 : 28), screenMat());
  chest.scale.set(1.3, 1.0, 0.5);
  chest.position.set(0, -0.04, 0.33);
  robot.add(chest);

  const chestLogo = new THREE.Group();
  const clMat = neon(0xff7a18, 1.0);
  // Ko‘krak belgisi: ikki yoydan yasalgan "B" (reference: to‘q sariq nishon)
  const clRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 28), clMat);
  chestLogo.add(clRing);
  const clBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, 0.018), clMat);
  clBar.position.set(-0.018, 0, 0);
  chestLogo.add(clBar);
  const clA = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.011, 6, 16, Math.PI), clMat);
  clA.position.set(0.0, 0.028, 0.001); clA.rotation.z = -Math.PI / 2;
  chestLogo.add(clA);
  const clB = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 6, 16, Math.PI), clMat);
  clB.position.set(0.0, -0.026, 0.001); clB.rotation.z = -Math.PI / 2;
  chestLogo.add(clB);
  chestLogo.position.set(0, -0.04, 0.42);
  robot.add(chestLogo);

  /* ── QO‘LLAR ── */
  const armMat = shellMat(0xe4e9f2);
  const jointMat = new THREE.MeshStandardMaterial({ color: 0x22232a, roughness: 0.4, metalness: 0.5, envMapIntensity: 0.9 });

  function buildArm(side: -1 | 1) {
    const g = new THREE.Group();
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), jointMat);
    g.add(shoulder);

    const upper = new THREE.Group();
    const um = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.17, 6, 14), armMat);
    um.position.y = -0.13;
    upper.add(um);
    upper.rotation.z = side * 0.55;
    g.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.07, -0.28, 0);
    const fm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.15, 6, 14), armMat);
    fm.position.y = -0.11;
    elbow.add(fm);
    elbow.rotation.z = side * 0.42;
    upper.add(elbow);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), armMat);
    palm.scale.set(1, 0.85, 0.85);
    palm.position.y = -0.225;
    elbow.add(palm);
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.045, 4, 8), armMat);
      f.position.set((i - 1) * 0.036, -0.28, 0.012);
      elbow.add(f);
    }
    g.position.set(side * 0.365, 0.03, 0.16);
    robot.add(g);
    return { group: g, upper, elbow };
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  /* ── POYDEVOR: yorug‘lik halqalari ── */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff7a18, transparent: true, opacity: 0.85 });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, lowPower ? 36 : 72), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = -0.56;
  robot.add(baseRing);

  const baseRing2 = new THREE.Mesh(
    new THREE.RingGeometry(0.44, 0.49, lowPower ? 32 : 64),
    new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.55 }),
  );
  baseRing2.rotation.x = -Math.PI / 2;
  baseRing2.position.y = -0.555;
  robot.add(baseRing2);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, lowPower ? 32 : 64),
    new THREE.MeshBasicMaterial({ color: 0xff7a18, transparent: true, opacity: 0.12 }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = -0.558;
  robot.add(disc);

  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.78, 0.83, lowPower ? 32 : 64),
    new THREE.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0.3 }),
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = -0.57;
  robot.add(pulseRing);

  /* ── SUZUVCHI GRAFIK KARTALAR (reference: robot yonida) ── */
  const hud = new THREE.Group();
  robot.add(hud);
  const hudMat = neon(0xff8a1f, 0.7);
  // Chap tomonda ustunlar
  const barsGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const h = 0.12 + i * 0.08;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, 0.045), hudMat);
    b.position.set(-0.62 + i * 0.055, 0.62 + h / 2 - 0.14, -0.25);
    barsGroup.add(b);
  }
  hud.add(barsGroup);
  // O‘ng tomonda kichik chiziq
  const trend = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 24, Math.PI * 0.7), hudMat);
  trend.position.set(0.68, 0.5, -0.3);
  trend.rotation.z = -0.4;
  hud.add(trend);

  /* ── Yumshoq nur (sprite) — reference'dagi porlash effekti ── */
  function glowTexture(inner: string, outer: string): THREE.Texture | null {
    try {
      const size = 128;
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      const c = cv.getContext('2d');
      if (!c) return null;
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, inner);
      g.addColorStop(0.45, outer);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    } catch { return null; }
  }

  const faceGlowTex = glowTexture('rgba(255,150,60,.55)', 'rgba(255,120,20,.18)');
  const faceGlow = faceGlowTex
    ? new THREE.Sprite(new THREE.SpriteMaterial({ map: faceGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.75 }))
    : null;
  if (faceGlow) { faceGlow.scale.set(1.5, 1.5, 1); faceGlow.position.set(0, 0.02, 0.42); headGroup.add(faceGlow); }

  const baseGlowTex = glowTexture('rgba(255,140,40,.7)', 'rgba(255,100,20,.25)');
  const baseGlow = baseGlowTex
    ? new THREE.Sprite(new THREE.SpriteMaterial({ map: baseGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }))
    : null;
  if (baseGlow) { baseGlow.scale.set(2.4, 1.0, 1); baseGlow.position.set(0, -0.5, 0.1); robot.add(baseGlow); }

  /* ── Holat ── */
  function setState(s: RobotState3D) {
    if (s === state) return;
    state = s;
    buildEyes(s);
    const c = STATE_COLORS[s];
    stateLight.color.set(c.glow);
    if (faceGlow) (faceGlow.material as THREE.SpriteMaterial).color.set(c.glow);
    if (baseGlow) (baseGlow.material as THREE.SpriteMaterial).color.set(c.glow);
    (baseRing.material as THREE.MeshBasicMaterial).color.set(c.glow);
    (baseRing2.material as THREE.MeshBasicMaterial).color.set(c.glow);
    (pulseRing.material as THREE.MeshBasicMaterial).color.set(c.glow);
    onStateChange?.(s);
  }

  /* ── Animatsiya ── */
  let elapsed = 0;
  let lastTs = 0;
  let raf = 0;
  let blinkT = 1.8;
  let blinkPhase = 0;

  function tick() {
    if (!running || disposed) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = lastTs ? Math.min(0.06, Math.max(0.001, (now - lastTs) / 1000)) : 0.016;
    lastTs = now;
    elapsed += dt;
    const t = elapsed;

    amplitude += (targetAmp - amplitude) * 0.2;

    const isSpeak = state === 'speaking';
    const isListen = state === 'listening';
    const col = STATE_COLORS[state];

    // Nafas — butun tana sekin ko‘tariladi (tirik tuyuladi)
    const breath = Math.sin(t * 1.25) * 0.022;
    robot.position.y = -0.1 + breath * 0.55;
    headGroup.position.y = 0.66 + breath * 0.75;
    body.position.y = -0.06 + breath * 0.5;

    // Bosh harakati — holatga mos
    const targetZ = isListen ? Math.sin(t * 1.5) * 0.09
      : state === 'thinking' ? 0.13 + Math.sin(t * 0.85) * 0.05
        : isSpeak ? Math.sin(t * 2.3) * 0.045
          : state === 'happy' || state === 'success' ? Math.sin(t * 1.1) * 0.07
            : Math.sin(t * 0.65) * 0.045;
    const targetX = state === 'surprised' ? -0.12 : state === 'thinking' ? 0.07 : Math.sin(t * 0.5) * 0.035;
    const targetY = isListen ? Math.sin(t * 0.75) * 0.16 : Math.sin(t * 0.4) * 0.07;
    headGroup.rotation.z += (targetZ - headGroup.rotation.z) * 0.055;
    headGroup.rotation.x += (targetX - headGroup.rotation.x) * 0.05;
    headGroup.rotation.y += (targetY - headGroup.rotation.y) * 0.05;

    // Ko‘z pirpiratish
    if (state !== 'happy' && state !== 'success' && state !== 'thinking') {
      blinkT -= dt;
      if (blinkPhase === 0 && blinkT <= 0) { blinkPhase = 1; blinkT = 0.07; }
      else if (blinkPhase === 1 && blinkT <= 0) { blinkPhase = 2; blinkT = 0.05; }
      else if (blinkPhase === 2 && blinkT <= 0) { blinkPhase = 0; blinkT = 2.4 + Math.random() * 3.2; }
    }
    const open = blinkPhase === 1 ? 0.06 : blinkPhase === 2 ? 0.5 : 1;
    eyeMeshL.scale.y = eyeMeshR.scale.y = open;

    // Og‘iz — amplitudaga mos (gapirganda "gapirgandek" ochiladi)
    const openBase = isSpeak ? 0.55 + amplitude * 1.7 : col.mouthOpen;
    const wobble = isSpeak ? (0.75 + Math.abs(Math.sin(t * 13)) * 0.55) : 1;
    const mTarget = 0.35 + openBase * wobble;
    mouth.scale.y += (Math.max(0.05, mTarget) - mouth.scale.y) * 0.3;
    mouth.scale.x = 1 + (isSpeak ? amplitude * 0.3 : 0);
    mouthMat.emissiveIntensity = 0.95 + amplitude * 0.5;
    eyeMat.emissiveIntensity = 0.95 + amplitude * 0.45;

    // Qo‘llar
    const swing = isSpeak ? Math.sin(t * 3.0) * 0.09 : Math.sin(t * 1.0) * 0.04;
    armL.upper.rotation.z = 0.55 + swing;
    armR.upper.rotation.z = -0.55 - swing;
    // Reference: chap qo‘l yuqoriga ishora qiladi (listening/speaking)
    const raise = isListen ? -0.85 : state === 'thinking' ? -0.35 : isSpeak ? -0.55 : 0;
    armR.upper.rotation.x += (raise - armR.upper.rotation.x) * 0.06;
    armL.upper.rotation.x += ((isSpeak ? -0.3 : 0) - armL.upper.rotation.x) * 0.05;

    // Halqalar
    const p = 1 + (0.015 + amplitude * 0.08) * Math.sin(t * (isSpeak ? 6.0 : 2.2));
    baseRing.scale.setScalar(p);
    baseRing2.scale.setScalar(1 + Math.sin(t * 1.6) * 0.012);
    const cycle = (t * 0.32) % 1;
    pulseRing.scale.setScalar(1 + cycle * 0.45);
    (pulseRing.material as THREE.MeshBasicMaterial).opacity = 0.34 * (1 - cycle);
    stateLight.intensity = 2.6 + amplitude * 2.4 + Math.sin(t * 2.2) * 0.3;
    // Nur nafas oladi — robot "tirik" tuyuladi
    if (faceGlow) {
      const s1 = 1.45 + amplitude * 0.45 + Math.sin(t * 2.4) * 0.05;
      faceGlow.scale.set(s1, s1 * 0.98, 1);
      (faceGlow.material as THREE.SpriteMaterial).opacity = 0.6 + amplitude * 0.3 + Math.sin(t * 2) * 0.06;
    }
    if (baseGlow) {
      const s2 = 2.3 + amplitude * 0.5 + Math.sin(t * 1.8) * 0.08;
      baseGlow.scale.set(s2, s2 * 0.42, 1);
      (baseGlow.material as THREE.SpriteMaterial).opacity = 0.7 + amplitude * 0.25;
    }

    // HUD kartalar sekin suzadi
    barsGroup.position.y = Math.sin(t * 0.9) * 0.035;
    trend.position.y = 0.5 + Math.sin(t * 0.9 + 1.2) * 0.035;
    hud.rotation.y = Math.sin(t * 0.35) * 0.06;

    renderer.render(scene, camera);
    raf = raf_(tick);
  }

  /* ── O‘lcham ── */
  function resize() {
    const parent = canvas.parentElement;
    const w = Math.max(1, parent?.clientWidth || canvas.clientWidth || 360);
    const h = Math.max(1, parent?.clientHeight || canvas.clientHeight || Math.round(w * 1.12));
    renderer.setPixelRatio(dpr());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const zoomOut = camera.aspect < 1 ? 1 + (1 - camera.aspect) * 0.4 : 1;
    camera.position.z = 4.1 * zoomOut;
    camera.position.y = 0.22 + (zoomOut - 1) * 0.18;
    camera.updateProjectionMatrix();
  }
  resize();

  /* ── Bosish ── */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function onPointerDown(ev: PointerEvent) {
    if (!onTap) return;
    const r = canvas.getBoundingClientRect();
    ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    if (ray.intersectObject(robot, true).length) onTap();
  }
  canvas.addEventListener('pointerdown', onPointerDown);

  function onContextLost(ev: Event) { ev.preventDefault(); running = false; }
  function onContextRestored() { if (!disposed) { running = true; lastTs = 0; raf = raf_(tick); } }
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);

  function onVisibility() {
    if (document.hidden) { running = false; caf_(raf); }
    else if (!disposed && !running) { running = true; lastTs = 0; raf = raf_(tick); }
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);

  let meshCount = 0;
  robot.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshCount++; });

  raf = raf_(tick);

  return {
    setState,
    setAmplitude(a: number) { targetAmp = Math.max(0, Math.min(1, a)); },
    setOnTap(fn) { onTap = fn; },
    resize,
    dispose() {
      disposed = true;
      running = false;
      caf_(raf);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      faceGlowTex?.dispose();
      baseGlowTex?.dispose();
      env?.dispose();
      renderer.dispose();
    },
    stats: () => ({ meshes: meshCount, state, amplitude, running: running && !disposed }),
  };
}
