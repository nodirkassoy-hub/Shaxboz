'use client';
/**
 * ─────────────────────────────────────────────────────────────────────
 * BUXAI YUZ IFODALARI — 10 ta emotsiya, asl robot visorining geometriyasi
 *
 * Asl robot rasmi (`public/buxai/robot.png`) o‘lchandi va ko‘zlar aynan
 * shu koordinatalarda joylashgani aniqlandi:
 *
 *   visor:   x 250…660,  y 150…410   (markaz 455×280)
 *   chap ko‘z:  x 315…429, y 236…307  (markaz 372,271)
 *   o‘ng ko‘z:  x 499…613, y 207…305  (markaz 556,256)
 *
 * Ifodalar **shu joyga** chiziladi — na ko‘z siljiydi, na o‘lcham o‘zgaradi.
 * Shu sababli robotning aynan o‘zi ifoda o‘zgartirayotgandek ko‘rinadi.
 *
 * Dizayn qoidalari (referens panellardan):
 *   • faqat to‘q sariq (#FF7A18) chiziladi — boshqa rang yo‘q;
 *   • har bir ifoda **shakl bilan** ajralib turadi (ko‘z shakli + og‘iz);
 *   • og‘iz faqat kerak joyda (kulgi, gapirish, taajjub, uyqu);
 *   • yorug‘lik (glow) — SVG filtri, rasmning o‘ziga ta’sir qilmaydi.
 * ─────────────────────────────────────────────────────────────────────
 */
import { useEffect, useState } from 'react';
import type { Emotion } from './emotion';

/** Asl rasmdagi ko‘z markazlari (px). */
const EYE_L = { x: 372, y: 268 };
const EYE_R = { x: 556, y: 262 };
/** Ko‘z kengligi (px) — asl rasmdagi 114px. */
const EW = 118;
/** Vizor (qora shisha) — o‘lchangan: x 250…665, y 150…415. */
const VISOR = { cx: 457, cy: 282, rx: 200, ry: 126 };

/**
 * «Blink» — ko‘zlar qisqa yumuq. Faqat **yumshoq** ifodalarda (idle, happy,
 * confident, listening) qo‘llanadi: qattiq ifodada (warning, excited)
 * miltillash e’tiborni buzadi.
 */
const BLINKABLE = new Set<Emotion>(['idle', 'happy', 'confident', 'listening', 'love']);

export interface BuxFaceProps {
  emotion: Emotion;
  /** 0..1 — ovoz balandligi (gapirishda og‘iz/ekvalayzer kuchayadi) */
  amplitude?: number;
  /** Animatsiyalar o‘chirilsinmi (prefers-reduced-motion) */
  still?: boolean;
  /**
   * Ko‘z chizig‘ining qalinligi. Kichik avatarda 1, katta robotda 1 —
   * SVG `vector-effect` masshtabni o‘zi to‘g‘rilaydi.
   */
  className?: string;
}

const ORANGE = '#FF7A18';
const ORANGE_HOT = '#FFB03A';

/**
 * Har bir ifoda uchun chizma.
 *
 * Qaytariladigan massiv — `[element, ...]`. `key` barqaror, shuning uchun
 * React elementni qayta yaratmaydi, faqat atributlarni yangilaydi (silliq
 * o‘tish).
 */
function face(e: Emotion, amp: number, still: boolean) {
  const glowId = 'buxFaceGlow';
  const softId = 'buxFaceSoft';
  const stroke = { stroke: ORANGE, strokeWidth: 19, fill: 'none', strokeLinecap: 'round' as const, vectorEffect: 'non-scaling-stroke' as const };
  const strokeThin = { ...stroke, strokeWidth: 15 };
  const fill = { fill: ORANGE };

  switch (e) {
    /* 1. HAPPY — ko‘tarilgan yoy ko‘zlar (asl holat) */
    case 'happy':
      return {
        left: <path d={arc(EYE_L, EW, 58, 0.18)} {...stroke} />,
        right: <path d={arc(EYE_R, EW, 58, 0.18)} {...stroke} />,
        extra: <path d={`M ${midX - 46} ${mouthY + 10} q 46 30 92 0`} {...strokeThin} />,
      };

    /* 10. SHY — ko‘zlar yumuq (yoy), aniq yonoq qizarishi + kichik tabassum */
    case 'shy':
      return {
        // Ko‘zlar pastga qaragan yumshoq yoylar — «uyalgan» ko‘rinish
        left: <path d={`M ${EYE_L.x - EW / 2} ${EYE_L.y + 10} q ${EW / 2} 34 ${EW} 0`} {...stroke} />,
        right: <path d={`M ${EYE_R.x - EW / 2} ${EYE_R.y + 10} q ${EW / 2} 34 ${EW} 0`} {...stroke} />,
        extra: (
          <>
            {/* Yonoqlar — 3 tadan qisqa chiziq (referensdagidek) */}
            {[-1, 0, 1].map((i) => (
              <path key={`l${i}`}
                d={`M ${EYE_L.x - 56 + i * 22} ${EYE_L.y + 92} l 8 -16`}
                stroke={ORANGE} strokeWidth={9} strokeLinecap="round" opacity={0.75} />
            ))}
            {[-1, 0, 1].map((i) => (
              <path key={`r${i}`}
                d={`M ${EYE_R.x - 56 + i * 22} ${EYE_R.y + 92} l 8 -16`}
                stroke={ORANGE} strokeWidth={9} strokeLinecap="round" opacity={0.75} />
            ))}
            {/* Kichik tabassum */}
            <path d={`M ${midX - 30} ${mouthY + 2} q 30 24 60 0`} {...strokeThin} opacity={0.9} />
          </>
        ),
      };

    /* 2. CONFUSED — bir ko‘z qisilgan, ikkinchisi katta, qiyshiq og‘iz */
    case 'confused':
      return {
        // Chap ko‘z — qisilgan (tekis, biroz egilgan). O‘ng — katta ochiq.
        left: <path d={`M ${EYE_L.x - EW / 2} ${EYE_L.y - 6} q ${EW / 2} 22 ${EW} -14`} {...stroke} />,
        right: (
          <>
            <circle cx={EYE_R.x} cy={EYE_R.y - 6} r={40} {...fill} />
            <circle cx={EYE_R.x + 11} cy={EYE_R.y - 20} r={13} fill="#0a0704" opacity={0.92} />
          </>
        ),
        extra: <path d={`M ${midX - 36} ${mouthY + 22} q 36 -22 72 4`} {...strokeThin} opacity={0.8} />,
      };

    /* 3. SPEAKING — ko‘zlar tor, og‘iz ovoz bilan ochiladi + audio to‘lqin */
    case 'speaking':
      return {
        left: <rect x={EYE_L.x - EW / 2} y={EYE_L.y - 26} width={EW} height={52} rx={26} {...fill} />,
        right: <rect x={EYE_R.x - EW / 2} y={EYE_R.y - 26} width={EW} height={52} rx={26} {...fill} />,
        extra: (
          <>
            {/* Og‘iz — amplitudaga bog‘liq */}
            <ellipse
              cx={midX} cy={mouthY + 26}
              rx={30 + amp * 16} ry={8 + amp * 26}
              {...fill} opacity={0.95}
              style={{ transition: still ? 'none' : 'rx 110ms linear, ry 110ms linear' }}
            />
            {/* Audio to‘lqinlar — o‘ng tomonda */}
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                d={`M ${EYE_R.x + 150 + i * 26} ${EYE_R.y - 34 - i * 8} q 26 ${34 + i * 8} 0 ${68 + i * 16}`}
                stroke={ORANGE_HOT} strokeWidth={9 - i} fill="none" strokeLinecap="round"
                opacity={0.35 + amp * 0.55 - i * 0.1}
                style={{ transition: still ? 'none' : 'opacity 120ms linear' }}
              />
            ))}
          </>
        ),
      };

    /* 4. CONFIDENT — ko‘zoynak uslubi (ikki ko‘z orasida ko‘prik) */
    case 'confident':
      return {
        // Ko‘zoynak: chap va o‘ng linza (to‘ldirilgan) — ifoda butunlay
        // o‘zgaradi, lekin robotning o‘z ko‘zlari ko‘rinmaydi (to‘sish qatlami).
        left: (
          <path
            d={`M ${EYE_L.x - 66} ${EYE_L.y - 34}
                L ${EYE_L.x + 66} ${EYE_L.y - 12}
                L ${EYE_L.x + 66} ${EYE_L.y + 34}
                L ${EYE_L.x - 66} ${EYE_L.y + 12} Z`}
            {...fill} opacity={0.96}
          />
        ),
        right: (
          <path
            d={`M ${EYE_R.x - 66} ${EYE_R.y - 12}
                L ${EYE_R.x + 66} ${EYE_R.y - 34}
                L ${EYE_R.x + 66} ${EYE_R.y + 12}
                L ${EYE_R.x - 66} ${EYE_R.y + 34} Z`}
            {...fill} opacity={0.96}
          />
        ),
        extra: (
          <>
            {/* Ko‘prik */}
            <path d={`M ${EYE_L.x + 60} ${EYE_L.y - 12} L ${EYE_R.x - 60} ${EYE_R.y - 12}`}
              stroke={ORANGE} strokeWidth={16} strokeLinecap="round" />
            {/* Linza aksi */}
            <path d={`M ${EYE_L.x - 40} ${EYE_L.y - 16} L ${EYE_L.x + 6} ${EYE_L.y - 24}`}
              stroke="#FFE0B0" strokeWidth={9} strokeLinecap="round" opacity={0.55} />
            <path d={`M ${EYE_R.x - 40} ${EYE_R.y - 24} L ${EYE_R.x + 6} ${EYE_R.y - 16}`}
              stroke="#FFE0B0" strokeWidth={9} strokeLinecap="round" opacity={0.55} />
            {/* Ishonchli tabassum */}
            <path d={`M ${midX - 34} ${mouthY + 18} q 34 22 68 -4`} {...strokeThin} opacity={0.8} />
          </>
        ),
      };

    /* 5. SLEEPY / IDLE — yumuq ko‘zlar, “zzz” */
    case 'sleepy':
      return {
        left: <path d={`M ${EYE_L.x - EW / 2} ${EYE_L.y} q ${EW / 2} 26 ${EW} -6`} {...strokeThin} opacity={0.85} />,
        right: <path d={`M ${EYE_R.x - EW / 2} ${EYE_R.y} q ${EW / 2} 26 ${EW} -6`} {...strokeThin} opacity={0.85} />,
        extra: (
          <g fill={ORANGE} fontFamily="system-ui, sans-serif" fontWeight={700} opacity={0.9}>
            <text x={EYE_R.x + 150} y={EYE_R.y - 70} fontSize={38}>z</text>
            <text x={EYE_R.x + 196} y={EYE_R.y - 118} fontSize={52}>z</text>
            <text x={EYE_R.x + 254} y={EYE_R.y - 168} fontSize={66}>z</text>
          </g>
        ),
      };

    /* 6. EXCITED — yulduz ko‘zlar */
    case 'excited':
      return {
        left: <path d={star(EYE_L.x, EYE_L.y, 62, 27)} {...fill} />,
        right: <path d={star(EYE_R.x, EYE_R.y, 62, 27)} {...fill} />,
        extra: (
          <>
            {/* Yorqinlik portlashi — ko‘zlar atrofida */}
            <circle cx={EYE_L.x} cy={EYE_L.y} r={86} fill={ORANGE} opacity={0.14} filter={`url(#${softId})`} />
            <circle cx={EYE_R.x} cy={EYE_R.y} r={86} fill={ORANGE} opacity={0.14} filter={`url(#${softId})`} />
            {/* Uchqunlar */}
            <path d={`M ${midX} ${EYE_L.y - 130} l 0 -34 M ${midX - 30} ${EYE_L.y - 118} l -18 -22 M ${midX + 30} ${EYE_L.y - 118} l 18 -22`}
              stroke={ORANGE_HOT} strokeWidth={10} strokeLinecap="round" opacity={0.9} />
          </>
        ),
      };

    /* 7. THINKING — diqqatli ko‘zlar + aylanuvchi indikator */
    case 'thinking':
      return {
        left: <rect x={EYE_L.x - EW / 2 + 8} y={EYE_L.y - 30} width={EW - 16} height={56} rx={24} {...fill} opacity={0.9} />,
        right: <rect x={EYE_R.x - EW / 2 + 8} y={EYE_R.y - 30} width={EW - 16} height={56} rx={24} {...fill} opacity={0.9} />,
        extra: (
          <>
            <path d={`M ${midX - 26} ${mouthY + 20} h 52`} {...strokeThin} opacity={0.5} />
            {/* Nuqtali indikator */}
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={midX - 34 + i * 34} cy={mouthY + 54} r={11} fill={ORANGE_HOT}
                opacity={0.35 + i * 0.22} className={still ? undefined : 'bux-think-dot'}
                style={still ? undefined : { animationDelay: `${i * 160}ms` }} />
            ))}
          </>
        ),
      };

    /* 8. LOVE — yurak ko‘zlar */
    case 'love':
      return {
        left: <path d={heart(EYE_L.x, EYE_L.y, 66)} {...fill} />,
        right: <path d={heart(EYE_R.x, EYE_R.y, 66)} {...fill} />,
        extra: (
          <>
            <path d={heart(midX + 92, EYE_L.y - 96, 30)} {...fill} opacity={0.65} />
            <path d={heart(midX + 138, EYE_L.y - 62, 20)} {...fill} opacity={0.45} />
          </>
        ),
      };

    /* 9. WARNING — qattiq qiyshiq ko‘zlar (foydalanuvchiga emas, xavfga) */
    case 'warning':
      return {
        // G‘azablangan ko‘zlar: ichkariga qiyshaygan qalin chiziqlar (\ /)
        // — foydalanuvchiga emas, **xavfga** qaratilgan ifoda.
        left: <path d={`M ${EYE_L.x - EW / 2} ${EYE_L.y - 40} L ${EYE_L.x + EW / 2} ${EYE_L.y + 34}`} {...stroke} strokeWidth={26} />,
        right: <path d={`M ${EYE_R.x - EW / 2} ${EYE_R.y + 34} L ${EYE_R.x + EW / 2} ${EYE_R.y - 40}`} {...stroke} strokeWidth={26} />,
        extra: (
          <>
            <path d={`M ${midX - 32} ${mouthY + 30} q 32 -20 64 0`} {...strokeThin} opacity={0.8} />
            {/* Ogohlantirish belgisi — ko‘zlar ustida */}
            <path d={`M ${midX} ${EYE_L.y - 150} l 0 -30`} stroke={ORANGE} strokeWidth={11} strokeLinecap="round" opacity={0.9} />
            <circle cx={midX} cy={EYE_L.y - 148} r={9} fill={ORANGE} opacity={0.9} />
          </>
        ),
      };

    /* 10. LISTENING — diqqat bilan ochiq, katta ko‘zlar */
    case 'listening':
      return {
        left: <rect x={EYE_L.x - 22} y={EYE_L.y - 40} width={44} height={80} rx={22} {...fill} />,
        right: <rect x={EYE_R.x - 22} y={EYE_R.y - 40} width={44} height={80} rx={22} {...fill} />,
        extra: (
          <>
            <path d={`M ${midX - 30} ${mouthY + 20} h 60`} {...strokeThin} opacity={0.55} />
            {/* Quloq uzatish indikatori: yumshoq yoylar */}
            {[0, 1].map((i) => (
              <path key={i}
                d={`M ${EYE_L.x - EW / 2 - 34 - i * 22} ${EYE_L.y - 30 - i * 10} q -22 ${30 + i * 10} 0 ${60 + i * 20}`}
                stroke={ORANGE_HOT} strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.4 - i * 0.12}
              />
            ))}
          </>
        ),
      };

    /* 11. ERROR — x ko‘zlar, tushkun og‘iz */
    case 'error':
      return {
        left: (
          <>
            <path d={`M ${EYE_L.x - 34} ${EYE_L.y - 30} l 68 60`} {...strokeThin} />
            <path d={`M ${EYE_L.x + 34} ${EYE_L.y - 30} l -68 60`} {...strokeThin} />
          </>
        ),
        right: (
          <>
            <path d={`M ${EYE_R.x - 34} ${EYE_R.y - 30} l 68 60`} {...strokeThin} />
            <path d={`M ${EYE_R.x + 34} ${EYE_R.y - 30} l -68 60`} {...strokeThin} />
          </>
        ),
        extra: <path d={`M ${midX - 34} ${mouthY + 28} q 34 -22 68 0`} {...strokeThin} opacity={0.7} />,
      };

    /* 0. IDLE — asl rasmning o‘z ifodasi (hech narsa qo‘shilmaydi) */
    case 'idle':
    default:
      return { left: null, right: null, extra: null };
  }
}

/* ── Geometriya yordamchilari ─────────────────────────────────── */

/** Visor markazi — ifodalar shu atrofga simmetrik joylashadi. */
const midX = Math.round((EYE_L.x + EYE_R.x) / 2 + 4);
const mouthY = Math.max(EYE_L.y, EYE_R.y) + 96;

/** Yoy (ko‘z) — markaz, kenglik, balandlik va vertikal siljish. */
function arc(c: { x: number; y: number }, w: number, h: number, tilt: number) {
  const half = w / 2;
  const dy = h * tilt;
  return `M ${c.x - half} ${c.y + dy} q ${half} ${-h} ${w} 0`;
}

/** Yulduz (5 qirrali). */
function star(cx: number, cy: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}

/** Yurak. */
function heart(cx: number, cy: number, size: number) {
  const s = size / 2;
  return `M ${cx} ${cy + s * 0.85}
    C ${cx - s * 1.6} ${cy - s * 0.15} ${cx - s * 0.75} ${cy - s * 1.25} ${cx} ${cy - s * 0.42}
    C ${cx + s * 0.75} ${cy - s * 1.25} ${cx + s * 1.6} ${cy - s * 0.15} ${cx} ${cy + s * 0.85} Z`;
}

/**
 * YUZ QATLAMI
 *
 * `pointer-events: none` — bosish robotning o‘ziga o‘tadi.
 * `idle` holatida **hech narsa chizilmaydi**: asl rasmning ko‘zlari
 * (yumshoq `∩` yoylar) o‘zi ko‘rinadi. Shu bilan "asl dizayn o‘zgarmasin"
 * talabi eng qat’iy tarzda bajariladi.
 */
export function BuxFace({ emotion, amplitude = 0, still = false, className }: BuxFaceProps) {
  const [blink, setBlink] = useState(false);

  /**
   * BLINK — "jonli" ko‘rinishning eng muhim qismi.
   * Tasodifiy emas, tabiiy ritmda: 3.4–6.5 s oraliq, 130 ms yumish.
   * Faqat yumshoq ifodalarda; `prefers-reduced-motion`da o‘chadi.
   */
  useEffect(() => {
    if (still || !BLINKABLE.has(emotion)) { setBlink(false); return; }
    let alive = true;
    let closeT: ReturnType<typeof setTimeout> | undefined;
    let openT: ReturnType<typeof setTimeout> | undefined;
    const loop = () => {
      if (!alive) return;
      const wait = 3400 + Math.random() * 3100;
      closeT = setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        openT = setTimeout(() => { if (alive) { setBlink(false); loop(); } }, 135);
      }, wait);
    };
    loop();
    return () => { alive = false; if (closeT) clearTimeout(closeT); if (openT) clearTimeout(openT); };
  }, [emotion, still]);

  // Blink paytida ko‘zlar yumuq chiziqqa aylanadi
  const f = blink && BLINKABLE.has(emotion)
    ? {
      left: <path d={`M ${EYE_L.x - EW / 2} ${EYE_L.y + 4} q ${EW / 2} 22 ${EW} 0`} stroke={ORANGE} strokeWidth={16} fill="none" strokeLinecap="round" />,
      right: <path d={`M ${EYE_R.x - EW / 2} ${EYE_R.y + 4} q ${EW / 2} 22 ${EW} 0`} stroke={ORANGE} strokeWidth={16} fill="none" strokeLinecap="round" />,
      extra: null,
    }
    : face(emotion, Math.max(0, Math.min(1, amplitude)), still);
  if (!f.left && !f.right && !f.extra) return null;

  return (
    <svg
      viewBox="0 0 819 1292"
      // Faqat visor hududini chizamiz — qolgan qism shaffof
      className={className}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      aria-hidden
      data-bux-face={emotion}
    >
      <defs>
        {/* Ko‘z yorug‘ligi — faqat SVG ichida, rasmga ta’sir qilmaydi */}
        <filter id="buxFaceGlow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="4.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="buxFaceSoft" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
      </defs>
      {/*
        VIZOR TO‘SIG‘I — asl rasmdagi ko‘zlarni yopadi.
        Vizor — qorong‘i shisha; ustidan o‘sha shishaga o‘xshash radial
        gradient tushadi. Chetlari xira (blur), shuning uchun robotning
        korpusiga "yamoq" bo‘lib ko‘rinmaydi.
      */}
      <defs>
        <radialGradient id="buxVisorMask" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#070402" stopOpacity="1" />
          <stop offset="72%" stopColor="#070402" stopOpacity="1" />
          <stop offset="100%" stopColor="#070402" stopOpacity="0" />
        </radialGradient>
        <filter id="buxVisorSoft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
      </defs>
      <ellipse
        cx={VISOR.cx} cy={VISOR.cy} rx={VISOR.rx} ry={VISOR.ry}
        fill="url(#buxVisorMask)" filter="url(#buxVisorSoft)"
      />
      {/* Shishadagi yorqin aks — to‘sishdan keyin ham saqlanadi */}
      <ellipse cx={VISOR.cx - 96} cy={VISOR.cy - 92} rx={104} ry={44}
        fill="#FFFFFF" opacity={0.035} transform={`rotate(-22 ${VISOR.cx - 96} ${VISOR.cy - 92})`} />

      <g filter={still ? undefined : 'url(#buxFaceGlow)'} className={still ? undefined : 'bux-face-anim'}>
        {f.left}
        {f.right}
        {f.extra}
      </g>
    </svg>
  );
}
