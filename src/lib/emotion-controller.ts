'use client';
/**
 * ─────────────────────────────────────────────────────────────────────
 * EMOTSIYA KONTROLLERI — markazlashgan holat boshqaruvi
 *
 * Muammo: robot holatini `Chat`, `AiPage`, ovoz tizimi va ovoz segmentlari
 * bir vaqtda o‘zgartirsa — animatsiyalar to‘qnashadi ("miltillash").
 *
 * Yechim: bitta `EmotionController`. Unda:
 *   • **ustuvorlik** (priority) — `speaking`/`listening` kabi tizim
 *     holatlari oddiy emotsiyadan baland turadi;
 *   • **qulf** (hold) — segment tugaguncha holat o‘zgarmaydi;
 *   • **avtomatik qaytish** — `idle`ga o‘tish taymeri;
 *   • **taqiqlangan o‘tishlar** — `thinking`dan to‘g‘ridan-to‘g‘ri
 *     `excited`ga sakrash yo‘q (odamga o‘xshamaydi);
 *   • **abonentlar** — React `useSyncExternalStore` uchun.
 *
 * Kontroller React’dan mustaqil (sof TS) — shuning uchun uni node’da
 * to‘g‘ridan-to‘g‘ri test qilish mumkin.
 * ─────────────────────────────────────────────────────────────────────
 */
import {
  canTransition, EMOTION_HOLD, EMOTION_TIMEOUT,
  type Emotion,
} from '@/components/ai/emotion';

/** Tizim holatlarining ustuvorligi (kattasi kuchliroq). */
const PRIORITY: Record<Emotion, number> = {
  error: 100,
  listening: 90,
  speaking: 80,
  thinking: 70,
  warning: 60,
  excited: 50,
  love: 45,
  shy: 44,
  confident: 40,
  happy: 30,
  confused: 25,
  sleepy: 20,
  idle: 0,
};

export interface EmotionState {
  /** Joriy emotsiya */
  current: Emotion;
  /** Tizim holati (listening/thinking/speaking) — emotsiyadan ustun */
  system: 'listening' | 'thinking' | 'speaking' | null;
  /** Segment qulfi tugash vaqti (ms, `performance.now()` bo‘yicha) */
  holdUntil: number;
  /** Oxirgi o‘zgarish vaqti */
  changedAt: number;
}

type Listener = () => void;

/** Vaqt manbai — testda almashtiriladi. */
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export class EmotionController {
  private state: EmotionState = { current: 'idle', system: null, holdUntil: 0, changedAt: 0 };
  private listeners = new Set<Listener>();
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  /** Tizim holati tugagach qaytadigan emotsiya */
  private afterSystem: Emotion = 'idle';
  /** Segment navbati: [emotsiya, davomiylik] */
  private queue: { emotion: Emotion; hold: number }[] = [];
  private queueTimer: ReturnType<typeof setTimeout> | null = null;

  /* ── React / tashqi obuna ──────────────────────────────────── */

  subscribe = (fn: Listener): (() => void) => {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  };

  getSnapshot = (): EmotionState => this.state;

  private emit(patch: Partial<EmotionState>) {
    this.state = { ...this.state, ...patch, changedAt: now() };
    for (const fn of this.listeners) fn();
  }

  /** Ko‘rinadigan (samarali) emotsiya — tizim holati ustun. */
  effective(): Emotion {
    return this.state.system ?? this.state.current;
  }

  /* ── Asosiy API ────────────────────────────────────────────── */

  /**
   * Emotsiyani so‘rash.
   *
   * @param emotion  istalgan emotsiya
   * @param opts.hold  shu emotsiyani ushlab turish (ms)
   * @param opts.force ustuvorlikni chetlab o‘tish (masalan, xatolik)
   * @returns qabul qilindi mi
   */
  set(emotion: Emotion, opts: { hold?: number; force?: boolean } = {}): boolean {
    const cur = this.effective();
    if (emotion === cur) {
      if (opts.hold) this.applyHold(opts.hold);
      return false;
    }
    // Segment qulfi: `force` bo‘lmasa qulf tugamaguncha o‘zgarmaymiz —
    // aks holda ifoda "miltillab" ketadi.
    if (!opts.force && now() < this.state.holdUntil) return false;
    // Tizim holati faol bo‘lsa, faqat kuchliroq signal uni buzadi.
    // `listening` — eng qat’iy: foydalanuvchi gapirayotganda robot ifoda
    // o‘zgartirmaydi (e’tibor to‘liq tinglashda bo‘lishi kerak).
    if (!opts.force && this.state.system) {
      if (this.state.system === 'listening') return false;
      if (PRIORITY[emotion] <= PRIORITY[this.state.system]) return false;
    }
    // O‘tish qoidasi
    if (!opts.force && !canTransition(cur, emotion)) return false;

    this.clearIdleTimer();
    const hold = opts.hold ?? EMOTION_HOLD[emotion];
    this.emit({ current: emotion, holdUntil: hold ? now() + hold : 0 });

    if (hold) this.applyHold(hold);
    this.scheduleIdle(emotion);
    return true;
  }

  /** Tizim holati: tinglash / o‘ylash / gapirish. */
  setSystem(system: 'listening' | 'thinking' | 'speaking' | null): void {
    const prev = this.state.system;
    if (prev === system) return;
    this.clearIdleTimer();
    if (system) {
      // Tizimga kirishda joriy emotsiyani eslab qolamiz
      if (!prev) this.afterSystem = this.state.current;
      this.emit({ system, holdUntil: 0 });
    } else {
      // Tizimdan chiqish — oldingi emotsiyaga qaytamiz
      this.emit({ system: null, current: this.afterSystem, holdUntil: 0 });
      this.scheduleIdle(this.afterSystem);
    }
  }

  /**
   * Ovozli javob segmentlari navbati.
   *
   * Muhim: ifodalar **tasodifiy** almashmaydi. Gemini javobidagi
   * `segments` massivi (`text` + `emotion`) shu yerga uzatiladi —
   * har bir segment o‘qilayotganda robot o‘sha emotsiyani ko‘rsatadi.
   */
  playSegments(segments: { emotion: Emotion; hold: number }[]): void {
    this.stopQueue();
    this.queue = segments.map((s) => ({ emotion: s.emotion, hold: Math.max(600, s.hold) }));
    const next = () => {
      const head = this.queue.shift();
      if (!head) { this.queueTimer = null; return; }
      // Segment ichida `speaking` tizim holati saqlanadi, ifoda almashadi
      this.state = { ...this.state, current: head.emotion, holdUntil: now() + head.hold, changedAt: now() };
      for (const fn of this.listeners) fn();
      this.queueTimer = setTimeout(next, head.hold);
    };
    next();
  }

  /** Navbatni to‘xtatish (foydalanuvchi gapini bo‘lsa). */
  stopQueue(): void {
    if (this.queueTimer) { clearTimeout(this.queueTimer); this.queueTimer = null; }
    this.queue = [];
  }

  /** Hamma narsani to‘xtatib, `idle`ga qaytish — "robot qotib qolmasin". */
  reset(): void {
    this.stopQueue();
    this.clearIdleTimer();
    this.clearHoldTimer();
    this.afterSystem = 'idle';
    this.emit({ current: 'idle', system: null, holdUntil: 0 });
  }

  dispose(): void {
    this.reset();
    this.listeners.clear();
  }

  /* ── Ichki yordamchilar ───────────────────────────────────── */

  private applyHold(hold: number) {
    this.clearHoldTimer();
    this.emit({ holdUntil: now() + hold });
    this.holdTimer = setTimeout(() => {
      this.holdTimer = null;
      this.emit({ holdUntil: 0 });
    }, hold + 20);
  }

  private clearHoldTimer() {
    if (this.holdTimer) { clearTimeout(this.holdTimer); this.holdTimer = null; }
  }

  private scheduleIdle(emotion: Emotion) {
    this.clearIdleTimer();
    const t = EMOTION_TIMEOUT[emotion];
    if (!t) return;
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (this.state.system) return; // tizim holati faol —tegmaymiz
      // Tinch holatga: `idle` yoki uzoq kutishda `sleepy`
      const next: Emotion = emotion === 'sleepy' ? 'sleepy' : 'idle';
      this.emit({ current: next, holdUntil: 0 });
      this.scheduleIdle(next);
    }, t);
  }

  private clearIdleTimer() {
    if (this.idleTimer) { clearTimeout(this.idleTimer); this.idleTimer = null; }
  }
}

/** Global nusxa — butun ilova bitta kontrollerdan foydalanadi. */
export const emotionController = new EmotionController();

/**
 * Ekran ko‘rinmasa (tab yashirilgan) — taymerlarni to‘xtatamiz.
 * `idle`ga qaytish orqaga qolsa ham, robot "qotib" qolmaydi.
 */
export function pauseOnHidden(ctrl: EmotionController = emotionController): () => void {
  if (typeof document === 'undefined') return () => {};
  const onVis = () => { if (document.hidden) ctrl.setSystem(null); };
  document.addEventListener('visibilitychange', onVis);
  return () => document.removeEventListener('visibilitychange', onVis);
}
