'use client';
/**
 * ─────────────────────────────────────────────────────────────
 * OVOZLI SUHBAT (AI CFO)
 *
 * Uch qatlam, ishonchli pasayish tartibida:
 *  1. **Server TTS/STT** — `VOICE_TTS_URL` / `VOICE_STT_URL` + kalit
 *     o‘rnatilgan bo‘lsa (masalan OpenAI yoki mahalliy Whisper). API kalitlar
 *     faqat serverda, brauzerga chiqmaydi (`/api/voice/*`).
 *  2. **Brauzer ovozi** — `speechSynthesis` (TTS) va `SpeechRecognition`
 *     (STT). Kalit kerak emas, o‘zbekcha ovoz qurilmada bo‘lsa ishlaydi.
 *  3. **Matn** — ovoz umuman bo‘lmasa chat matn bilan davom etadi.
 *
 * Qaysi qatlam ishlayotgani UI'da ochiq ko‘rsatiladi — "ulangan" deb
 * yolg‘on aytilmaydi.
 * ─────────────────────────────────────────────────────────────
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BRAND } from '@/lib/config/brand';

export type VoiceEngine = 'server' | 'browser' | 'none';
export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface VoiceSettings {
  enabled: boolean;
  rate: number;          // 0.6 … 1.6
  pitch: number;         // 0.6 … 1.4
  volume: number;        // 0 … 1
  voiceURI: string | null;
  lang: string;          // uz-UZ | ru-RU | en-US
  autoSpeak: boolean;    // javobni avtomatik o‘qish
  bargeIn: boolean;      // foydalanuvchi gapirsa javobni to‘xtatish
}

const DEFAULT_SETTINGS: VoiceSettings = {
  enabled: true, rate: 1, pitch: 1, volume: 1, voiceURI: null, lang: 'uz-UZ', autoSpeak: true, bargeIn: true,
};
const LS_KEY = 'finexpert.voice.v1';

function loadSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<VoiceSettings>) } : DEFAULT_SETTINGS;
  } catch { return DEFAULT_SETTINGS; }
}

/** Brauzerdagi ovozlar (o‘zbekcha bo‘lmasa ru/en ga tushadi). */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: string, prefer?: string | null) {
  if (!voices.length) return null;
  if (prefer) { const v = voices.find((x) => x.voiceURI === prefer); if (v) return v; }
  const base = lang.slice(0, 2).toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase());
  if (exact) return exact;
  const sameLang = voices.find((v) => v.lang.toLowerCase().startsWith(base));
  if (sameLang) return sameLang;
  // O‘zbekcha ovoz yo‘q — tushunarliroq fallback: rus, keyin ingliz
  return voices.find((v) => v.lang.toLowerCase().startsWith('ru')) ?? voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? voices[0];
}

export function useVoice() {
  const [settings, setSettings] = useState<VoiceSettings>(DEFAULT_SETTINGS);
  // stt     — brauzerda nutqni aniqlash bor
  // serverStt — serverda nutq xizmati sozlangan (mikrofon yozib yuboriladi)
  const [supported, setSupported] = useState({ tts: false, stt: false, server: false, serverStt: false, serverTts: false });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);          // 0..1 — animatsiya uchun
  const [serverVoices, setServerVoices] = useState<{ id: string; name: string }[]>([]);

  const recRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const levelTimer = useRef<number | null>(null);

  // ── Qo‘llab-quvvatlashni aniqlash ──
  useEffect(() => {
    setSettings(loadSettings());
    const w = window as unknown as { SpeechSynthesisUtterance?: unknown; speechSynthesis?: SpeechSynthesis; webkitSpeechRecognition?: unknown; SpeechRecognition?: unknown };
    const tts = typeof w.SpeechSynthesisUtterance !== 'undefined' && !!w.speechSynthesis;
    const stt = !!(w.SpeechRecognition || w.webkitSpeechRecognition);
    setSupported((s) => ({ ...s, tts, stt }));
    if (tts) {
      const load = () => setVoices(w.speechSynthesis!.getVoices());
      load();
      w.speechSynthesis!.onvoiceschanged = load;
    }
    // Server tomonda ovoz xizmati bormi?
    fetch('/api/voice/status', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { tts?: boolean; stt?: boolean; voices?: { id: string; name: string }[] }) => {
        setSupported((s) => ({ ...s, server: !!j.tts || !!j.stt, serverTts: !!j.tts, serverStt: !!j.stt }));
        if (j.voices?.length) setServerVoices(j.voices);
      })
      .catch(() => { /* server yo‘q — brauzer ovozi qoladi */ });
    return () => { try { w.speechSynthesis?.cancel(); } catch { /* ignore */ } };
  }, []);

  const persist = useCallback((next: VoiceSettings) => {
    setSettings(next);
    try { localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }, []);

  const engine: VoiceEngine = supported.serverTts ? 'server' : supported.tts ? 'browser' : 'none';
  /** Mikrofon qatlami: server STT bo'lsa undan, aks holda brauzerdan. */
  const sttEngine: 'server' | 'browser' | 'none' = supported.serverStt ? 'server' : supported.stt ? 'browser' : 'none';

  /** Ovoz balandligini taqlid qiluvchi yengil tebranish (animatsiya uchun). */
  const startLevelLoop = useCallback((base = 0.55) => {
    stopLevelLoop();
    const t0 = Date.now();
    levelTimer.current = window.setInterval(() => {
      const t = (Date.now() - t0) / 1000;
      const v = base + 0.35 * Math.abs(Math.sin(t * 3.1)) * Math.abs(Math.sin(t * 7.3));
      setLevel(Math.min(1, Math.max(0.15, v)));
    }, 90);
  }, []);
  const stopLevelLoop = useCallback(() => {
    if (levelTimer.current) { clearInterval(levelTimer.current); levelTimer.current = null; }
    setLevel(0);
  }, []);

  /** Haqiqiy mikrofon balandligini o'lchash (AudioContext analyser). */
  const monitorLevel = useCallback((stream: MediaStream) => {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const AC = w.AudioContext || w.webkitAudioContext;
    stopLevelLoop();
    if (!AC) { startLevelLoop(0.4); return; }
    try {
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      levelTimer.current = window.setInterval(() => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / data.length);
        setLevel(Math.min(1, Math.max(0.05, rms * 6)));
      }, 80);
      // Tozalash: stream to'xtaganda kontekstni yopamiz
      stream.getAudioTracks()[0]?.addEventListener('ended', () => { void ctx.close(); stopLevelLoop(); });
    } catch { startLevelLoop(0.4); }
  }, [startLevelLoop, stopLevelLoop]);


  /** Ovozni to‘xtatish (barge-in yoki "to‘xtat" tugmasi). */
  const stop = useCallback(() => {
    try { (window as unknown as { speechSynthesis?: SpeechSynthesis }).speechSynthesis?.cancel(); } catch { /* ignore */ }
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ''; audioRef.current = null; }
    stopLevelLoop();
    setSpeaking(false);
  }, [stopLevelLoop]);

  /**
   * Matnni ovozli o‘qish.
   * @returns va’da — o‘qish tugagach hal bo‘ladi (animatsiya uchun).
   */
  const speak = useCallback(async (text: string): Promise<void> => {
    const clean = cleanForSpeech(text);
    if (!clean) return;
    stop();
    setError(null);
    setSpeaking(true);
    startLevelLoop();

    // 1) Server TTS (agar sozlangan bo‘lsa)
    if (supported.server) {
      try {
        const res = await fetch('/api/voice/tts', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: clean, lang: settings.lang, speed: settings.rate }),
        });
        if (res.ok && res.headers.get('content-type')?.includes('audio')) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audio.volume = settings.volume;
          audioRef.current = audio;
          await new Promise<void>((resolve) => {
            audio.onended = () => resolve();
            audio.onerror = () => resolve();
            void audio.play().catch(() => resolve());
          });
          URL.revokeObjectURL(url);
          setSpeaking(false); stopLevelLoop();
          return;
        }
      } catch { /* server ovoz bo‘lmasa brauzzerga tushamiz */ }
    }

    // 2) Brauzer ovozi
    const synth = (window as unknown as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
      setSpeaking(false); stopLevelLoop();
      setError('Bu qurilmada ovoz chiqarish qo‘llanmaydi — javob matn bilan ko‘rsatiladi.');
      return;
    }
    await new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(clean);
      const v = pickVoice(voices, settings.lang, settings.voiceURI);
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = settings.rate; u.pitch = settings.pitch; u.volume = settings.volume;
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      u.onend = finish; u.onerror = finish;
      // Ba’zi brauzerlar `onend` bermaydi — zaxira taymer
      const guard = window.setTimeout(finish, Math.min(120_000, 2500 + clean.length * 90));
      synth.speak(u);
      void guard;
    });
    setSpeaking(false); stopLevelLoop();
  }, [settings, supported.server, voices, startLevelLoop, stop, stopLevelLoop]);

  /**
   * SERVER ORQALI TINGLASH (MediaRecorder → /api/voice/stt)
   *
   * Brauzerda Web Speech bo'lmasa (Safari, Firefox, ba'zi Androidlar) yoki
   * serverda aniqroq model bo'lsa shu yo'l ishlatiladi. Ovoz yoziladi,
   * qo'yib yuborilganda serverga yuboriladi va matn qaytadi.
   */
  const listenServer = useCallback((onResult: (text: string) => void) => {
    const w = window as unknown as { MediaRecorder?: typeof MediaRecorder; AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const MR = w.MediaRecorder;
    if (!navigator.mediaDevices?.getUserMedia || !MR) {
      setError('Bu brauzerda mikrofon yozuvi qo‘llanmaydi. Chrome yoki Edge’dan foydalaning.');
      return;
    }
    setError(null);
    if (settings.bargeIn) stop();
    navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      const mime = MR.isTypeSupported?.('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus'
        : MR.isTypeSupported?.('audio/webm') ? 'audio/webm'
        : MR.isTypeSupported?.('audio/mp4') ? 'audio/mp4' : '';
      const rec = mime ? new MR(stream, { mimeType: mime }) : new MR(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setListening(false); stopLevelLoop();
        const blob = new Blob(chunks, { type: mime || 'audio/webm' });
        if (blob.size < 1200) { setError('Ovoz juda qisqa — mikrofonni yaqinroq tutib qayta urinib ko‘ring.'); return; }
        const fd = new FormData();
        fd.append('file', new File([blob], 'speech.webm', { type: blob.type }));
        fd.append('lang', settings.lang.slice(0, 2));
        setTranscript('');
        fetch('/api/voice/stt', { method: 'POST', body: fd })
          .then(async (r) => ({ ok: r.ok, j: (await r.json().catch(() => ({}))) as { text?: string; error?: string } }))
          .then(({ ok, j }) => {
            if (!ok || !j.text) { setError(j.error || 'Nutq aniqlanmadi — matn bilan yozib ko‘ring.'); return; }
            setTranscript(j.text);
            onResult(j.text);
          })
          .catch(() => setError('Nutqni yuborishda tarmoq xatosi.'));
      };
      rec.start();
      setListening(true);
      monitorLevel(stream);
      recRef.current = { stop: () => rec.stop(), abort: () => { try { rec.stop(); } catch { /* ignore */ } } };
    }).catch((e: DOMException) => {
      setListening(false);
      const map: Record<string, string> = {
        NotAllowedError: 'Mikrofon ruxsati berilmagan. Brauzer manzil qatoridagi mikrofon belgisidan ruxsat bering.',
        NotFoundError: 'Mikrofon topilmadi — qurilmaga ulanganini tekshiring.',
        NotReadableError: 'Mikrofon band (boshqa dastur ishlatayotgan bo‘lishi mumkin).',
      };
      setError(map[e?.name] ?? 'Mikrofonni ishga tushirib bo‘lmadi.');
    });
  }, [settings.bargeIn, settings.lang, stop, stopLevelLoop, monitorLevel]);

  /** Mikrofonni tinglashni boshlash (brauzer Web Speech). `onResult` — yakuniy matn. */
  const listenBrowser = useCallback((onResult: (text: string) => void, opts: { interim?: boolean } = {}) => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognition; webkitSpeechRecognition?: new () => SpeechRecognition };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setError('Bu brauzerda mikrofon orqali nutqni aniqlash qo‘llanmaydi. Chrome yoki Edge’dan foydalaning.');
      return;
    }
    setError(null);
    if (settings.bargeIn) stop();   // AI gapirsa — to‘xtatib navbatni beramiz
    try {
      const rec = new Ctor();
      rec.lang = settings.lang;
      rec.interimResults = opts.interim ?? false;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e: SpeechRecognitionEvent) => {
        let text = '';
        for (let i = e.resultIndex; i < e.results.length; i++) text += e.results[i][0].transcript;
        setTranscript(text);
        if (e.results[e.results.length - 1].isFinal) onResult(text.trim());
      };
      rec.onerror = (e: SpeechRecognitionErrorEvent) => {
        const map: Record<string, string> = {
          'not-allowed': 'Mikrofon ruxsati berilmagan. Brauzer sozlamalarida mikrofonga ruxsat bering.',
          'service-not-allowed': 'Nutq xizmati taqiqlangan (brauzer sozlamalari).',
          'no-speech': 'Ovoz eshitilmadi — mikrofonni yaqinroq tutib qayta urinib ko‘ring.',
          network: 'Nutqni aniqlash xizmatiga ulanish uzildi.',
          aborted: '',
        };
        const msg = map[e.error ?? ''] ?? `Nutqni aniqlashda xatolik (${e.error}).`;
        if (msg) setError(msg);
      };
      rec.onend = () => { setListening(false); recRef.current = null; };
      rec.onstart = () => setListening(true);
      rec.start();
      recRef.current = { stop: () => rec.stop(), abort: () => rec.abort() };
    } catch {
      setListening(false);
      setError('Mikrofonni ishga tushirib bo‘lmadi.');
    }
  }, [settings.bargeIn, settings.lang, stop]);

  /** Mikrofonni tinglashni boshlash — server STT bo'lsa server, aks holda brauzer. */
  const listen = useCallback((onResult: (text: string) => void, opts: { interim?: boolean } = {}) => {
    if (supported.serverStt) { listenServer(onResult); return; }
    listenBrowser(onResult, opts);
  }, [supported.serverStt, listenServer, listenBrowser]);

  const stopListening = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
    stopLevelLoop();
  }, [stopLevelLoop]);

  const activeVoice = useMemo(() => pickVoice(voices, settings.lang, settings.voiceURI), [voices, settings.lang, settings.voiceURI]);
  /** Tanlangan til uchun qurilmada ovoz yo‘qmi — UI’da ogohlantirish uchun. */
  const voiceMissing = supported.tts && !!activeVoice && !activeVoice.lang.toLowerCase().startsWith(settings.lang.slice(0, 2));

  return {
    settings, setSettings: persist, supported, engine, sttEngine, voices, serverVoices, activeVoice, voiceMissing,
    speaking, listening, transcript, error, level,
    speak, stop, listen, stopListening, resetError: () => setError(null),
  };
}

/** Matnni ovozli o‘qishga tayyorlash: emoji, markdown va ramkalarni olib tashlaymiz. */
export function cleanForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\|[^|\n]*\|/g, ' ')
    .replace(/[*_#>~`|]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3000);
}

/** Brauzerdan tilni taxminiy aniqlash (uz → rus → ingliz fallback). */
export const VOICE_LANGS = [
  { id: 'uz-UZ', label: 'O‘zbekcha' },
  { id: 'ru-RU', label: 'Русский' },
  { id: 'en-US', label: 'English' },
] as const;

export const VOICE_HINT = `${BRAND.ai} ovozli yordamchisi`;
