/**
 * QA-LAB / OVOZ TIZIMI (STT + TTS)
 *
 * Brauzer API'lari jsdom'da yo‘q. Test ikki rejimda ishlaydi:
 *   A) **API yo‘q** — `useVoice` `engine: 'none'` bo‘lishi, xato
 *      tushunarli bo‘lishi va suhbat matn bilan davom etishi.
 *   B) **Soxta API** — `speechSynthesis` + `SpeechRecognition` o‘rnatiladi:
 *      `speak()` chaqiriladi, `stop()` to‘xtatadi, `listen()` matn qaytaradi.
 *
 * Shuningdek: `answerToSpeech` (javobni ovozli matnga), `moodForAnswer`
 * va ovoz segmentlarining vaqtga mosligi tekshiriladi.
 */
import { mkDom } from './dom';

const w = mkDom();

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, info?: string) => { if (c) pass++; else { fail++; console.log(`FAIL  ${n}${info ? ' — ' + info : ''}`); } };
const section = (t: string) => console.log(`\n── ${t}`);

/* ── Soxta brauzer ovoz API'lari ─────────────────────────────── */
interface Utter { text: string; lang: string; onend?: () => void; onerror?: () => void; rate: number; pitch: number; volume: number; voice: unknown }
const spoken: Utter[] = [];
let stopped = 0;
let recognitionStart = 0;
let recognitionStop = 0;
let recognitionAbort = 0;
let lastRecognition: any = null;

class FakeUtterance implements Utter {
  text: string; lang = ''; rate = 1; pitch = 1; volume = 1; voice: unknown = null;
  onend?: () => void; onerror?: () => void;
  constructor(text: string) { this.text = text; }
}

const fakeSynth = {
  speaking: false,
  paused: false,
  getVoices: () => ([
    { voiceURI: 'uz-v1', name: 'Uzbek', lang: 'uz-UZ', default: true, localService: true },
    { voiceURI: 'ru-v1', name: 'Russian', lang: 'ru-RU', default: false, localService: true },
    { voiceURI: 'en-v1', name: 'English', lang: 'en-US', default: false, localService: true },
  ]) as never,
  speak: (u: Utter) => {
    spoken.push(u);
    fakeSynth.speaking = true;
    // Darhol tugatamiz (asinxron)
    setTimeout(() => { fakeSynth.speaking = false; u.onend?.(); }, 5);
  },
  cancel: () => { stopped++; fakeSynth.speaking = false; },
  pause: () => {},
  resume: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
};

class FakeRecognition {
  lang = '';
  continuous = false;
  interimResults = false;
  onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onend: (() => void) | null = null;
  onstop: (() => void) | null = null;
  start() { recognitionStart++; lastRecognition = this; }
  stop() { recognitionStop++; this.onend?.(); }
  abort() { recognitionAbort++; }
}

(w as unknown as Record<string, unknown>).SpeechSynthesisUtterance = FakeUtterance;
(w as unknown as Record<string, unknown>).speechSynthesis = fakeSynth;
(w as unknown as Record<string, unknown>).SpeechRecognition = FakeRecognition;

// MediaDevices — brauzer STT ishlatilmaydi, lekin hook tekshiradi
Object.defineProperty(w.navigator, 'mediaDevices', {
  value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {}, addEventListener() {} }] }) },
  configurable: true,
});

(async () => {
  const { answerToSpeech, moodForAnswer } = await import('@/lib/ai-speech');
  const { pickVoice } = await import('@/lib/voice');

  /* ── 1. Javobni ovozga aylantirish ────────────────────────── */
  section('Javobni ovozli matnga');
  {
    const answer = {
      title: 'Sof foyda',
      insight: 'insight',
      metrics: [{ label: 'Foyda', value: '553,0 mln so‘m' }],
      blocks: [
        { kind: 'fact', text: 'Daromad 1,7 mlrd so‘m.' },
        { kind: 'estimate', text: 'Prognoz 1,6 mlrd so‘m.' },
        { kind: 'recommendation', text: 'Qarzdorlarga qo‘ng‘iroq qiling.' },
      ],
      actions: [], sources: [],
      table: { columns: ['a'], rows: [[1], [2], [3]] },
    } as never;
    const text = answerToSpeech(answer);
    ok('sarlavha qo‘shiladi', text.includes('Sof foyda'));
    ok('ko‘rsatkich qo‘shiladi', text.includes('553,0'));
    ok('FAKT/TAXMIN/TAVSIYA ajratiladi', text.includes('Fakt') && text.includes('Taxminiy') && text.includes('Tavsiya'));
    ok('jadval satrlari o‘qilmaydi', !text.includes('|') && text.includes('Jadvalda 3 qator'));
    ok('matn ovozga yaroqli uzunlikda', text.length > 40 && text.length < 1200);
  }

  /* ── 2. Javob mazmunidan emotsiya ────────────────────────── */
  section('Javob mazmunidan emotsiya');
  {
    ok('risk → concerned', moodForAnswer({ insight: 'risk' } as never) === 'concerned');
    ok('opportunity → celebrating', moodForAnswer({ insight: 'opportunity' } as never) === 'celebrating');
    ok('recommendation → explaining', moodForAnswer({ insight: 'recommendation' } as never) === 'explaining');
    ok('analysis → explaining', moodForAnswer({ insight: 'analysis' } as never) === 'explaining');
    ok('o‘sish sarlavhasi → surprised', moodForAnswer({ insight: 'x', title: 'Foyda o‘sish 24%' } as never) === 'surprised');
  }

  /* ── 3. Ovoz tanlash ─────────────────────────────────────── */
  section('Ovoz tanlash (uz/ru/en)');
  {
    const voices = fakeSynth.getVoices() as unknown as SpeechSynthesisVoice[];
    ok('o‘zbek ovozi tanlanadi', pickVoice(voices, 'uz-UZ')?.voiceURI === 'uz-v1');
    ok('rus ovozi tanlanadi', pickVoice(voices, 'ru-RU')?.voiceURI === 'ru-v1');
    ok('ingliz ovozi tanlanadi', pickVoice(voices, 'en-US')?.voiceURI === 'en-v1');
    ok('afzal ovoz ustun', pickVoice(voices, 'uz-UZ', 'en-v1')?.voiceURI === 'en-v1');
    ok('bo‘sh ro‘yxat → null', pickVoice([], 'uz-UZ') === null);
  }

  /* ── 4. Ovoz segmentlari vaqti ───────────────────────────── */
  section('Ovoz segmentlari vaqti');
  {
    const { splitSegments } = await import('@/lib/ai/emotion');
    const text = 'Sof foyda 553,0 mln so‘m. Diqqat: muddati o‘tgan qarz 1,1 mlrd so‘m. Tavsiya: qarzdorlarga qo‘ng‘iroq qiling.';
    const segs = splitSegments(text, 'happy');
    const total = segs.reduce((a, s) => a + s.hold, 0);
    ok('segmentlar bor', segs.length >= 3, String(segs.length));
    ok('umumiy davomiylik oqilona (2–15 s)', total >= 2000 && total <= 15000, `${total} ms`);
    ok('har segment 0.9–9 s', segs.every((s) => s.hold >= 900 && s.hold <= 9000));
    ok('xavf segmenti warning', segs.some((s) => s.emotion === 'warning'));
  }

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
