'use client';
/**
 * `useEmotion` — emotsiya kontrolleriga React bog‘lanishi.
 *
 * `useSyncExternalStore` ishlatiladi (React 19 tavsiyasi):
 *   • server renderda `null` — gidratatsiya mos kelmay qolmaydi;
 *   • kontroller o‘zgarsa komponent faqat o‘sha holatda qayta chiziladi.
 */
import { useSyncExternalStore } from 'react';
import { emotionController } from '@/lib/emotion-controller';
import type { Emotion } from './emotion';

export interface EmotionView {
  /** Ko‘rinadigan emotsiya (tizim holati ustun bo‘lsa — o‘sha) */
  current: Emotion;
  /** Tizim holati (tinglash/o‘ylash/gapirish) yoki `null` */
  system: 'listening' | 'thinking' | 'speaking' | null;
  /** Dvigatelga to‘g‘ridan-to‘g‘ri murojaat uchun */
  set: (e: Emotion, opts?: { hold?: number; force?: boolean }) => boolean;
}

/** SSR uchun barqaror "bo‘sh" snapshot (obyekt har renderda yangi bo‘lmasin). */
const SERVER_SNAPSHOT = { current: 'idle' as Emotion, system: null, holdUntil: 0, changedAt: 0 };

export function useEmotion(): EmotionView {
  const snap = useSyncExternalStore(
    emotionController.subscribe,
    emotionController.getSnapshot,
    () => SERVER_SNAPSHOT,
  );
  return {
    current: (snap.system ?? snap.current) as Emotion,
    system: snap.system,
    set: (e, opts) => emotionController.set(e, opts),
  };
}
