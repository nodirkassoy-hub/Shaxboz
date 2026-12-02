'use client';
/**
 * ─────────────────────────────────────────────────────────────
 * AI CFO ROBOT AVATARI
 *
 * Kumush bosh, qora shisha ekran, to‘q sariq quloqchin va ko‘zlar.
 * Statik rasm emas — har bir emotsiya SVG bilan chiziladi va CSS bilan
 * jonlanadi, shuning uchun istalgan o‘lchamda tiniq ko‘rinadi va
 * gapirayotganda og‘iz/ko‘z harakati ovozga moslashadi.
 *
 * Emotsiyalar: happy · listening · speaking · thinking · explaining ·
 * surprised · concerned · celebrating · waiting · error
 * ─────────────────────────────────────────────────────────────
 */
import { useId } from 'react';
import { cx } from '@/components/ui';

export type RobotMood =
  | 'happy' | 'listening' | 'speaking' | 'thinking' | 'explaining'
  | 'surprised' | 'concerned' | 'celebrating' | 'waiting' | 'error';

export interface RobotFaceProps {
  mood?: RobotMood;
  /** O‘lcham (px) — avatar joylashgan joyga qarab. */
  size?: number;
  /** Gapirish amplitudasi 0..1 — ovoz balandligiga moslash uchun. */
  amplitude?: number;
  className?: string;
  /** Tinch holatdagi yumshoq pulsatsiya. */
  idle?: boolean;
}

/** Har bir emotsiya uchun ko‘z va og‘iz geometriyasi. */
const FACES: Record<RobotMood, {
  left: string; right: string; mouth: string; mouthFill?: boolean;
  glow?: number; motion?: string; extras?: 'question' | 'sparkle' | 'zzz' | 'wave' | 'dots' | 'hearts' | 'anger' | 'stars' | 'blush';
}> = {
  // Jilmaygan, ko‘zlar yoy shaklida
  happy: { left: 'M13.5 27.5q3.2-4.6 6.4 0', right: 'M28.1 27.5q3.2-4.6 6.4 0', mouth: 'M18.4 34.2q5.6 4.4 11.2 0', glow: 1, motion: 'anim-breathe' },
  // Tinglaydi — ko‘zlar katta, diqqat bilan ochiq
  listening: { left: 'rect 15.12 25.4 2.5 6.9', right: 'rect 29.72 25.4 2.5 6.9', mouth: 'M22.6 35.4h5.8', glow: 1.15, motion: 'anim-listen', extras: 'wave' },
  // Gapiradi — og‘iz ochiq (amplituda bilan o‘zgaradi)
  speaking: { left: 'rect 15.12 26.1 2.5 5.9', right: 'rect 29.72 26.1 2.5 5.9', mouth: 'M21.4 34.4q6.2 3.6 12.4 0', mouthFill: true, glow: 1, motion: 'anim-talk' },
  // O‘ylaydi — ko‘zlar yon tomonga, savol belgilari
  thinking: { left: 'rect 15.12 26.3 2.5 5.7', right: 'rect 29.72 26.3 2.5 5.7', mouth: 'M22.6 35.4a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0', glow: 0.85, motion: 'anim-think', extras: 'question' },
  // Tushuntiradi — faol, ko‘zlar biroz qisilgan
  explaining: { left: 'M16.4 27.6q1.8-2 3.6 0', right: 'M28 27.6q1.8-2 3.6 0', mouth: 'M20.4 34q6.6 4 13.2 0', mouthFill: true, glow: 1.05, motion: 'anim-explain' },
  // Hayrat — katta yumaloq ko‘zlar
  surprised: { left: 'M18 24.6a2.3 2.6 0 1 0 0.01 0', right: 'M30 24.6a2.3 2.6 0 1 0 0.01 0', mouth: 'M24 33.6a3.6 4.2 0 1 0 0.01 0', mouthFill: true, glow: 1.2, motion: 'anim-robot-pop', extras: 'sparkle' },
  // Xavotir — ko‘zlar qiyshiq, og‘iz tushkun
  concerned: { left: 'M16.4 29.6l4.4-2.4', right: 'M32 29.6l-4.4-2.4', mouth: 'M21.6 36.6q5-3.4 10 0', glow: 0.7, motion: 'anim-worry', extras: 'dots' },
  // Bayram — yulduzli ko‘zlar
  celebrating: { left: 'M18.6 26.4l1.15 2.45 2.7.35-1.95 1.85.5 2.65-2.4-1.3-2.4 1.3.5-2.65-1.95-1.85 2.7-.35z', right: 'M30.3 26.4l1.15 2.45 2.7.35-1.95 1.85.5 2.65-2.4-1.3-2.4 1.3.5-2.65-1.95-1.85 2.7-.35z', mouth: 'M18.6 33.8q6.4 6 12.8 0', glow: 1.3, motion: 'anim-celebrate', extras: 'stars' },
  // Kutadi — ko‘zlar yumuq, tinch
  waiting: { left: 'M16.7 28q2.4 2.4 4.8 0', right: 'M28.5 28q2.4 2.4 4.8 0', mouth: 'M22.4 35.4h6.4', glow: 0.75, motion: 'anim-idle', extras: 'zzz' },
  // Xato — ko‘zlar x ko‘rinishida, yorug‘lik pasaygan
  error: { left: 'M17.4 26.6l3.6 3.6M21 26.6l-3.6 3.6', right: 'M28 26.6l3.6 3.6M31.6 26.6l-3.6 3.6', mouth: 'M22.8 36.2q2.2-2 4.4 0', glow: 0.5, motion: 'anim-error', extras: 'anger' },
};

/** Ko‘z shakli: oddiy `path` yoki `rect x y w h` (vertikal tayoqchalar uchun). */
function Eye({ shape, fill, amp = 0 }: { shape: string; fill: string; amp?: number }) {
  if (shape.startsWith('rect ')) {
    const [x, y, w, h] = shape.slice(5).split(' ').map(Number);
    // Amplituda: balandlik 0.6×…1.35× orasida tebranadi (markazdan)
    const hh = h * (0.75 + amp * 0.6);
    const yy = y + (h - hh) / 2;
    return <rect x={x} y={yy} width={w} height={hh} rx={w / 2} stroke="none" fill={fill}
      style={{ transition: 'height 90ms linear, y 90ms linear' }} />;
  }
  return <path d={shape} />;
}

export function RobotFace({ mood = 'waiting', size = 120, amplitude = 0, className, idle = true }: RobotFaceProps) {
  const uid = useId().replace(/:/g, '');
  const f = FACES[mood] ?? FACES.waiting;
  const amp = Math.max(0, Math.min(1, amplitude));
  const eyeGlow = 0.55 + (f.glow ?? 1) * 0.45;
  // Gapirayotganda ko‘z/og‘iz balandligi ovoz amplitudasiga moslashadi
  const speaking = mood === 'speaking' || mood === 'explaining';

  return (
    <div
      className={cx('relative shrink-0 select-none', idle && f.motion, className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`AI CFO robot — ${mood}`}
      data-mood={mood}
    >
      <svg viewBox="0 0 50 50" width={size} height={size} className="overflow-visible">
        <defs>
          <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.45" stopColor="#e6e9ef" />
            <stop offset="1" stopColor="#b9bfca" />
          </linearGradient>
          <linearGradient id={`${uid}-shellDark`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9ced8" /><stop offset="1" stopColor="#8d94a1" />
          </linearGradient>
          <radialGradient id={`${uid}-glass`} cx="0.35" cy="0.25" r="0.9">
            <stop offset="0" stopColor="#2a2d33" />
            <stop offset="0.55" stopColor="#111318" />
            <stop offset="1" stopColor="#05060a" />
          </radialGradient>
          <linearGradient id={`${uid}-orange`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb066" /><stop offset="0.5" stopColor="#ff8a1f" /><stop offset="1" stopColor="#e2620f" />
          </linearGradient>
          <filter id={`${uid}-glow`} filterUnits="userSpaceOnUse" x="0" y="0" width="50" height="50">
            <feGaussianBlur stdDeviation="1.6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id={`${uid}-soft`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>

        {/* orqa yorug‘lik (glow) */}
        <ellipse cx="25" cy="30" rx="19" ry="16" fill="#ff8a1f" opacity={0.10 * eyeGlow} filter={`url(#${uid}-soft)`} />

        {/* quloqchin yoyi */}
        <path d="M7.5 27a17.5 17.5 0 0 1 35 0" fill="none" stroke="#14161a" strokeWidth="4.6" strokeLinecap="round" />
        <path d="M7.5 27a17.5 17.5 0 0 1 35 0" fill="none" stroke={`url(#${uid}-orange)`} strokeWidth="2.2" strokeLinecap="round" opacity=".9" />

        {/* bosh (kumush qobiq) */}
        <ellipse cx="25" cy="29" rx="14.4" ry="13.4" fill={`url(#${uid}-shell)`} />
        <ellipse cx="25" cy="31.5" rx="14.4" ry="10.9" fill={`url(#${uid}-shellDark)`} opacity=".55" />
        {/* ustki yorug‘lik */}
        <ellipse cx="20.5" cy="19.5" rx="7.5" ry="3.4" fill="#fff" opacity=".5" filter={`url(#${uid}-soft)`} />

        {/* ekran */}
        <ellipse cx="25" cy="29.6" rx="11.4" ry="9.9" fill={`url(#${uid}-glass)`} />
        <ellipse cx="25" cy="29.6" rx="11.4" ry="9.9" fill="none" stroke="#2b2f37" strokeWidth=".7" opacity=".9" />

        {/* ko‘zlar */}
        <g stroke={`url(#${uid}-orange)`} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
           fill={mood === 'celebrating' ? `url(#${uid}-orange)` : 'none'}
           filter={`url(#${uid}-glow)`} opacity={eyeGlow}>
          <Eye shape={f.left} fill={`url(#${uid}-orange)`} />
          <Eye shape={f.right} fill={`url(#${uid}-orange)`} />
        </g>

        {/* og‘iz */}
        <g filter={`url(#${uid}-glow)`} opacity={eyeGlow * 0.95}>
          {f.mouthFill
            ? <path d={f.mouth} fill={`url(#${uid}-orange)`} stroke="none" style={{ transformOrigin: '25px 35px', transform: `scaleY(${mood === 'speaking' ? 0.55 + amp * 0.9 : 1})`, transition: 'transform 90ms linear' }} />
            : <path d={f.mouth} stroke={`url(#${uid}-orange)`} strokeWidth="2.1" strokeLinecap="round" fill="none" />}
        </g>

        {/* yonoq yorug‘ligi (ba’zi emotsiyalarda) */}
        {(f.extras === 'blush' || mood === 'happy') && (
          <g opacity=".35"><ellipse cx="15.2" cy="32.6" rx="2.1" ry="1.3" fill="#ff8a1f" /><ellipse cx="34.8" cy="32.6" rx="2.1" ry="1.3" fill="#ff8a1f" /></g>
        )}

        {/* quloqchinlar */}
        <g>
          <circle cx="8.4" cy="28.4" r="4.2" fill="#16181d" />
          <circle cx="8.4" cy="28.4" r="3.1" fill={`url(#${uid}-orange)`} opacity=".92" />
          <circle cx="8.4" cy="28.4" r="1.3" fill="#111214" opacity=".55" />
          <circle cx="41.6" cy="28.4" r="4.2" fill="#16181d" />
          <circle cx="41.6" cy="28.4" r="3.1" fill={`url(#${uid}-orange)`} opacity=".92" />
          <circle cx="41.6" cy="28.4" r="1.3" fill="#111214" opacity=".55" />
        </g>

        {/* rezonans halqasi */}
        <ellipse cx="25" cy="44.4" rx="10.5" ry="1.9" fill="#ff8a1f" opacity={0.16 * eyeGlow} filter={`url(#${uid}-soft)`} />
      </svg>

      {/* emotsiya bezaklari */}
      {f.extras === 'wave' && (
        <g aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="absolute rounded-full bg-accent anim-eq"
              style={{ right: size * 0.02, top: `${28 + i * 14}%`, width: size * 0.055, height: size * 0.055, animationDelay: `${i * 0.15}s` }} />
          ))}
        </g>
      )}
      {f.extras === 'question' && (
        <span aria-hidden className="absolute -top-0.5 right-0 font-bold text-accent anim-float" style={{ fontSize: size * 0.22 }}>?</span>
      )}
      {f.extras === 'sparkle' && (
        <span aria-hidden className="absolute -top-1 right-0 text-accent anim-twinkle" style={{ fontSize: size * 0.2 }}>✦</span>
      )}
      {f.extras === 'zzz' && (
        <span aria-hidden className="absolute -top-1 right-0 font-bold text-accent/70 anim-float" style={{ fontSize: size * 0.16 }}>z z</span>
      )}
      {f.extras === 'stars' && (
        <span aria-hidden className="absolute -top-1.5 right-0 text-accent anim-twinkle" style={{ fontSize: size * 0.18 }}>✦</span>
      )}
      {f.extras === 'hearts' && (
        <span aria-hidden className="absolute -top-1 right-0 text-accent anim-float" style={{ fontSize: size * 0.16 }}>♥</span>
      )}
      {f.extras === 'anger' && (
        <span aria-hidden className="absolute -top-1 right-0 font-bold text-neg" style={{ fontSize: size * 0.2 }}>✕</span>
      )}
      {f.extras === 'dots' && (
        <span aria-hidden className="absolute -top-1 right-0 flex gap-0.5">
          {[0, 1, 2].map((i) => <span key={i} className="h-1 w-1 rounded-full bg-warn anim-eq" style={{ animationDelay: `${i * 0.2}s` }} />)}
        </span>
      )}
    </div>
  );
}

/** Suhbat javobidagi kichik avatar (matn bilan birga). */
export function RobotAvatar({ mood = 'happy', size = 28, className }: { mood?: RobotMood; size?: number; className?: string }) {
  return <RobotFace mood={mood} size={size} idle={false} className={className} />;
}

/** Emotsiya nomlari (UI uchun). */
export const MOOD_LABEL: Record<RobotMood, string> = {
  happy: 'Xursand', listening: 'Tinglayapti', speaking: 'Gapiryapti', thinking: 'O‘ylayapti',
  explaining: 'Tushuntiryapti', surprised: 'Hayron', concerned: 'Xavotirda', celebrating: 'Bayram',
  waiting: 'Kutyapti', error: 'Xatolik',
};

/** Sarlavha yonidagi "ovozli yordamchi" nishoni. */
export function RobotBadge() {
  return (
    <span className="ml-2 inline-flex translate-y-[1px] items-center gap-1 rounded-full border border-accent/30 bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent" />Ovozli
    </span>
  );
}
