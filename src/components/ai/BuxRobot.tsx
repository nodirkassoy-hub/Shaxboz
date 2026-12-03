'use client';
/**
 * ─────────────────────────────────────────────────────────────────────
 * BUXAI — RASMGA ASOSLANGAN MASKOT
 *
 * Yagona rasmiy maskot — `public/buxai/robot.webp` (zaxira: `.png`).
 * Komponent **hech qanday** qo‘shimcha halqa, poydevor, platforma yoki
 * robot ustidagi yorug‘lik qo‘shmaydi: faqat rasm, original nisbatda,
 * `object-fit: contain` bilan.
 *
 * **10 TA YUZ IFODASI** (`BuxFace` — asl visor geometriyasida chiziladi):
 *   happy · confused · speaking · confident · sleepy · excited · thinking ·
 *   love · warning · shy  (+ listening · error · idle)
 *
 * Har bir ifoda uchun **o‘z animatsiyasi** bor (`mascot-*` sinflari):
 *
 *   idle      — sekin nafas, deyarli sezilmaydigan suzish
 *   listening — bir oz yaqinlashadi va yengil tebranadi
 *   thinking  — sekin chapga-o‘ngga egilish
 *   speaking  — ovoz balandligiga (`amplitude`) mos tebranish
 *   happy     — yumshoq ko‘tarilish
 *   warning   — qisqa, xushmuomala silkinish
 *   … va h.k. Aylanish/sakrash/miltillash yo‘q.
 *
 * Rasm o‘zgarmaydi: ifodalar **faqat visor ustiga** chiziladi, keyin
 * asl ko‘zlar to‘sish qatlami bilan yopiladi (qarang: `BuxFace.tsx`).
 *
 * Rasm yuklanmasa — **boshqa robot chizilmaydi** (bu taqiqlangan): o‘rniga
 * brend belgisi `B` va qisqa izoh ko‘rsatiladi, AI CFO funksiyasi esa
 * to‘liq ishlashda davom etadi.
 * ─────────────────────────────────────────────────────────────────────
 */
import { useEffect, useRef, useState } from 'react';
import { cx } from '@/components/ui';
import { BuxFace } from './BuxFace';
import { EMOTION_COLOR, EMOTION_LABEL, EMOTION_MOTION, type Emotion } from './emotion';

/**
 * Maskot holati — endi **emotsiya** bilan bir xil.
 * Eski `BuxState` nomi saqlanadi (boshqa modullar ishlatadi), lekin
 * qiymatlar to‘liq emotsiya ro‘yxati.
 */
export type BuxState = Emotion;

export const BUX_LABEL: Record<BuxState, string> = EMOTION_LABEL;

export interface BuxRobotProps {
  state: BuxState;
  /** Gapirish/mikrofon balandligi 0..1 — tebranish kuchini belgilaydi */
  amplitude?: number;
  /** Maksimal kenglik (px). Balandlik nisbatdan kelib chiqadi. */
  size?: number;
  className?: string;
  /** Robotga bosilganda (mikrofon) */
  onClick?: () => void;
  /** Holat yorlig‘ini ko‘rsatish */
  showLabel?: boolean;
  /**
   * Rasm ostidagi juda mayin yorug‘lik kuchi 0..1. `0` — butunlay o‘chiq.
   * Bu **robot ustidagi** nur emas: faqat orqa fonda turgan yumshoq dog‘,
   * rasmning o‘zi hech qanday filtr/nur olmaydi.
   */
  glow?: number;
  /** Rasm kengligi/balandligi nisbati (default: haqiqiy rasm nisbati) */
  aspect?: number;
  /** Holat yorlig‘ini majburan ko‘rsatish/yashirish */
  label?: boolean;
  /**
   * Maksimal balandlik (vh). Rasm baland (nisbat 0.63) — telefonda ekranni
   * to‘ldirib yubormasligi uchun balandlik cheklanadi. `object-fit: contain`
   * tufayli robot **hech qachon** kesilmaydi, faqat kichrayadi.
   */
  maxVh?: number;
}

/** Rasmning haqiqiy nisbati (819×1292) — `object-fit` cho‘zmasligi uchun. */
const IMG_ASPECT = 1292 / 819;

/**
 * Kichik nusxalar (avatar, 72px gacha) uchun rasmdan faqat **bosh** qismi
 * ko‘rsatiladi: butun tanani 32px ga siqqanda yuz o‘qilmay qoladi. Rasmdagi
 * bosh o‘lchamlari: x 8…698 (kenglik 690), y 9…600 (balandlik 591).
 * Shu bilan avatar ham o‘sha rasmiy maskotning yuzi bo‘lib qoladi — boshqa
 * robot chizilmaydi.
 */
const HEAD = { w: 690, h: 591, x: 8, y: 9, imgW: 819, imgH: 1292 } as const;
const HEAD_ASPECT = HEAD.w / HEAD.h;             // 1.167 — avatar o‘rami
const HEAD_ZOOM = HEAD.imgW / HEAD.w;            // 1.187 — rasm necha marta kattalashtiriladi
const HEAD_LEFT = (-HEAD.x / HEAD.w) * 100;      // -1.16%
const HEAD_TOP = (-HEAD.y / HEAD.w) * 100;       // -1.30% (kenglikka nisbatan)

/** Emotsiya → CSS animatsiya sinfi (globals.css dagi `mascot-*`). */
const MOTION_CLASS: Record<Emotion, string> = {
  idle: 'mascot-idle',
  listening: 'mascot-listen',
  thinking: 'mascot-think',
  speaking: 'mascot-talk',
  happy: 'mascot-happy',
  warning: 'mascot-warn',
  confused: 'mascot-curious',
  confident: 'mascot-confident',
  sleepy: 'mascot-sleepy',
  excited: 'mascot-excited',
  love: 'mascot-love',
  shy: 'mascot-shy',
  error: 'mascot-error',
};

/** Emotsiya → harakat turi (yorug‘lik rangi va tezligi uchun). */
const motion = (e: Emotion) => EMOTION_MOTION[e];

export function BuxRobot({
  state, amplitude = 0, size = 420, className, onClick, showLabel = true,
  glow = 0.5, aspect = IMG_ASPECT, label, maxVh = 78,
}: BuxRobotProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [reduced, setReduced] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Kichik nusxada (avatar) yorug‘lik va harakat kamayadi
  const small = size <= 72;
  const amp = Math.max(0, Math.min(1, amplitude));

  // `prefers-reduced-motion` — harakat butunlay o‘chadi
  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReduced(mq.matches);
      const on = () => setReduced(mq.matches);
      mq.addEventListener?.('change', on);
      return () => mq.removeEventListener?.('change', on);
    } catch { return; }
  }, []);

  // Keshdan darhol yuklangan bo‘lsa (onLoad o‘tib ketmasin)
  useEffect(() => {
    const el = imgRef.current;
    if (el?.complete && el.naturalWidth > 0) setLoaded(true);
  }, []);

  // Rasm yuklanmasa — boshqa robot chizilmaydi, qisqa izoh ko‘rsatiladi
  if (failed) {
    return (
      <div
        className={cx('flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/[.07] bg-white/[.03] p-4 text-center', className)}
        style={{ width: size, minHeight: Math.round(size * 0.6) }}
        data-bux-mascot="error"
        data-bux-state={state}
        role="img"
        aria-label="BUXAI maskoti yuklanmadi"
      >
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500 text-[17px] font-black text-black">B</span>
        <p className="text-[11.5px] leading-snug text-white/45">Maskot rasmi yuklanmadi.<br />AI CFO ishlashda davom etadi.</p>
      </div>
    );
  }

  /**
   * Yakuniy o‘lcham. Ikki cheklov bor: `size` (px) va `maxVh` (ekran balandligi).
   * `contain` bilan rasm hech qachon kesilmaydi/cho‘zilmaydi, lekin o‘ram ham
   * rasmga mos bo‘lishi kerak — aks holda yon tomonlarda bo‘sh joy qoladi.
   */
  const vhWidth = (maxVh / 100) * 0.634; // 1vh ga to‘g‘ri keladigan rasm kengligi
  const boxWidth = `min(${size}px, ${(vhWidth * 100).toFixed(2)}vh)`;

  return (
    <div
      className={cx('relative flex select-none flex-col items-center', className)}
      style={{ width: '100%', maxWidth: small ? size : boxWidth }}
      data-bux-mascot="1"
      data-bux-state={state}
      role={onClick ? 'group' : 'img'}
      aria-label={`BUXAI roboti — ${BUX_LABEL[state]}`}
    >
      {/*
        Rasm o‘rami. `paddingBottom` o‘rniga aniq nisbat berilgan — shu bilan
        yuklanish paytida sahifa sakramaydi (CLS 0).
      */}
      <div
        className="relative w-full overflow-hidden"
        style={{
          aspectRatio: small ? String(HEAD_ASPECT) : `${1 / aspect}`,
          borderRadius: small ? '9999px' : undefined,
        }}
        onClick={onClick}
        {...(onClick ? { role: 'button', tabIndex: 0, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } } : {})}
      >
        {/* Mayin orqa yorug‘lik — rasm OSTIDA, robot ustida emas */}
        {glow > 0 && !small && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[6%] bottom-[4%] top-[10%] -z-10 rounded-full blur-3xl"
            style={{
              background: `radial-gradient(circle at 50% 62%, rgba(255,122,24,${(0.16 * glow).toFixed(3)}), transparent 68%)`,
            }}
          />
        )}

        {/*
          Rasm va yuz — **bitta o‘ramda**. Shuning uchun yuz ifodasi rasm
          bilan bir xil masshtabda, bir xil `object-contain` qoidasida
          chiziladi: hech qachon siljimaydi yoki cho‘zilmaydi.
        */}
        <div
          className={cx('absolute transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0',
            small ? 'left-0 top-0' : 'inset-0')}
          style={small ? {
            width: `${(HEAD_ZOOM * 100).toFixed(2)}%`,
            left: `${HEAD_LEFT.toFixed(2)}%`,
            top: `${HEAD_TOP.toFixed(2)}%`,
            aspectRatio: '819 / 1292',
          } : { inset: 0 }}
        >
          <picture>
            <source srcSet="/buxai/robot.webp" type="image/webp" />
            <img
              ref={imgRef}
              src="/buxai/robot.png"
              alt=""
              aria-hidden
              width={819}
              height={1292}
              draggable={false}
              decoding="async"
              loading="eager"
              fetchPriority="high"
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              className={cx(
                'absolute inset-0 h-full w-full',
                small ? 'object-cover object-top' : 'object-contain',
                onClick && 'cursor-pointer',
                !reduced && MOTION_CLASS[state],
              )}
              style={{
                ['--mascot-amp' as string]: amp.toFixed(3),
                transformOrigin: '50% 88%',
                willChange: 'transform',
              }}
            />
          </picture>

          {/* YUZ QATLAMI — 10 ta ifoda, asl visor ustida */}
          <BuxFace emotion={state} amplitude={amp} still={reduced} />
        </div>

        {/* Yuklanish indikatori — rasm kelguncha bo‘sh joy ko‘rinmaydi */}
        {!loaded && (
          <div aria-hidden className="absolute inset-0 grid place-items-center">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-orange-500/25 border-t-orange-500" />
          </div>
        )}
      </div>

      {(label ?? showLabel) && !small && (
        <div className="relative mt-1 flex items-center gap-2 rounded-full border border-white/[.08] bg-black/40 px-3 py-1 backdrop-blur-xl">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: EMOTION_COLOR[state] }}
          />
          <span className="text-[11px] font-medium text-white/60" data-bux-label>{BUX_LABEL[state]}</span>
        </div>
      )}
    </div>
  );
}
