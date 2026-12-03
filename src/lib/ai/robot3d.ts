/**
 * ─────────────────────────────────────────────────────────────────────
 * BUXAI 3D ROBOT — sof three.js (React Three Fiber'siz)
 *
 * Nega R3F emas: robot — butun ilovadagi yagona 3D sahna. R3F + drei
 * ~600 KB qo‘shadi va o‘z render-loop/kontekst qatlamini olib keladi.
 * Bu yerda to‘g‘ridan-to‘g‘ri three ishlatiladi: to‘liq nazorat, kichik
 * bundle, va **kontekst yo‘qolishiga** (mobil brauzerlar sahifani fonda
 * qoldirganda WebGL kontekstini yo‘qotadi) o‘zimiz javob beramiz.
 *
 * Reference dizayn: kumush-oq korpus, katta qora yaltiroq yuz ekrani,
 * to‘q sariq ko‘zlar, to‘q sariq quloqchin (yonida "B" nishoni),
 * ko‘krakda "B", ostida yorug‘lik halqasi.
 *
 * Hamma narsa `state` va `amplitude`dan boshqariladi:
 *   idle       — sekin nafas, ko‘z pirpiratish, boshning mayin harakati
 *   listening  — bosh savol beruvchiga buriladi, ko‘zlar katta
 *   thinking   — ko‘zlar tor, bosh yon tomonga, "o‘ylash" halqasi
 *   speaking   — og‘iz amplituda bilan ochiladi, bosh ritmda
 *   happy      — ko‘zlar yoy shaklida (jilmayish)
 *   surprised  — ko‘zlar katta, bosh orqaga
 *   warning    — ko‘zlar qiya, qizil-ro‘qish ohang
 *   success    — yoy ko‘zlar + yashilroq yorug‘lik
 * ─────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';

export type RobotState3D =
  | 'idle' | 'listening' | 'thinking' | 'speaking'
  | 'happy' | 'surprised' | 'warning' | 'success';

/** Renderer interfeysi — testlarda soxta renderer berish uchun. */
export interface RendererLike {
  setClearColor: (c: number, a?: number) => void;
  setPixelRatio: (n: number) => void;
  setSize: (w: number, h: number, updateStyle?: boolean) => void;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
  dispose: () => void;
  toneMapping?: number;
  toneMappingExposure?: number;
  outputColorSpace?: string;
}

export interface RobotSceneOptions {
  canvas: HTMLCanvasElement;
  /** Faqat testlar uchun: haqiqiy WebGL o‘rniga soxta renderer. */
  rendererOverride?: RendererLike;
  /** Boshlang‘ich holat. */
  state?: RobotState3D;
  /** Past sifat rejimi (telefonlar uchun). */
  lowPower?: boolean;
  /** Holat o‘zgarganda chaqiriladi (masalan, qo‘lni ko‘tarish animatsiyasi). */
  onStateChange?: (state: RobotState3D) => void;
}

export interface RobotScene {
  setState: (s: RobotState3D) => void;
  /** 0..1 — gapirish/mikrofon balandligi (og‘iz va halqa javob beradi). */
  setAmplitude: (a: number) => void;
  /** Robot ustiga bosilganda (mikrofon) — ixtiyoriy. */
  setOnTap: (fn: (() => void) | null) => void;
  resize: () => void;
  dispose: () => void;
  /** Diagnostika: nima chizilganini sanash (testlar uchun). */
  stats: () => { meshes: number; state: RobotState3D; amplitude: number; running: boolean };
}

/** Holatga mos ranglar — ko‘z, og‘iz va yorug‘lik. */
export const STATE_COLORS: Record<RobotState3D, { eye: number; glow: number; mouthOpen: number }> = {
  idle: { eye: 0xff7a18, glow: 0xff7a18, mouthOpen: 0.12 },
  listening: { eye: 0xffb03a, glow: 0xffb03a, mouthOpen: 0.16 },
  thinking: { eye: 0xb08cff, glow: 0x9c7bff, mouthOpen: 0.08 },
  speaking: { eye: 0xff8a1f, glow: 0xff8a1f, mouthOpen: 1 },
  happy: { eye: 0xffb23f, glow: 0xffb23f, mouthOpen: 0.55 },
  surprised: { eye: 0xffe08a, glow: 0xffd166, mouthOpen: 0.75 },
  warning: { eye: 0xff5a34, glow: 0xff4d2e, mouthOpen: 0.3 },
  success: { eye: 0x3ef0a8, glow: 0x2fe0a0, mouthOpen: 0.5 },
};

/* ─────────────────────────── Materiallar ─────────────────────────── */

function shellMaterial(color: number, rough = 0.32, metal = 0.55) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}

/** Yuz ekrani: qora yaltiroq shisha, ozgina aks etish. */
function screenMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x07070a, roughness: 0.08, metalness: 0.15,
    clearcoat: 1, clearcoatRoughness: 0.06, reflectivity: 0.6,
  });
}

/** Yorug‘lik materiali (ko‘z, og‘iz, nishon) — HDR rang bilan porlaydi. */
function neonMaterial(color: number, intensity = 2.4) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(intensity),
    emissive: new THREE.Color(color).multiplyScalar(intensity * 0.75),
    emissiveIntensity: 1, roughness: 0.35, metalness: 0.1, toneMapped: false,
  });
}

/** Ko‘z shakli — holatga qarab geometriya almashadi (yumaloq / yoy / tor). */
function eyeGeometry(state: RobotState3D): { geo: THREE.BufferGeometry; scale: [number, number] } {
  switch (state) {
    case 'happy':
    case 'success': {
      // Jilmayish: yarim halqa (yoy) — pastga qaragan
      const g = new THREE.TorusGeometry(0.088, 0.028, 10, 26, Math.PI);
      return { geo: g, scale: [1, 1] };
    }
    case 'thinking':
      return { geo: new THREE.CapsuleGeometry(0.03, 0.1, 6, 12), scale: [1, 1] };
    case 'warning':
      return { geo: new THREE.CapsuleGeometry(0.032, 0.09, 6, 12), scale: [1, 1] };
    case 'surprised':
      return { geo: new THREE.SphereGeometry(0.075, 18, 14), scale: [1, 1] };
    case 'listening':
      return { geo: new THREE.SphereGeometry(0.062, 18, 14), scale: [1, 1.12] };
    case 'speaking':
      return { geo: new THREE.SphereGeometry(0.058, 18, 14), scale: [1, 0.86] };
    default:
      return { geo: new THREE.SphereGeometry(0.056, 18, 14), scale: [1, 1] };
  }
}

/* ─────────────────────────── Sinf ─────────────────────────── */

/** requestAnimationFrame — mavjud bo‘lmasa (SSR/test) setTimeout bilan. */
const raf_: (cb: () => void) => number = (cb) => {
  if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(cb);
  return setTimeout(cb, 16) as unknown as number;
};
const caf_: (id: number) => void = (id) => {
  if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
  else clearTimeout(id as unknown as ReturnType<typeof setTimeout>);
};

export function createRobotScene(opts: RobotSceneOptions): RobotScene {
  const { canvas, lowPower = false, onStateChange } = opts;
  let state: RobotState3D = opts.state ?? 'idle';
  let amplitude = 0;
  let targetAmp = 0;
  let running = true;
  let disposed = false;
  let onTap: (() => void) | null = null;

  const renderer: RendererLike = opts.rendererOverride ?? new THREE.WebGLRenderer({
    canvas, antialias: !lowPower, alpha: true, powerPreference: lowPower ? 'low-power' : 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  const dpr = () => Math.min(lowPower ? 1.35 : 2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.32, 4.35);
  camera.lookAt(0, 0.10, 0);

  /* ── Yorug‘lik ── */
  const hemi = new THREE.HemisphereLight(0xffffff, 0x201005, 0.85);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff3e6, 2.1);
  key.position.set(2.4, 3.4, 3.2);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xff8a2b, 2.6);
  rim.position.set(-2.6, 1.6, -2.2);
  scene.add(rim);

  const fill = new THREE.PointLight(0x88aaff, 0.7, 12);
  fill.position.set(-2.2, -0.6, 2.4);
  scene.add(fill);

  /** Holat rangli yorug‘lik (robot ostidan). */
  const stateLight = new THREE.PointLight(0xff7a18, 2.4, 6.5);
  stateLight.position.set(0, -1.05, 1.2);
  scene.add(stateLight);

  /* ── Robot guruhi ── */
  const robot = new THREE.Group();
  robot.position.y = -0.08;
  scene.add(robot);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0);
  robot.add(headGroup);

  /* Bosh korpusi — yumshoq sfera */
  const headGeo = new THREE.SphereGeometry(0.5, lowPower ? 28 : 48, lowPower ? 20 : 36);
  const head = new THREE.Mesh(headGeo, shellMaterial(0xf2f3f7, 0.28, 0.45));
  head.scale.set(1.06, 1, 0.94);
  headGroup.add(head);

  /* Qora yaltiroq yuz ekrani — boshning old qismiga o‘rnatilgan ellipsoid */
  const screenGeo = new THREE.SphereGeometry(0.42, lowPower ? 26 : 44, lowPower ? 20 : 34, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const faceScreen = new THREE.Mesh(screenGeo, screenMaterial());
  faceScreen.position.set(0, -0.045, 0.185);
  faceScreen.scale.set(1.02, 1.05, 0.82);
  faceScreen.rotation.x = Math.PI * 0.02;
  headGroup.add(faceScreen);

  /* Ko‘zlar */
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, 0.055, 0.385);
  headGroup.add(eyeGroup);

  const eyeL = new THREE.Group();
  const eyeR = new THREE.Group();
  eyeL.position.x = -0.145;
  eyeR.position.x = 0.145;
  eyeGroup.add(eyeL, eyeR);
  // Yoy (jilmayish) ko‘zi pastga qarab turishi kerak
  eyeL.rotation.z = Math.PI;
  eyeR.rotation.z = Math.PI;
  eyeL.position.y = eyeR.position.y = 0.02;

  let eyeMeshL: THREE.Mesh;
  let eyeMeshR: THREE.Mesh;
  let eyeMat: THREE.MeshStandardMaterial;

  function buildEyes(s: RobotState3D) {
    if (eyeMeshL) { eyeL.remove(eyeMeshL); eyeMeshL.geometry.dispose(); }
    if (eyeMeshR) { eyeR.remove(eyeMeshR); eyeMeshR.geometry.dispose(); }
    const { geo, scale } = eyeGeometry(s);
    eyeMat = neonMaterial(STATE_COLORS[s].eye, 2.6);
    eyeMeshL = new THREE.Mesh(geo, eyeMat);
    eyeMeshR = new THREE.Mesh(geo.clone(), eyeMat);
    eyeMeshL.scale.set(scale[0], scale[1], 1);
    eyeMeshR.scale.set(scale[0], scale[1], 1);
    // Pirpiratish shu asosiy shkala ustida ishlaydi (holat almashsa — yangilanadi)
    eyeMeshL.userData.baseY = scale[1];
    eyeMeshR.userData.baseY = scale[1];
    eyeL.add(eyeMeshL);
    eyeR.add(eyeMeshR);
    // Yoy shakli uchun burilishni holatga qarab boshqaramiz
    const isArc = s === 'happy' || s === 'success';
    eyeL.rotation.z = isArc ? Math.PI : (s === 'warning' ? -0.28 : 0);
    eyeR.rotation.z = isArc ? Math.PI : (s === 'warning' ? 0.28 : 0);
  }
  buildEyes(state);

  /* Og‘iz — tor kapsula, amplituda bilan balandlashadi */
  const mouthGeo = new THREE.CapsuleGeometry(0.022, 0.05, 6, 14);
  const mouthMat = neonMaterial(STATE_COLORS[state].eye, 2.2);
  const mouth = new THREE.Mesh(mouthGeo, mouthMat);
  mouth.position.set(0, -0.135, 0.395);
  mouth.rotation.z = Math.PI / 2;
  headGroup.add(mouth);

  /* Quloqchinlar: halqa + yon panellar + "B" nishoni */
  const phones = new THREE.Group();
  headGroup.add(phones);

  const bandGeo = new THREE.TorusGeometry(0.545, 0.042, 10, lowPower ? 26 : 44, Math.PI * 1.02);
  const bandMat = shellMaterial(0x2a2b31, 0.35, 0.7);
  const band = new THREE.Mesh(bandGeo, bandMat);
  band.rotation.z = Math.PI * 0.99;
  band.position.set(0, 0.02, -0.02);
  phones.add(band);

  const cupMat = shellMaterial(0x1c1d22, 0.4, 0.55);
  const cupGlowMat = neonMaterial(0xff7a18, 1.9);
  const cupGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.1, lowPower ? 20 : 36);
  const nishonGeo = new THREE.TorusGeometry(0.082, 0.016, 8, 26);
  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(cupGeo, cupMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.5, 0.0, 0.0);
    phones.add(cup);

    const ring = new THREE.Mesh(nishonGeo, cupGlowMat);
    ring.position.set(side * 0.552, 0.0, 0.0);
    ring.rotation.y = Math.PI / 2;
    phones.add(ring);

    // Nishon ichidagi "B" — oddiy uchburchak + tayoq (geometrik, shrift kerak emas)
    const bGroup = new THREE.Group();
    const bBarGeo = new THREE.BoxGeometry(0.018, 0.075, 0.018);
    const bBar = new THREE.Mesh(bBarGeo, cupGlowMat);
    bBar.position.y = 0.005;
    bGroup.add(bBar);
    const bTopGeo = new THREE.TorusGeometry(0.028, 0.011, 6, 14, Math.PI);
    const bTop = new THREE.Mesh(bTopGeo, cupGlowMat);
    bTop.position.set(0.006, 0.032, 0);
    bTop.rotation.z = -Math.PI / 2;
    bGroup.add(bTop);
    const bBotGeo = new THREE.TorusGeometry(0.03, 0.011, 6, 14, Math.PI);
    const bBot = new THREE.Mesh(bBotGeo, cupGlowMat);
    bBot.position.set(0.006, -0.028, 0);
    bBot.rotation.z = Math.PI / 2;
    bGroup.add(bBot);
    bGroup.position.set(side * 0.6, 0, 0);
    bGroup.rotation.y = Math.PI / 2;
    phones.add(bGroup);
  }

  /* Tana — trapesiya (kattaroq pastga) */
  const bodyGeo = new THREE.CylinderGeometry(0.34, 0.46, 0.66, lowPower ? 24 : 40, 1);
  const body = new THREE.Mesh(bodyGeo, shellMaterial(0xeef0f5, 0.3, 0.5));
  body.position.set(0, -0.02, 0);
  robot.add(body);

  /* Ko‘krak paneli — qora ekran + "B" */
  const chestGeo = new THREE.SphereGeometry(0.235, lowPower ? 20 : 34, lowPower ? 16 : 26);
  const chest = new THREE.Mesh(chestGeo, screenMaterial());
  chest.scale.set(1.15, 1, 0.5);
  chest.position.set(0, 0.02, 0.3);
  robot.add(chest);

  const chestLogo = new THREE.Group();
  const logoTorus = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.013, 8, 24), neonMaterial(0xff7a18, 2.1));
  chestLogo.add(logoTorus);
  const logoBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.07, 0.016), neonMaterial(0xff7a18, 2.1));
  chestLogo.children.push(logoBar);
  const logoArcA = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.01, 6, 14, Math.PI), neonMaterial(0xff7a18, 2.1));
  logoArcA.position.set(0.006, 0.03, 0);
  logoArcA.rotation.z = -Math.PI / 2;
  chestLogo.children.push(logoArcA);
  chestLogo.position.set(0, 0.02, 0.4);
  robot.add(chestLogo);

  /* Qo‘llar — qopqoq + panja (chap qo‘l yuqoriga ishora qiladi) */
  const armMat = shellMaterial(0xdfe3ea, 0.32, 0.5);
  const jointMat = shellMaterial(0x23242a, 0.4, 0.6);

  function buildArm(side: -1 | 1) {
    const g = new THREE.Group();
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), jointMat);
    g.add(shoulder);

    const upper = new THREE.Group();
    const upperMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.2, 6, 14), armMat);
    upperMesh.position.y = -0.15;
    upper.add(upperMesh);
    upper.rotation.z = side * 0.30;
    g.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.055, -0.3, 0);
    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.18, 6, 14), armMat);
    foreMesh.position.y = -0.13;
    elbow.add(foreMesh);
    elbow.rotation.z = side * 0.22;
    upper.add(elbow);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 10), armMat);
    palm.scale.set(1, 0.85, 0.8);
    palm.position.y = -0.27;
    elbow.add(palm);

    // Barmoqlar
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.05, 4, 8), armMat);
      f.position.set((i - 1) * 0.042, -0.325, 0.012);
      elbow.add(f);
    }
    g.position.set(side * 0.44, 0.02, 0);
    robot.add(g);
    return { group: g, upper, elbow, side };
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  /* Ostidagi yorug‘lik halqalari (poydevor) */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff7a18, transparent: true, opacity: 0.55 });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, lowPower ? 32 : 64), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = -0.52;
  robot.add(baseRing);

  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.68, lowPower ? 32 : 64),
    new THREE.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0.25 }),
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = -0.53;
  robot.add(pulseRing);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, lowPower ? 32 : 64),
    new THREE.MeshBasicMaterial({ color: 0xff7a18, transparent: true, opacity: 0.09 }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = -0.52;
  robot.add(disc);

  /* ── Holat ── */
  function setState(s: RobotState3D) {
    if (s === state) return;
    state = s;
    buildEyes(s);
    const c = STATE_COLORS[s];
    eyeMat = eyeMeshL.material as THREE.MeshStandardMaterial;
    mouthMat.color.set(new THREE.Color(c.eye).multiplyScalar(2.2));
    mouthMat.emissive.set(new THREE.Color(c.eye).multiplyScalar(1.6));
    stateLight.color.set(c.glow);
    (baseRing.material as THREE.MeshBasicMaterial).color.set(c.glow);
    (pulseRing.material as THREE.MeshBasicMaterial).color.set(c.glow);
    onStateChange?.(s);
  }

  /* ── Animatsiya ── */
  let elapsed = 0;          // yig‘ilgan vaqt (kontekst tiklanganda tiklanadi)
  let lastTs = 0;           // oxirgi kadr vaqti (ms)
  let raf = 0;
  let blinkT = 1.5;
  let blinkPhase = 0;

  function tick() {
    if (!running || disposed) return;
    // dt — haqiqiy kadr vaqti: pirpiratish va animatsiya tezligi qurilmaga
    // bog‘liq bo‘lmasligi kerak (sekundiga 30 yoki 120 kadr — bir xil natija).
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = lastTs ? Math.min(0.06, Math.max(0.001, (now - lastTs) / 1000)) : 0.016;
    lastTs = now;
    elapsed += dt;
    const t = elapsed;

    // Amplitudani yumshoq kuzatish (sakrab ketmasin)
    amplitude += (targetAmp - amplitude) * 0.22;

    // ── Nafas: tana va bosh sekin ko‘tariladi
    const breath = Math.sin(t * 1.15) * 0.016;
    body.position.y = -0.02 + breath;
    robot.position.y = -0.08 + Math.sin(t * 1.15) * 0.01;
    chest.position.y = 0.02 + breath;
    chestLogo.position.y = 0.02 + breath;

    // ── Bosh harakati: holatga qarab kayfiyat
    const moodSway =
      state === 'listening' ? Math.sin(t * 1.6) * 0.075
        : state === 'thinking' ? 0.16 + Math.sin(t * 0.9) * 0.05
          : state === 'speaking' ? Math.sin(t * 2.4) * 0.05
            : state === 'surprised' ? -0.06
              : Math.sin(t * 0.7) * 0.05;
    headGroup.rotation.z += (moodSway - headGroup.rotation.z) * 0.05;
    headGroup.rotation.x += (((state === 'surprised' ? -0.1 : state === 'thinking' ? 0.06 : Math.sin(t * 0.55) * 0.03)) - headGroup.rotation.x) * 0.05;
    headGroup.rotation.y += ((state === 'listening' ? Math.sin(t * 0.8) * 0.12 : Math.sin(t * 0.42) * 0.06) - headGroup.rotation.y) * 0.05;
    headGroup.position.y = 0.62 + breath * 0.6;

    // ── Ko‘z pirpiratish (speaking/listening paytida kamroq)
    if (state !== 'happy' && state !== 'success' && state !== 'thinking') {
      blinkT -= dt;
      if (blinkPhase === 0 && blinkT <= 0) { blinkPhase = 1; blinkT = 0.075; }
      else if (blinkPhase === 1 && blinkT <= 0) { blinkPhase = 2; blinkT = 0.055; }
      else if (blinkPhase === 2 && blinkT <= 0) { blinkPhase = 0; blinkT = 2.2 + Math.random() * 3.4; }
    }
    const open = blinkPhase === 1 ? 0.08 : blinkPhase === 2 ? 0.55 : 1;
    eyeMeshL.scale.y = ((eyeMeshL.userData.baseY as number) ?? 1) * open;
    eyeMeshR.scale.y = ((eyeMeshR.userData.baseY as number) ?? 1) * open;

    // ── Og‘iz: amplituda bilan ochiladi/to‘lqinlanadi
    const c = STATE_COLORS[state];
    const speakingOpen = state === 'speaking' ? 0.35 + amplitude * 1.9 : c.mouthOpen;
    const targetMouth = 0.25 + speakingOpen * (state === 'speaking' ? (0.7 + Math.abs(Math.sin(t * 14)) * 0.5) : 1);
    mouth.scale.y += (targetMouth - mouth.scale.y) * 0.28;
    mouth.scale.x = 1 + (state === 'speaking' ? amplitude * 0.25 : 0);
    mouthMat.emissiveIntensity = 0.9 + amplitude * 0.6;

    // ── Qo‘llar: yonida suzadi, gapirganda ishora qiladi
    const armSwing = state === 'speaking' ? Math.sin(t * 3.1) * 0.10 : Math.sin(t * 1.05) * 0.045;
    armL.upper.rotation.z = 0.30 + armSwing;
    armR.upper.rotation.z = -0.30 - armSwing;
    armL.elbow.rotation.x = state === 'speaking' ? Math.sin(t * 3.4) * 0.18 : Math.sin(t * 0.8) * 0.06;
    // O‘ng qo‘l (ekranda chap tomonda) — savol berganda ko‘tariladi
    const raise = state === 'listening' ? -0.55 : state === 'thinking' ? -0.22 : 0;
    armR.elbow.rotation.z += ((-0.22 * armR.side) + raise - armR.elbow.rotation.z) * 0.07;

    // ── Halqalar pulsatsiyasi
    const pulse = 1 + (0.02 + amplitude * 0.10) * Math.sin(t * (state === 'speaking' ? 6.2 : 2.4));
    baseRing.scale.setScalar(pulse);
    pulseRing.scale.setScalar(1 + ((t * 0.35) % 1) * 0.35);
    (pulseRing.material as THREE.MeshBasicMaterial).opacity = 0.28 * (1 - ((t * 0.35) % 1));
    stateLight.intensity = 2.0 + amplitude * 2.2 + Math.sin(t * 2) * 0.25;

    // ── Ko‘z nuri (bloom o‘rniga material kuchi)
    eyeMat.emissiveIntensity = 0.85 + amplitude * 0.5;

    renderer.render(scene, camera);
    raf = raf_(tick);
  }

  /* ── O‘lcham ── */
  function resize() {
    const parent = canvas.parentElement;
    const w = Math.max(1, parent?.clientWidth || canvas.clientWidth || 360);
    const h = Math.max(1, parent?.clientHeight || canvas.clientHeight || Math.round(w * 1.16));
    renderer.setPixelRatio(dpr());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Mobil: tor ekranda robot kadrga sig‘sin
    const zoomOut = camera.aspect < 1 ? 1 + (1 - camera.aspect) * 0.35 : 1;
    camera.position.z = 4.35 * zoomOut;
    camera.updateProjectionMatrix();
  }
  resize();

  /* ── Bosish (mikrofon) ── */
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

  /* ── Kontekst yo‘qolishi (mobil) ── */
  function onContextLost(ev: Event) { ev.preventDefault(); running = false; }
  function onContextRestored() { if (!disposed) { running = true; lastTs = 0; raf = raf_(tick); } }
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);

  /** Sahifa ko‘rinmasa — render to‘xtaydi (batareya tejash). */
  function onVisibility() {
    if (document.hidden) { running = false; cancelAnimationFrame(raf); }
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
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
    },
    stats: () => ({ meshes: meshCount, state, amplitude, running: running && !disposed }),
  };
}
