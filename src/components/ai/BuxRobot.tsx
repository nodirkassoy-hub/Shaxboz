'use client';
/**
 * ─────────────────────────────────────────────────────────────────────
 * BUXAI — HAQIQIY 3D ROBOT (three.js) + SVG zaxira
 *
 * `createRobotScene` (src/lib/ai/robot3d.ts) WebGL sahnasini quradi va
 * `canvas` ustida ishlaydi. Bu komponent:
 *   • WebGL mavjudligini tekshiradi (telefon/brauzer cheklovlari);
 *   • saytdan chiqib ketilganda sahnani **to‘liq yo‘q qiladi** (xotira);
 *   • oyna o‘lchami o‘zgarganda qayta o‘lchaydi;
 *   • WebGL ishlamasa — oldingi SVG robotga tushadi (funksiya yo‘qolmaydi).
 *
 * Holatlar: idle · listening · thinking · speaking · happy · surprised ·
 * warning · success. Har bir holat ko‘z shakli, rang va harakatni o‘zgartiradi.
 * ─────────────────────────────────────────────────────────────────────
 */
import { useEffect, useRef, useState } from 'react';
import { cx } from '@/components/ui';
import { createRobotScene, type RobotScene, type RobotState3D } from '@/lib/ai/robot3d';
import { BuxRobotSvg, BUX_LABEL, type BuxStateSvg } from './BuxRobotSvg';

export type BuxState = RobotState3D;
export { BUX_LABEL };

export interface BuxRobotProps {
  state: BuxState;
  /** Gapirish/mikrofon balandligi 0..1 */
  amplitude?: number;
  size?: number;
  className?: string;
  /** Robotga bosilganda (mikrofon) */
  onClick?: () => void;
  /** Holat matni ko‘rsatilsinmi */
  showLabel?: boolean;
  /** Past sifat (telefon) — piksel nisbati cheklanadi */
  lowPower?: boolean;
  /** Nur (yorug‘lik hoshiyasi) kuchi 0..1. Kichik nusxada kamaytirish mumkin. */
  glow?: number;
  /** Kadr balandligi/kengligi nisbati (default 1.12) */
  aspect?: number;
  /** Holat yorlig‘ini ko‘rsatish */
  label?: boolean;
}

/** WebGL bor-yo‘qligini bir marta tekshiramiz (har renderda emas). */
function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return false;
    // Ba’zi brauzerlar kontekst beradi, lekin darhol yo‘qotadi
    const lose = (gl as WebGLRenderingContext).getExtension?.('WEBGL_lose_context');
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function BuxRobot({
  state, amplitude = 0, size = 420, className, onClick, showLabel = true, lowPower = false,
  glow = 0.9, aspect = 1.12, label,
}: BuxRobotProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<RobotScene | null>(null);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);
  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setPrefersReduced(mq.matches);
      const on = () => setPrefersReduced(mq.matches);
      mq.addEventListener?.('change', on);
      return () => mq.removeEventListener?.('change', on);
    } catch { return; }
  }, []);

  // WebGL mavjudligini faqat brauzerda aniqlaymiz
  useEffect(() => { setWebgl(detectWebGL()); }, []);

  // Sahna yaratish / yo‘q qilish
  useEffect(() => {
    if (webgl !== true || failed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: RobotScene | null = null;
    try {
      scene = createRobotScene({
        canvas,
        state,
        lowPower: lowPower || prefersReduced,
      });
      sceneRef.current = scene;
      scene.setAmplitude(amplitude);
    } catch {
      setFailed(true);
      return;
    }

    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => sceneRef.current?.resize())
      : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    const onWin = () => sceneRef.current?.resize();
    window.addEventListener('resize', onWin);
    window.addEventListener('orientationchange', onWin);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', onWin);
      window.removeEventListener('orientationchange', onWin);
      scene?.dispose();
      sceneRef.current = null;
    };
    // `state` ataylab ro‘yxatda emas — u alohida effekt bilan yangilanadi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webgl, failed, lowPower, prefersReduced]);

  // Holat va amplituda — sahna qayta qurilmasdan yangilanadi
  useEffect(() => { sceneRef.current?.setState(state); }, [state]);
  useEffect(() => { sceneRef.current?.setAmplitude(amplitude); }, [amplitude]);
  useEffect(() => { sceneRef.current?.setOnTap(onClick ?? null); }, [onClick]);

  // WebGL ishlamasa — SVG zaxira (funksiya to‘liq saqlanadi)
  if (webgl === false || failed) {
    return (
      <BuxRobotSvg
        state={(state as BuxStateSvg)}
        amplitude={amplitude}
        size={size}
        className={className}
        onClick={onClick}
        showLabel={showLabel}
      />
    );
  }

  return (
    <div
      className={cx('relative flex flex-col items-center select-none', className)}
      style={{ width: size }}
      data-bux-3d="1"
      data-bux-state={state}
      role="img"
      aria-label={`BUXAI roboti — ${BUX_LABEL[state]}`}
    >
      {/* Yorug‘lik hoshiyasi */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-0 rounded-full blur-3xl"
        style={{
          background: `radial-gradient(circle at 50% 46%, rgba(255,122,24,${(0.46 * glow).toFixed(2)}), rgba(255,77,46,${(0.14 * glow).toFixed(2)}) 44%, transparent 70%)`,
          opacity: glow,
        }}
      />

      <canvas
        ref={canvasRef}
        onClick={onClick}
        className={cx('relative block w-full touch-manipulation', onClick && 'cursor-pointer')}
        style={{ aspectRatio: `1 / ${aspect}`, height: 'auto' }}
      />

      {/* Holat yorlig‘i */}
      {(label ?? showLabel) && (
        <div className="relative mt-1 flex items-center gap-2 rounded-full border border-white/[.08] bg-black/40 px-3 py-1 backdrop-blur-xl">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: state === 'warning' ? '#FF4D2E' : state === 'success' ? '#2FE0A0' : state === 'thinking' ? '#9C7BFF' : '#FF7900' }}
          />
          <span className="text-[11px] font-medium text-white/60" data-bux-label>{BUX_LABEL[state]}</span>
        </div>
      )}
    </div>
  );
}
