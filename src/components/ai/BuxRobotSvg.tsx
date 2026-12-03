'use client';
/**
 * ─────────────────────────────────────────────────────────────
 * BUXAI — SVG ZAXIRA ROBOT (WebGL ishlamaganda)
 *
 * Og‘ir WebGL o‘rniga SVG + CSS 3D: istalgan qurilmada silliq ishlaydi
 * (telefonda ham), bir necha KB, va **ovozga moslashadi**:
 *   • ko‘zlar morfing qiladi (yumaloq → yoy → chiziq → yulduz);
 *   • og‘iz `amplitude` (gapirish balandligi) bo‘yicha ochiladi;
 *   • to‘lqin chiziqlari mikrofon/gapirish balandligiga javob beradi;
 *   • har bir holat o‘z rangi va harakati bilan.
 *
 * Holatlar: idle · listening · thinking · speaking · happy · warning · success
 * ─────────────────────────────────────────────────────────────
 */
import { useEffect, useRef, useState } from 'react';
import { cx } from '@/components/ui';

export type BuxStateSvg = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy' | 'surprised' | 'warning' | 'success';

export const BUX_LABEL: Record<BuxStateSvg, string> = {
  idle: 'Tayyor',
  listening: 'Sizni tinglayapman…',
  thinking: 'Ma’lumotlarni tahlil qilyapman…',
  speaking: 'Javob beryapman…',
  happy: 'Ajoyib natija!',
  surprised: 'Qiziq natija!',
  warning: 'Diqqat — moliyaviy xavf',
  success: 'Yaxshi o‘sish bor',
};

const ACCENT: Record<BuxStateSvg, { core: string; glow: string; ring: string }> = {
  idle: { core: '#FF7900', glow: 'rgba(255,121,0,.55)', ring: 'rgba(255,121,0,.30)' },
  listening: { core: '#FFAA32', glow: 'rgba(255,170,50,.70)', ring: 'rgba(255,170,50,.38)' },
  thinking: { core: '#9C7BFF', glow: 'rgba(156,123,255,.62)', ring: 'rgba(156,123,255,.34)' },
  speaking: { core: '#FF8A1F', glow: 'rgba(255,138,31,.80)', ring: 'rgba(255,138,31,.42)' },
  happy: { core: '#FFB23F', glow: 'rgba(255,178,63,.75)', ring: 'rgba(255,178,63,.40)' },
  surprised: { core: '#FFE08A', glow: 'rgba(255,224,138,.80)', ring: 'rgba(255,224,138,.42)' },
  warning: { core: '#FF4D2E', glow: 'rgba(255,77,46,.70)', ring: 'rgba(255,77,46,.38)' },
  success: { core: '#2FE0A0', glow: 'rgba(47,224,160,.68)', ring: 'rgba(47,224,160,.34)' },
};

export interface BuxRobotSvgProps {
  state: BuxStateSvg;
  /** Gapirish/mikrofon balandligi 0..1 */
  amplitude?: number;
  size?: number;
  className?: string;
  /** Robotga bosilganda (mikrofon) */
  onClick?: () => void;
  /** Holat matni ko‘rsatilsinmi */
  showLabel?: boolean;
}

/** Ko‘z shakllari — `rx/ry` orqali morfing (CSS transition bilan silliq). */
type EyeShape = { rx: number; ry: number; open: number; tilt: number };
const EYES: Record<BuxStateSvg, EyeShape> = {
  idle: { rx: 21, ry: 26, open: 1, tilt: 0 },
  listening: { rx: 23, ry: 29, open: 1, tilt: 0 },
  thinking: { rx: 18, ry: 21, open: 0.92, tilt: -8 },
  speaking: { rx: 22, ry: 25, open: 0.95, tilt: 0 },
  happy: { rx: 24, ry: 15, open: 0.85, tilt: 0 },
  surprised: { rx: 25, ry: 31, open: 1, tilt: 0 },
  warning: { rx: 20, ry: 22, open: 1, tilt: 10 },
  success: { rx: 24, ry: 16, open: 0.9, tilt: 0 },
};

/** Og‘iz geometriyasi: amplitude bilan ochiladi. */
function mouthPath(state: BuxStateSvg, amp: number) {
  const w = state === 'speaking' ? 34 : 30;
  const h = state === 'speaking' ? 6 + amp * 26 : 7;
  const x = 110 - w / 2;
  const y = 168;
  return { d: `M${x} ${y} Q110 ${y + h} ${x + w} ${y}`, h };
}

export function BuxRobotSvg({ state, amplitude = 0, size = 420, className, onClick, showLabel = true }: BuxRobotSvgProps) {
  const [blink, setBlink] = useState(false);
  const ampRef = useRef(amplitude);
  ampRef.current = amplitude;

  // Tabiiy ko‘z yumish (tasodifiy 3–7 s)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 120);
        loop();
      }, 3000 + Math.random() * 4000);
    };
    loop();
    return () => clearTimeout(t);
  }, []);

  const a = Math.max(0, Math.min(1, amplitude));
  const eye = EYES[state];
  const mouth = mouthPath(state, a);
  const col = ACCENT[state];
  const speaking = state === 'speaking';
  const listening = state === 'listening';
  const scaleY = blink ? 0.08 : eye.open;
  const rx = state === 'happy' || state === 'success' ? 26 : eye.rx;
  const ry = (state === 'happy' || state === 'success' ? 11 : eye.ry) * scaleY;

  // To‘lqin ustunlari — holat va amplitudaga moslashadi
  const BARS = 26;
  const bars = Array.from({ length: BARS }, (_, i) => {
    const center = 1 - Math.abs(i - (BARS - 1) / 2) / ((BARS - 1) / 2);
    const base = listening ? 0.22 + Math.abs(Math.sin(i * 0.9 + Date.now() / 260)) * 0.5
      : speaking ? 0.18 + a * (0.5 + center * 0.6) * (0.6 + Math.abs(Math.sin(i * 1.7)) * 0.6)
        : 0.10 + center * 0.12;
    return Math.max(0.06, Math.min(1, base));
  });

  return (
    <div className={cx('relative flex flex-col items-center', className)} style={{ width: size }}>
      {/* Orqa yorug‘lik */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 mx-auto h-[70%] rounded-full blur-3xl"
        style={{ background: `radial-gradient(circle at 50% 45%, ${col.glow}, transparent 68%)`, opacity: 0.55 }} />

      <button type="button" onClick={onClick} aria-label={onClick ? 'BUXAI bilan gaplashish' : 'BUXAI roboti'}
        className="relative block rounded-[36%] outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-orange-400">
        <svg viewBox="0 0 220 260" width={size} height={size * (260 / 220)} className="relative drop-shadow-[0_30px_60px_rgba(0,0,0,.55)]"
          role="img" aria-label={`BUXAI roboti — ${BUX_LABEL[state]}`} data-bux-state={state}>
          <defs>
            <linearGradient id="bux-shell" x1="0" y1="0" x2="0.2" y2="1">
              <stop offset="0%" stopColor="#2b2d33" />
              <stop offset="45%" stopColor="#16181d" />
              <stop offset="100%" stopColor="#0b0c0f" />
            </linearGradient>
            <linearGradient id="bux-face" x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stopColor="#0a0b0e" />
              <stop offset="70%" stopColor="#14161b" />
              <stop offset="100%" stopColor="#1c1f26" />
            </linearGradient>
            <radialGradient id="bux-eye" cx="0.5" cy="0.45" r="0.6">
              <stop offset="0%" stopColor="#fff6e8" />
              <stop offset="42%" stopColor={col.core} />
              <stop offset="100%" stopColor={col.core} stopOpacity="0.65" />
            </radialGradient>
            <linearGradient id="bux-ear" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={col.core} />
              <stop offset="100%" stopColor="#ff5a00" />
            </linearGradient>
            <filter id="bux-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="7" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="bux-soft" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>

          {/* ── Tana / bosh ── */}
          <g className={cx(state === 'idle' && 'bux-idle', state === 'listening' && 'bux-listen', speaking && 'bux-talk', state === 'thinking' && 'bux-think', state === 'happy' && 'bux-happy', state === 'warning' && 'bux-warn', state === 'success' && 'bux-success')}
            style={{ transformOrigin: '110px 130px' }}>
            {/* Bo‘yin + yelka */}
            <path d="M92 206h36v14c0 8-8 12-18 12s-18-4-18-12z" fill="#101216" />
            <path d="M62 262c0-26 20-42 48-42s48 16 48 42z" fill="url(#bux-shell)" opacity="0.95" />
            <path d="M84 232c8 8 44 8 52 0" stroke={col.core} strokeWidth="2" strokeOpacity="0.45" fill="none" strokeLinecap="round" />

            {/* Quloqchinlar — yorug‘lik manbai */}
            <rect x="30" y="88" width="16" height="44" rx="8" fill="url(#bux-ear)" filter="url(#bux-glow)" opacity="0.95" />
            <rect x="174" y="88" width="16" height="44" rx="8" fill="url(#bux-ear)" filter="url(#bux-glow)" opacity="0.95" />

            {/* Bosh korpusi */}
            <rect x="44" y="26" width="132" height="176" rx="56" fill="url(#bux-shell)" stroke="rgba(255,255,255,.09)" strokeWidth="1.5" />
            {/* Yuz ekrani */}
            <rect x="58" y="52" width="104" height="124" rx="44" fill="url(#bux-face)" stroke="rgba(255,255,255,.06)" />
            {/* Yuqori aks */}
            <path d="M70 44c14-10 66-10 80 0" stroke="rgba(255,255,255,.18)" strokeWidth="2" strokeLinecap="round" fill="none" />

            {/* Ko‘zlar — morfing */}
            <g style={{ transformOrigin: '110px 118px' }}>
              <ellipse cx="88" cy="118" rx={rx} ry={Math.max(2, ry)} fill="url(#bux-eye)" filter="url(#bux-glow)"
                transform={`rotate(${eye.tilt} 88 118)`} style={{ transition: 'rx 380ms ease, ry 220ms ease' }} />
              <ellipse cx="132" cy="118" rx={rx} ry={Math.max(2, ry)} fill="url(#bux-eye)" filter="url(#bux-glow)"
                transform={`rotate(${-eye.tilt} 132 118)`} style={{ transition: 'rx 380ms ease, ry 220ms ease' }} />
              {/* Ko‘z nuri */}
              <ellipse cx="88" cy="112" rx={Math.max(2, rx * 0.34)} ry={Math.max(1, ry * 0.3)} fill="#fff" opacity="0.75" />
              <ellipse cx="132" cy="112" rx={Math.max(2, rx * 0.34)} ry={Math.max(1, ry * 0.3)} fill="#fff" opacity="0.75" />
            </g>

            {/* Og‘iz — gapirganda amplituda bilan ochiladi */}
            <g>
              {state === 'speaking' || mouth.h > 8 ? (
                <ellipse cx="110" cy={168 + mouth.h / 2} rx={17} ry={Math.max(2, mouth.h / 2)} fill={col.core} opacity="0.9" filter="url(#bux-glow)"
                  style={{ transition: 'ry 90ms linear' }} />
              ) : (
                <path d={mouth.d} stroke={col.core} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.9" />
              )}
            </g>

            {/* Holat nishonlari */}
            {state === 'thinking' && (
              <g opacity="0.9">
                {[0, 1, 2].map((i) => (
                  <circle key={i} cx={162 + i * 14} cy={40 - i * 8} r={3 + i} fill={col.core} className="bux-dot" style={{ animationDelay: `${i * 160}ms` }} />
                ))}
              </g>
            )}
            {state === 'warning' && (
              <g filter="url(#bux-glow)">
                <path d="M110 14 l12 20h-24z" fill="#FF4D2E" opacity="0.9" className="bux-pulse" />
                <rect x="108.6" y="21" width="2.8" height="7" rx="1.4" fill="#0b0c0f" />
                <circle cx="110" cy="30.5" r="1.5" fill="#0b0c0f" />
              </g>
            )}
            {(state === 'happy' || state === 'success') && (
              <g opacity="0.95" filter="url(#bux-glow)">
                {[[46, 34], [176, 46], [60, 196], [168, 190]].map(([x, y], i) => (
                  <path key={i} d={`M${x} ${y}l2.4 5.2 5.6.7-4.1 3.8 1 5.5-4.9-2.7-4.9 2.7 1-5.5-4.1-3.8 5.6-.7z`}
                    fill={col.core} className="bux-twinkle" style={{ animationDelay: `${i * 240}ms` }} />
                ))}
              </g>
            )}
          </g>
        </svg>
      </button>

      {/* To‘lqin chizig‘i — mikrofon/gapirish balandligiga javob beradi */}
      <div aria-hidden className="pointer-events-none -mt-2 flex h-14 w-full items-end justify-center gap-[3px] px-4">
        {bars.map((h, i) => (
          <span key={i} className="w-[3px] rounded-full transition-[height,opacity] duration-100"
            style={{
              height: `${Math.round(h * 100)}%`,
              background: `linear-gradient(to top, ${col.core}, ${col.core}00)`,
              opacity: listening || speaking ? 0.35 + h * 0.65 : 0.22,
              boxShadow: listening || speaking ? `0 0 8px ${col.glow}` : 'none',
            }} />
        ))}
      </div>

      {showLabel && (
        <div className="mt-1 flex flex-col items-center gap-1.5">
          <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11.5px] font-semibold backdrop-blur-sm"
            style={{ borderColor: col.ring, background: 'rgba(8,8,8,.55)', color: col.core }}>
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: col.core, animation: 'bux-ping 1.6s ease-out infinite' }} />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full" style={{ background: col.core }} />
            </span>
            {BUX_LABEL[state]}
          </span>
        </div>
      )}
    </div>
  );
}
