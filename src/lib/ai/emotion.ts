/**
 * ─────────────────────────────────────────────────────────────────────
 * GEMINI EMOTSIYA ANIQLASH — SERVER TOMONI
 *
 * Ikki vazifa:
 *   1. Foydalanuvchi savolidan **matn tahlili** bilan emotsiya taxmin
 *      qilish (Gemini javobini kutmasdan, darhol — robot "o‘ylayapti"
 *      holatiga o‘tishi uchun).
 *   2. Gemini javobining **ohangini** emotsiyaga aylantirish +
 *      ovozli segmentlarga bo‘lish (`segments`).
 *
 * Nega segmentlar: uzoq javob 4 daqiqa bir xil ifoda bilan o‘qilsa —
 * robot "jonli" ko‘rinmaydi. Javob gaplarga bo‘linadi va har bir gap
 * o‘z emotsiyasini oladi (masalan: "Fakt: foyda o‘sdi" → EXCITED,
 * "Ammo muddati o‘tgan qarz bor" → WARNING).
 *
 * MUHIM: emotsiya **tasodifiy tanlanmaydi** — faqat matn mazmunidan.
 * Kalit hech qachon brauzerga chiqmaydi.
 * ─────────────────────────────────────────────────────────────────────
 */
import { EMOTIONS, isEmotion, type Emotion } from '@/components/ai/emotion';

/** Gemini qaytaradigan, lekin biz ishlatadigan qismi. */
export interface EmotionHint {
  emotion: Emotion;
  /** 0..1 — animatsiya kuchi */
  intensity: number;
  /** Nima uchun shu emotsiya (UI'da ko‘rsatilishi mumkin, majburiy emas) */
  reason: string;
}

export interface SpeechSegment {
  text: string;
  emotion: Emotion;
  /** Shu segment o‘qilishining taxminiy davomiyligi (ms) */
  hold: number;
}

export interface EmotionAnalysis {
  /** Javobning umumiy ohangi */
  emotion: Emotion;
  intensity: number;
  /** Ovozli o‘qish segmentlari */
  segments: SpeechSegment[];
  /** Tahlil manbasi — UI'da ochiq ko‘rsatiladi */
  source: 'gemini' | 'heuristic';
}

/* ── 1. SAVOLDAN EMOTSIYA (tez, Gemini'siz) ──────────────────── */

/**
 * Foydalanuvchi savolidan emotsiya taxmini.
 *
 * Bu **javob emas** — faqat robotning darhol ko‘rsatadigan ifodasi:
 * savol tushunarsiz bo‘lsa `confused`, minnatdorchilik bo‘lsa `shy`,
 * xavfli mavzu bo‘lsa `warning`.
 */
export function emotionForQuestion(q: string): Emotion {
  const s = q.toLowerCase().trim();
  if (!s) return 'idle';

  // Minnatdorchilik / maqtov → uyatchan
  if (/(rahmat|tashakkur|zo‘r|zor|aqlli|yaxshi ishlading|ofarin|молодец|спасибо|thanks|thank you|great job|awesome)/.test(s)) return 'shy';

  // Salomlashuv → xursand
  if (/^(salom|assalom|hayrli|hello|hi |hey |привет|здравствуй)/.test(s)) return 'happy';

  // Xavf / muammo / zarar → ogohlantirish
  if (/(zarar|yo‘qotish|yokotish|xato|aldov|firib|qarz|jarima|soliq jarima|tekshiruv|risk|xavf|убыт|ошибк|мошенн|штраф|loss|fraud|penalty)/.test(s)) return 'warning';

  // Nima uchun / qanday / tushuntir → o‘ylash
  if (/(nega|nima uchun|qanday|qanaqa|tushuntir|izohla|почему|как |объясни|why|how |explain)/.test(s)) return 'thinking';

  // O‘sish / rekord / foyda → hayajon
  if (/(o‘sdi|osdi|rekord|foyda|daromad|ko‘paydi|рост|прибыль|рекорд|growth|profit|record)/.test(s)) return 'excited';

  // Noaniq / qisqa savol → chalkash
  if (s.split(/\s+/).length <= 2 && s.length < 18) return 'confused';

  // Odatiy moliyaviy savol → ishonchli
  if (/(balans|hisobot|prognoz|byudjet|pul oqimi|баланс|отчёт|прогноз|бюджет|balance|report|forecast|budget)/.test(s)) return 'confident';

  return 'thinking';
}

/* ── 2. JAVOBDAN EMOTSIYA + SEGMENTLAR ───────────────────────── */

/** Gap chegaralari (uch tilda ham). */
const SENTENCE_SPLIT = /(?<=[.!?…])\s+/;

/**
 * Matnni ovoz segmentlariga bo‘lish.
 *
 * Qoidalar:
 *   • jadval qatorlari ovozda o‘qilmaydi;
 *   • 220 belgidan uzun gap bo‘laklarga bo‘linadi (nafas olish);
 *   • har bir segmentga **o‘z** emotsiyasi beriladi.
 */
export function splitSegments(text: string, base: Emotion, intensity = 0.6): SpeechSegment[] {
  const clean = text
    .replace(/\|/g, ' ')          // jadval ustunlari
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];

  const raw = clean.split(SENTENCE_SPLIT).flatMap((s) => {
    if (s.length <= 220) return [s];
    // Uzun gapni bo‘laklarga ajratamiz
    const parts: string[] = [];
    let rest = s;
    while (rest.length > 220) {
      const cut = rest.lastIndexOf(',', 200);
      const at = cut > 80 ? cut + 1 : 200;
      parts.push(rest.slice(0, at).trim());
      rest = rest.slice(at).trim();
    }
    if (rest) parts.push(rest);
    return parts;
  }).filter((s) => s.length > 1);

  return raw.map((t) => {
    const e = emotionForSegment(t, base);
    return {
      text: t,
      emotion: e,
      hold: Math.max(900, Math.round((t.length / 14) * 1000)), // ~14 belgi/sekund
    };
  }).map((s) => ({ ...s, hold: Math.min(9000, s.hold) }));
}

/** Bitta gapning ohangi. */
export function emotionForSegment(sentence: string, base: Emotion): Emotion {
  const s = sentence.toLowerCase();

  // Tavsiya gapi — "qarzdor" so‘zi bo‘lsa ham xavf emas, ishonchli ohang.
  // (Masalan: "Tavsiya: eng katta qarzdorlarga qo‘ng‘iroq qiling")
  if (/^(tavsiya|maslahat|recommend|рекоменд|совет)\b/.test(s)) return 'confident';

  // Xavf haqidagi gap — har doim ogohlantirish
  if (/(xavf|diqqat|zarar|yo‘qotish|muddati o‘tgan|qarz|jarima|risk|убыт|потер|штраф|долг|авар)/.test(s)) return 'warning';
  // Katta yutuq
  if (/(rekord|eng yuqori|sezilarli o‘sdi|ikki barobar|\+ ?\d{2,} ?%|рост|рекорд)/.test(s)) return 'excited';
  // Raqamli fakt — ishonchli ohang
  if (/(fakt:|факт:|mln|mlrd|млн|млрд|so‘m|сум)/.test(s)) return base === 'warning' ? 'confident' : 'confident';
  // Tavsiya
  if (/(tavsiya|maslahat|tavsiya etaman|рекоменд|совет|recommend)/.test(s)) return 'confident';
  // Minnatdorchilik
  if (/(rahmat|спасибо|thank)/.test(s)) return 'shy';
  // Savol ohangi
  if (/\?/.test(s)) return 'confused';

  return base;
}

/**
 * Gemini javobidan emotsiya tahlili.
 *
 * @param answer  Gemini yozgan matn
 * @param hint    Gemini bergan `emotion` (agar bo‘lsa)
 * @param intensity  animatsiya kuchi 0..1
 */
export function analyseAnswer(answer: string, hint: unknown, intensity: unknown): EmotionAnalysis {
  // Gemini "EXCITED"/"Warning"/"thrilled" kabi qiymatlar berishi mumkin —
  // ularni normalizatsiya qilamiz, aks holda emotsiya yo‘qoladi.
  const norm = normalizeEmotion(hint);
  const base = norm ?? emotionForAnswerText(answer);
  const inten = typeof intensity === 'number' && Number.isFinite(intensity)
    ? Math.max(0, Math.min(1, intensity))
    : 0.6;
  return {
    emotion: base,
    intensity: inten,
    segments: splitSegments(answer, base, inten),
    source: norm ? 'gemini' : 'heuristic',
  };
}

/** Javob matnidan umumiy ohang (Gemini `emotion` bermasa). */
export function emotionForAnswerText(text: string): Emotion {
  const s = text.toLowerCase();
  if (/(xavf|diqqat|zarar|yo‘qotish|jarima|muddati o‘tgan|risk)/.test(s)) return 'warning';
  if (/(rekord|ajoyib|zo‘r natija|yuqori o‘sish|baraka)/.test(s)) return 'excited';
  if (/(rahmat|tashakkur)/.test(s)) return 'love';
  if (/(tavsiya|maslahat beraman|tavsiya etaman)/.test(s)) return 'confident';
  if (/(aniq emas|ma’lumot yo‘q|yetarli ma’lumot)/.test(s)) return 'confused';
  return 'happy';
}

/* ── 3. GEMINI UCHUN PROMPT ──────────────────────────────────── */

/**
 * Tizim promptiga qo‘shiladigan emotsiya qismi.
 *
 * Gemini javobni JSON sifatida qaytaradi:
 * `{ "answer": "...", "emotion": "EXCITED", "speech_text": "...", "language": "uz" }`
 */
export function emotionSystemPrompt(): string {
  return `

EMOTSIYA VA OVOZ (qat'iy qoidalar):
1. Javobni FAQAT JSON obyekt sifatida qaytar:
   {"answer": "matn", "emotion": "HAPPY", "speech_text": "ovoz uchun matn", "language": "uz", "intensity": 0.7}
2. "emotion" quyidagilardan biri bo'lishi SHART:
   ${EMOTIONS.filter((e) => e !== 'listening' && e !== 'thinking' && e !== 'speaking').join(' | ')}
3. Emotsiyani **javobning mazmuniga** qarab tanla — tasodifiy tanlama:
   • foyda o'sdi, rekord, yaxshi natija → EXCITED
   • zarar, xavf, jarima, muddati o'tgan qarz → WARNING
   • ishonchli tavsiya, aniq reja → CONFIDENT
   • rahmat, maqtov → SHY yoki LOVE
   • ma'lumot yetarli emas, aniqlashtirish kerak → CONFUSED
   • oddiy salomlashuv, xushxabar → HAPPY
4. "speech_text" — ovozda o'qiladigan tabiiy matn. Jadval, yulduzcha, belgi
   ishlatma. Sonlarni so'z bilan emas, raqam bilan yoz ("553,0 mln so'm").
5. "language" — foydalanuvchi qaysi tilda yozgan bo'lsa: "uz", "ru" yoki "en".
   Javob ham o'sha tilda bo'lishi kerak.
6. "intensity" — 0.0 dan 1.0 gacha: qanchalik kuchli emotsiya (xotirjam
   tahlil = 0.3, ajoyib yangilik = 0.9).
7. Javobda **faqat** berilgan raqamlarni ishlat. Yangi raqam o'ylab topma.`;
}

/**
 * Gemini javobini (JSON yoki oddiy matn) xavfsiz tahlil qilish.
 * Buzilgan JSON butun suhbatni yiqitmaydi — oddiy matn sifatida olinadi.
 */
export function parseGeminiPayload(raw: string): {
  answer: string;
  speech: string;
  emotion: unknown;
  language: string;
  intensity: unknown;
} {
  const text = String(raw || '').trim();
  const jsonStart = text.indexOf('{');
  const jsonEnd = text.lastIndexOf('}');
  if (jsonStart >= 0 && jsonEnd > jsonStart) {
    try {
      const obj = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as Record<string, unknown>;
      const answer = typeof obj.answer === 'string' ? obj.answer : '';
      const speech = typeof obj.speech_text === 'string' ? obj.speech_text : answer;
      const language = typeof obj.language === 'string' ? obj.language.slice(0, 2).toLowerCase() : 'uz';
      return { answer, speech, emotion: obj.emotion, language, intensity: obj.intensity };
    } catch {
      // JSON buzuq — pastdagi oddiy matn yo‘lidan foydalanamiz
    }
  }
  return { answer: text, speech: text, emotion: null, language: 'uz', intensity: null };
}

/** Gemini "emotion" qiymatini normalizatsiya qilish (katta harflar, sinonimlar). */
export function normalizeEmotion(v: unknown): Emotion | null {
  if (typeof v !== 'string') return null;
  const k = v.trim().toLowerCase();
  if (isEmotion(k)) return k;
  const alias: Record<string, Emotion> = {
    joy: 'happy', joyful: 'happy', greeting: 'happy', neutral: 'idle',
    sad: 'confused', puzzled: 'confused', uncertain: 'confused',
    serious: 'warning', alert: 'warning', danger: 'warning', risk: 'warning',
    proud: 'confident', sure: 'confident', assertive: 'confident',
    amazed: 'excited', thrilled: 'excited', excited: 'excited',
    grateful: 'love', affectionate: 'love', friendly: 'love',
    bashful: 'shy', sweet: 'shy', thankful: 'shy', embarrassed: 'shy',
    bored: 'sleepy', tired: 'sleepy', resting: 'sleepy',
    error: 'error', failure: 'error',
  };
  return alias[k] ?? null;
}
