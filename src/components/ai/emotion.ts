/**
 * ─────────────────────────────────────────────────────────────────────
 * BUXAI EMOTSIYA TIZIMI — TURLAR VA KONFIGURATSIYA
 *
 * Robotning 12 holati (foydalanuvchi talab qilgan ro‘yxat):
 *   idle · happy · confused · speaking · confident · sleepy · excited ·
 *   thinking · love · warning · shy · listening · error
 *
 * Har bir holat uchun:
 *   • yuz ifodasi (`BuxFace` komponenti chizadi),
 *   • harakat turi (`MOTION`),
 *   • yorliq matni (o‘zbekcha),
 *   • ovoz segmentlarida qancha turadi (`hold`),
 *   • yorug‘lik rangi.
 *
 * Bu fayl **sof ma’lumot** — React ham, DOM ham yo‘q. Shuning uchun uni
 * serverda ham, testlarda ham, klientda ham ishlatish mumkin.
 * ─────────────────────────────────────────────────────────────────────
 */

/** Robotning barcha emotsiyalari. */
export const EMOTIONS = [
  'idle', 'happy', 'confused', 'speaking', 'confident', 'sleepy',
  'excited', 'thinking', 'love', 'warning', 'shy', 'listening', 'error',
] as const;

export type Emotion = (typeof EMOTIONS)[number];

/** Emotsiya ekanligini tekshirish (server javobini validatsiya qilish uchun). */
export function isEmotion(v: unknown): v is Emotion {
  return typeof v === 'string' && (EMOTIONS as readonly string[]).includes(v);
}

/** Noma’lum qiymatni xavfsiz emotsiyaga keltirish. */
export function toEmotion(v: unknown, fallback: Emotion = 'idle'): Emotion {
  return isEmotion(v) ? v : fallback;
}

/** Yorliqlar — foydalanuvchi ko‘radigan matn (o‘zbek lotin). */
export const EMOTION_LABEL: Record<Emotion, string> = {
  idle: 'AI CFO tayyor',
  happy: 'Xush kelibsiz!',
  confused: 'Savolni aniqlashtiray…',
  speaking: 'AI CFO javob bermoqda…',
  confident: 'Ishonchli tavsiya',
  sleepy: 'Kutish rejimi',
  excited: 'Ajoyib natija!',
  thinking: 'AI CFO o‘ylayapti…',
  love: 'Rahmat!',
  warning: 'Diqqat — moliyaviy xavf',
  shy: 'Tashakkur!',
  listening: 'AI CFO sizni tinglayapti…',
  error: 'Xatolik — qayta urinib ko‘ring',
};

/** Yorug‘lik/aksent rangi (yorliq nuqtasi, halqa, gradient). */
export const EMOTION_COLOR: Record<Emotion, string> = {
  idle: '#FF7900',
  happy: '#FFB23F',
  confused: '#FFA94D',
  speaking: '#FF8A1F',
  confident: '#FFC46B',
  sleepy: '#8A8F98',
  excited: '#FFD24A',
  thinking: '#9C7BFF',
  love: '#FF6B9A',
  warning: '#FF4D2E',
  shy: '#FF9EB5',
  listening: '#2FE0A0',
  error: '#FF4D2E',
};

/**
 * Harakat turi. CSS tomonida `mascot-<motion>` sinfi bor (globals.css).
 * Aylanish/sakrash/miltillash **yo‘q** — faqat mayin transformatsiya.
 */
export type Motion =
  | 'idle' | 'listen' | 'think' | 'talk' | 'happy' | 'warn' | 'success'
  | 'curious' | 'confident' | 'sleepy' | 'excited' | 'love' | 'shy' | 'error';

export const EMOTION_MOTION: Record<Emotion, Motion> = {
  idle: 'idle',
  happy: 'happy',
  confused: 'curious',
  speaking: 'talk',
  confident: 'confident',
  sleepy: 'sleepy',
  excited: 'excited',
  thinking: 'think',
  love: 'love',
  warning: 'warn',
  shy: 'shy',
  listening: 'listen',
  error: 'error',
};

/**
 * Harakatning "og‘irligi" — qancha vaqt ko‘rinib turadi (ms).
 * Ovozli javob segmentlarida ifoda shu vaqt ushlab turiladi, keyin
 * `speaking`ga qaytadi. 0 = darhol almashadi (faqat signallar uchun).
 */
export const EMOTION_HOLD: Record<Emotion, number> = {
  idle: 0,
  happy: 1800,
  confused: 2200,
  speaking: 0,
  confident: 2400,
  sleepy: 0,
  excited: 2200,
  thinking: 0,
  love: 2000,
  warning: 2600,
  shy: 1800,
  listening: 0,
  error: 3000,
};

/**
 * Bir holatdan ikkinchisiga o‘tish ruxsat etilganmi.
 *
 * Maqsad — "sakrab ketish"ning oldini olish: `thinking`dan to‘g‘ridan-to‘g‘ri
 * `excited`ga o‘tish g‘alati ko‘rinadi, avval `speaking` bo‘lishi kerak.
 * Bu qoidalar animatsion konfliktni ham yo‘qotadi.
 */
export const BLOCKED_TRANSITIONS: Partial<Record<Emotion, Emotion[]>> = {
  thinking: ['excited', 'love', 'shy', 'happy'],
  sleepy: ['excited', 'love', 'shy'],
};

/** O‘tish ruxsat etilganini tekshirish. */
export function canTransition(from: Emotion | null, to: Emotion): boolean {
  if (!from || from === to) return true;
  return !(BLOCKED_TRANSITIONS[from] || []).includes(to);
}

/**
 * Ish vaqti (ms): avtomatik `idle`ga qaytish uchun.
 * `0` — avtomatik qaytmaydi (faqat tashqi signal bilan).
 */
export const EMOTION_TIMEOUT: Partial<Record<Emotion, number>> = {
  happy: 4000,
  confused: 5000,
  excited: 4500,
  love: 4000,
  shy: 4000,
  warning: 8000,
  confident: 6000,
  listening: 0,
  thinking: 0,
  speaking: 0,
  error: 6000,
  sleepy: 0,
  idle: 0,
};
