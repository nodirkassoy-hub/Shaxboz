'use client';
/**
 * ─────────────────────────────────────────────────────────────
 * AI CFO — BUXAI SUHBAT SAHIFASI
 *
 * Dizayn: qora fon (#080808), olov rangli yorug‘lik, chapda katta robot,
 * o‘ngda dinamik moliyaviy panellar, pastda katta mikrofon.
 *
 * MUHIM: an’anaviy chat pufakchalari va suhbat tarixi YO‘Q. Foydalanuvchi
 * robot bilan gaplashadi, javob ovoz bilan aytiladi, ekranda esa faqat
 * robot holati, eshitilgan savol (bitta satr) va savolga mos raqamlar
 * ko‘rinadi.
 * ─────────────────────────────────────────────────────────────
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Send, Square, RotateCcw, Sparkles, ShieldAlert, ChevronRight, Info, AlertTriangle, Volume2, Settings2, Loader2 } from 'lucide-react';
import { useApp } from '@/lib/store';
import { scopeOf } from '@/lib/analytics';
import { useVoice } from '@/lib/voice';
import { answerToSpeech } from '@/lib/ai-speech';
import { useEntitlements } from '@/lib/billing/store';
import { cx } from '@/components/ui';
import { BuxRobot, type BuxState } from './BuxRobot';
import { AnalyticsPanels, type PanelData } from './AnalyticsPanels';
import { VoiceSettings } from './VoiceSettings';
import RadarPage from './RadarPage';
import { insightCards } from '@/lib/ai';
import type { AiAnswer } from '@/lib/ai';
import { toEmotion } from './emotion';
import { emotionController } from '@/lib/emotion-controller';
import { useEmotion } from './useEmotion';

type Tab = 'voice' | 'insights' | 'radar';

interface AskResponse {
  ok: boolean;
  answer?: AiAnswer & { intent?: string };
  intent?: string;
  engine?: 'gemini' | 'rules';
  gemini?: { configured: boolean; used: boolean; model: string | null; latencyMs: number | null; error: string | null; numbersVerified: boolean | null };
  context?: PanelData;
  left?: number | null;
  limit?: number | null;
  error?: string;
  /** Server aniqlagan emotsiya (Gemini yoki matn tahlili) */
  emotion?: string;
  intensity?: number;
  segments?: { text: string; emotion: string; hold: number }[];
}

/** Robot holati uchun qisqa, professional matnlar (reference: "AI CFO faol"). */
const BUX_STATUS: Record<BuxState, { title: string; sub: string }> = {
  idle: { title: 'AI CFO tayyor', sub: 'Moliyaviy yordamchingiz' },
  listening: { title: 'AI CFO sizni tinglayapti…', sub: 'Savolingizni ayting' },
  thinking: { title: 'AI CFO o‘ylayapti…', sub: 'Kompaniya ma’lumotlari tekshirilmoqda' },
  speaking: { title: 'AI CFO javob bermoqda…', sub: 'Ovoz bilan eshityapsiz' },
  happy: { title: 'Xush kelibsiz!', sub: 'Savolga tayyor' },
  confused: { title: 'Aniqlashtiray…', sub: 'Savolni batafsil ayting' },
  confident: { title: 'Ishonchli tavsiya', sub: 'Aniq raqamlarga asoslangan' },
  sleepy: { title: 'Kutish rejimi', sub: 'Mikrofonni bosing — uyg‘onaman' },
  excited: { title: 'Ajoyib natija!', sub: 'Ijobiy o‘sish aniqlandi' },
  love: { title: 'Rahmat!', sub: 'Suhbatdan mamnunman' },
  warning: { title: 'Diqqat — xavf', sub: 'Moliyaviy ko‘rsatkichda ogohlantirish bor' },
  shy: { title: 'Tashakkur!', sub: 'Maqtovingiz uchun rahmat' },
  error: { title: 'Xatolik', sub: 'Qayta urinib ko‘ring yoki matn bilan yozing' },
};

const SUGGESTIONS: { q: string; short: string }[] = [
  { q: 'Bu oy foydamiz qancha?', short: 'Bu oy foyda' },
  { q: 'Eng katta xarajatimiz nima?', short: 'Xarajatlar' },
  { q: 'Keyingi 30 kun cash flow qanday?', short: 'Pul oqimi' },
  { q: 'Qaysi mahsulot eng ko‘p foyda keltiryapti?', short: 'Mahsulot foydasi' },
];

export default function AiPage() {
  const { db, filters, brand, go } = useApp();
  const ent = useEntitlements();
  const initialTab = (useApp.getState().nav.tab as Tab) || 'voice';
  const [tab, setTab] = useState<Tab>(['voice', 'insights', 'radar'].includes(initialTab) ? initialTab : 'voice');
  const voice = useVoice();

  const [asked, setAsked] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelData | null>(null);
  const [intent, setIntent] = useState<string>('overview');
  const [thinking, setThinking] = useState(false);
  const [engine, setEngine] = useState<'gemini' | 'rules' | null>(null);
  /** Server aniqlagan emotsiya (Gemini `emotion` yoki matn tahlili) */
  const [answerEmotion, setAnswerEmotion] = useState<BuxState | null>(null);
  /** Emotsiya kuchi 0..1 — harakat va og‘iz amplitudasi */
  const [intensity, setIntensity] = useState(0.6);
  /** Ovoz segmentlari — gap bo‘yicha ifoda almashadi */
  const segments = useRef<{ text: string; emotion: string; hold: number }[]>([]);
  const [gemini, setGemini] = useState<AskResponse['gemini'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState<{ left: number | null; limit: number | null } | null>(null);
  const [input, setInput] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [status, setStatus] = useState<{ configured: boolean; model?: string; reachable?: boolean; error?: string } | null>(null);
  const [storage, setStorage] = useState<{ driver: string; ephemeral: boolean; warning: string | null; note?: string | null } | null>(null);
  const history = useRef<{ role: 'user' | 'model'; text: string }[]>([]);
  const busy = useRef(false);

  const s = useMemo(() => scopeOf(db, filters), [db, filters]);

  // Gemini holati (sahifa ochilganda bir marta, +health)
  useEffect(() => {
    fetch('/api/ai/ask?health=1', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { gemini?: { configured: boolean; model?: string; reachable?: boolean; error?: string }; left?: number | null; limit?: number | null } | null) => {
        if (!j) return;
        setStatus(j.gemini ?? null);
        const st = (j as { storage?: { driver: string; ephemeral: boolean; warning: string | null; note?: string | null } }).storage;
        if (st) setStorage(st);
        if (j.left !== undefined) setLimit({ left: j.left ?? null, limit: j.limit ?? null });
      })
      .catch(() => setStatus(null));
  }, []);

  // Dastlabki panellar (savol berilmasa ham bo‘sh ekran bo‘lmasin)
  useEffect(() => {
    let alive = true;
    fetch('/api/ai/ask', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: 'Biznesning umumiy holati qanday?', brand, companyId: filters.companyId, branchId: filters.branchId, from: filters.from, to: filters.to, currency: filters.currency, lang: voice.settings.lang.slice(0, 2) }),
    }).then((r) => (r.ok ? r.json() : null)).then((j: AskResponse | null) => {
      if (!alive || !j?.ok) return;
      setPanel(j.context ?? null); setIntent(j.intent ?? 'overview'); setEngine(j.engine ?? null); setGemini(j.gemini ?? null);
      if (j.left !== undefined) setLimit({ left: j.left ?? null, limit: j.limit ?? null });
    }).catch(() => { /* server yo‘q — panel bo‘sh qoladi, xato ko‘rsatilmaydi */ });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.companyId, filters.branchId, filters.from, filters.to, filters.currency, brand]);

  /** Savol → server → javob + panellar + ovoz. */
  const ask = useCallback(async (question: string) => {
    const q = question.trim();
    if (!q || busy.current) return;
    busy.current = true;
    setAsked(q); setError(null); setThinking(true); setAnswerText(null); setAnswerEmotion(null);
    voice.stop();
    try {
      const r = await fetch('/api/ai/ask', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question: q, brand, companyId: filters.companyId, branchId: filters.branchId,
          from: filters.from, to: filters.to, currency: filters.currency,
          lang: voice.settings.lang.slice(0, 2), history: history.current.slice(-4),
        }),
      });
      const j = (await r.json().catch(() => ({}))) as AskResponse;
      if (!r.ok || !j.ok) {
        setError(j.error || `Server javobi: HTTP ${r.status}`);
        setThinking(false);
        return;
      }
      setPanel(j.context ?? null);
      setIntent(j.intent ?? 'overview');
      setEngine(j.engine ?? null);
      setGemini(j.gemini ?? null);
      if (j.left !== undefined) setLimit({ left: j.left ?? null, limit: j.limit ?? null });
      const text = j.answer ? answerToSpeech(j.answer) : '';
      setAnswerText(j.answer?.explain || j.answer?.blocks?.[0]?.text || text);
      // Server aniqlagan ifoda — robot shunga o‘tadi
      if (j.emotion) setAnswerEmotion(toEmotion(j.emotion, 'happy'));
      if (typeof j.intensity === 'number') setIntensity(Math.max(0, Math.min(1, j.intensity)));
      segments.current = j.segments || [];
      history.current = [...history.current, { role: 'user' as const, text: q }, { role: 'model' as const, text: j.answer?.explain || text }].slice(-8);
      setThinking(false);
      if (text && voice.settings.enabled) {
        // Ovoz segmentlari — har gap o‘z ifodasi bilan
        const segs = segments.current.map((sg) => ({
          emotion: toEmotion(sg.emotion, 'speaking'),
          hold: sg.hold,
        }));
        if (segs.length > 1) emotionController.playSegments(segs);
        void voice.speak(text).catch(() => undefined);
      }
    } catch {
      setError('Server bilan aloqa yo‘q. Internetni tekshirib, qayta urinib ko‘ring.');
      setThinking(false);
    } finally {
      busy.current = false;
    }
  }, [brand, filters, voice]);

  /** Mikrofon: server STT yoki brauzer — `voice.listen` o‘zi tanlaydi. */
  const onMic = useCallback(() => {
    if (voice.listening) { voice.stopListening(); return; }
    voice.stop();
    voice.listen((text) => { if (text) void ask(text); });
  }, [voice, ask]);

  // STT natijasi baribir matn bo‘lib keladi — yuqoridagi callback uni yuboradi.
  const stt = voice.transcript;

  /**
   * Robot kayfiyati. Tartib muhim: jonli holatlar (tinglash/o‘ylash/gapirish)
   * har doim ustun; keyin javobning mazmuni (xavf / o‘sish / hayrat).
   * `surprised` — raqam kutilganidan keskin farq qilganda (masalan, foyda
   * sezilarli sakragan yoki xarajat keskin oshgan), savol turi emas.
   */
  const surprise = useMemo(() => {
    if (!answerText) return false;
    const pct = panel?.facts
      .map((f) => Number.parseFloat(String(f.value ?? '').replace(/[^\d.-]/g, '')))
      .find((n) => Number.isFinite(n) && Math.abs(n) > 40);
    return Number.isFinite(pct as number) && panel?.alerts.some((a) => a.level === 'warn') === false;
  }, [answerText, panel]);

  /**
   * Robot emotsiyasi — ustuvorlik tartibi bilan:
   *   xatolik → tinglash → o‘ylash → gapirish → javob mazmuni → tinch.
   * `answerEmotion` Gemini/qoida javobidan keladi (server aniqlaydi).
   */
  const mood: BuxState = error ? 'error'
    : voice.listening ? 'listening'
      : thinking ? 'thinking'
        : voice.speaking ? 'speaking'
          : answerText
            ? (answerEmotion
              ?? (panel?.alerts.some((a) => a.level === 'danger') || intent === 'tax' ? 'warning'
                : (intent === 'profit' || intent === 'growth') ? 'confident'
                  : surprise ? 'excited' : 'happy'))
            : 'idle';

  /** Ovoz holati → emotsiya kontrolleri (tizim holatlari). */
  useEffect(() => {
    if (voice.listening) emotionController.setSystem('listening');
    else if (thinking) emotionController.setSystem('thinking');
    else if (voice.speaking) emotionController.setSystem('speaking');
    else emotionController.setSystem(null);
  }, [voice.listening, voice.speaking, thinking]);

  useEffect(() => {
    if (error) emotionController.set('error', { force: true, hold: 5000 });
  }, [error]);

  const micHint = voice.sttEngine === 'none'
    ? 'Brauzerda mikrofon yo‘q — pastdagi matn maydonidan yozing'
    : voice.sttEngine === 'server' ? 'Mikrofon server orqali ishlaydi' : 'Mikrofon brauzer orqali ishlaydi';

  return (
    <div className="relative -mx-3 -my-3 min-h-[calc(100vh-64px)] overflow-hidden rounded-2xl bg-[#080808] px-3 py-4 text-white sm:-mx-4 sm:px-4 md:px-6">
      {/* Fon: olov yorug‘lik */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-[8%] top-[6%] h-[420px] w-[420px] rounded-full opacity-[.22] blur-[110px]" style={{ background: 'radial-gradient(circle,#FF7900,transparent 70%)' }} />
        <div className="absolute right-[4%] top-[24%] h-[380px] w-[380px] rounded-full opacity-[.14] blur-[120px]" style={{ background: 'radial-gradient(circle,#FFAA32,transparent 70%)' }} />
        <div className="absolute bottom-0 left-1/3 h-[300px] w-[520px] rounded-full opacity-[.10] blur-[130px]" style={{ background: 'radial-gradient(circle,#FF4D2E,transparent 70%)' }} />
        <div className="absolute inset-0 opacity-[.5]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.024) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.024) 1px,transparent 1px)', backgroundSize: '56px 56px', maskImage: 'radial-gradient(circle at 50% 30%,#000 40%,transparent 75%)' }} />
      </div>

      {/* Yuqori qator */}
      <div className="relative mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-orange-500/30 bg-orange-500/10 text-[15px] font-black text-orange-400">B</span>
          <div>
            <p className="text-[13.5px] font-semibold leading-tight">BUXAI <span className="text-white/35">· AI CFO</span></p>
            <p className="text-[10.5px] text-white/35">
              {status?.configured
                ? `Gemini · ${status.reachable ? `${status.model} ulangan` : (status.error || 'ulanmagan')}`
                : 'Gemini kaliti yo‘q — qoidaga asoslangan tahlil'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {(['voice', 'insights', 'radar'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={cx('rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition',
                tab === t ? 'bg-orange-500 text-black' : 'bg-white/[.05] text-white/55 hover:text-white')}>
              {t === 'voice' ? 'BUXAI' : t === 'insights' ? 'Insightlar' : 'Xato radar'}
            </button>
          ))}
          <button onClick={() => setSettingsOpen(true)} aria-label="Ovoz sozlamalari"
            className="grid h-8 w-8 place-items-center rounded-lg bg-white/[.05] text-white/55 transition hover:text-white">
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {storage?.warning && storage.ephemeral && (
        <div className="relative mb-3 flex items-start gap-2 rounded-xl border border-orange-500/30 bg-orange-500/[.08] px-3 py-2 text-[11.5px] leading-snug text-orange-200">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
          <span><b className="font-semibold">Saqlash rejimi:</b> {storage.warning}</span>
        </div>
      )}

      {tab === 'radar' && <div className="relative text-white [--text-1:#fff]"><RadarPage /></div>}
      {tab === 'insights' && <InsightsGrid onPick={(q) => { setTab('voice'); void ask(q); }} />}

      {tab === 'voice' && (
        <div className="relative grid gap-4 lg:grid-cols-[minmax(280px,44%)_1fr] xl:gap-6">
          {/* ── CHAP: robot ── */}
          <div className="flex flex-col items-center lg:sticky lg:top-4 lg:self-start">
            {/*
              RASMIY MASKOT — `public/buxai/robot.webp` (819×1292, shaffof fon).
              Original nisbat saqlanadi (`object-fit: contain`), hech qanday
              halqa/poydevor/platforma qo‘shilmaydi. Ovoz to‘lqini robot
              poydevoridan **pastga** — holat kartasi ustiga — ko‘chirildi.
            */}
            {/*
              Robot o‘lchami: kenglik `size` bilan, balandlik esa `maxVh` bilan
              cheklanadi. Telefonda 62vw → balandligi ~58vh (qulay), planshet va
              kompyuterda esa to‘liq 440px (balandligi ~56vh) — ya’ni har qanday
              ekranda butun robot ko‘rinadi, kesilmaydi.
            */}
            <div className="relative mx-auto w-full max-w-[min(62vw,300px)] sm:max-w-[min(58vh,440px)]">
              <BuxRobot
                state={mood}
                amplitude={voice.listening || voice.speaking ? Math.max(voice.level, 0.25) : 0}
                size={440}
                maxVh={68}
                glow={0}
                label={false}
                className="mx-auto"
                onClick={voice.sttEngine === 'none' ? undefined : onMic}
              />
            </div>

            {/* Holat kartasi — reference dizayndagi "AI CFO faol" bloki */}
            <div className="mt-1 flex w-full max-w-[380px] items-center gap-3 rounded-2xl border border-white/[.07] bg-[#0d0d0d]/80 px-3.5 py-2.5 backdrop-blur-xl">
              <span className={cx('relative grid h-6 w-6 shrink-0 place-items-center rounded-full',
                mood === 'warning' ? 'bg-red-500/15 text-red-400'
                  : mood === 'confident' || mood === 'excited' ? 'bg-emerald-500/15 text-emerald-400'
                    : mood === 'thinking' ? 'bg-violet-500/15 text-violet-300'
                      : 'bg-emerald-500/15 text-emerald-400')}>
                <span className={cx('h-2 w-2 rounded-full',
                  mood === 'warning' ? 'bg-red-400' : mood === 'confident' || mood === 'excited' ? 'bg-emerald-400'
                    : mood === 'thinking' ? 'bg-violet-300' : 'bg-emerald-400',
                  (voice.listening || voice.speaking || thinking) && 'animate-pulse')} />
                {(voice.listening || voice.speaking || thinking) && (
                  <span className="absolute inset-0 animate-ping rounded-full border border-current opacity-30" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold leading-tight text-white/90">{BUX_STATUS[mood].title}</p>
                <p className="truncate text-[10.5px] text-white/40">{BUX_STATUS[mood].sub}</p>
              </div>
              {/* Kichik to‘lqin — gapirganda jonlanadi */}
              <div aria-hidden className="flex h-5 items-center gap-[2px]">
                {Array.from({ length: 5 }, (_, i) => (
                  <span key={i} className="w-[2px] rounded-full bg-orange-400/80"
                    style={{
                      height: voice.speaking || voice.listening ? `${5 + Math.abs(Math.sin((i + 1) * 1.3)) * 12}px` : `${3 + (i % 3) * 2}px`,
                      transition: 'height 160ms ease-out',
                    }} />
                ))}
              </div>
            </div>

            {/* Eshitilgan savol (pufakcha emas — bitta satr) */}
            <div className="mt-3 min-h-[52px] w-full max-w-[420px] rounded-2xl border border-white/[.07] bg-white/[.03] px-3.5 py-2.5 backdrop-blur-xl">
              {voice.listening ? (
                <p className="flex items-center gap-2 text-[12.5px] text-orange-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> {stt ? `“${stt}”` : 'Gapiring…'}
                </p>
              ) : asked ? (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/30">Savolingiz</p>
                  <p className="mt-0.5 line-clamp-2 text-[12.5px] text-white/80">“{asked}”</p>
                </>
              ) : (
                <p className="text-[12px] leading-relaxed text-white/40">
                  Mikrofonni bosing yoki pastdan yozing — BUXAI javobni <b className="text-white/60">ovoz bilan</b> aytadi.
                </p>
              )}
            </div>

            {/* Javob matni (nazorat uchun, ovoz bilan birga) */}
            {answerText && !voice.listening && (
              <div className="mt-2.5 w-full max-w-[420px] rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-500/[.09] to-transparent p-3.5 backdrop-blur-xl">
                <div className="mb-1.5 flex items-center gap-2">
                  <Volume2 className={cx('h-3.5 w-3.5', voice.speaking ? 'text-orange-400' : 'text-white/35')} />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-white/35">
                    {voice.speaking ? 'Aytmoqda…' : 'Javob'}
                  </span>
                  <span className={cx('ml-auto rounded px-1.5 py-0.5 text-[9px] font-bold uppercase',
                    engine === 'gemini' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/[.07] text-white/40')}>
                    {engine === 'gemini' ? `Gemini ${gemini?.numbersVerified ? '✓' : ''}` : 'Qoida dvigateli'}
                  </span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-white/85">{answerText}</p>
                {gemini?.error && (
                  <p className="mt-1.5 flex items-start gap-1.5 text-[10.5px] text-orange-300/80">
                    <Info className="mt-px h-3 w-3 shrink-0" />{gemini.error}
                  </p>
                )}
              </div>
            )}

            {error && (
              <div className="mt-2.5 flex w-full max-w-[420px] items-start gap-2 rounded-xl border border-red-500/25 bg-red-500/[.08] px-3 py-2 text-[11.5px] text-red-200">
                <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
                <span className="flex-1">{error}</span>
                <button onClick={() => setError(null)} className="text-white/40 hover:text-white" aria-label="Yopish">✕</button>
              </div>
            )}
          </div>

          {/* ── O‘NG: dinamik panellar ── */}
          <div className="min-w-0">
            <AnalyticsPanels data={panel} intent={intent} cur={filters.currency} loading={thinking && !panel} />

            {/* Tavsiya etilgan savollar */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((sg) => (
                <button key={sg.q} onClick={() => void ask(sg.q)} disabled={thinking}
                  className="rounded-full border border-white/[.09] bg-white/[.04] px-2.5 py-1 text-[11px] text-white/60 transition hover:border-orange-500/40 hover:text-white disabled:opacity-40">
                  {sg.short}
                </button>
              ))}
              <button onClick={() => setTab('insights')}
                className="flex items-center gap-1 rounded-full border border-white/[.09] bg-white/[.04] px-2.5 py-1 text-[11px] text-white/60 transition hover:text-white">
                Barchasi <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* ── PAST: mikrofon paneli (mobil va desktop) ── */}
          <div className="relative order-last w-full lg:col-span-2">
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 rounded-3xl border border-white/[.08] bg-[#0c0c0c]/85 p-3 backdrop-blur-2xl sm:flex-row sm:gap-2.5 sm:p-3.5">
              {/* Mikrofon */}
              <div className="relative shrink-0">
                {(voice.listening || voice.speaking) && (
                  <>
                    <span className="pointer-events-none absolute inset-0 rounded-2xl border border-orange-500/40 bux-mic-ring" />
                    <span className="pointer-events-none absolute inset-0 rounded-2xl border border-orange-500/30 bux-mic-ring" style={{ animationDelay: '600ms' }} />
                  </>
                )}
                <button type="button" onClick={onMic} disabled={voice.sttEngine === 'none' || thinking}
                  aria-label={voice.listening ? 'Tinglashni to‘xtatish' : 'Ovoz bilan savol berish'}
                  className={cx('relative grid h-14 w-14 place-items-center rounded-2xl transition sm:h-12 sm:w-12',
                    voice.listening ? 'bg-orange-500 text-black shadow-[0_0_36px_rgba(255,121,0,.55)]'
                      : 'bg-gradient-to-br from-orange-500 to-[#FF4D2E] text-black shadow-[0_0_24px_rgba(255,121,0,.35)] hover:shadow-[0_0_36px_rgba(255,121,0,.6)]',
                    (voice.sttEngine === 'none' || thinking) && 'cursor-not-allowed opacity-40')}>
                  {voice.listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
              </div>

              {/* Matn kiritish (mikrofon ishlamasa ham) */}
              <form onSubmit={(e) => { e.preventDefault(); const q = input.trim(); if (q) { setInput(''); void ask(q); } }}
                className="flex min-w-0 flex-1 items-center gap-1.5 rounded-2xl border border-white/[.08] bg-white/[.04] px-3 py-1.5">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-orange-400/70" />
                <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="AI savol"
                  placeholder={ent.aiLeft === 0 ? 'Bu oy limiti tugadi — tarifni yangilang' : 'Savolingizni yozing…'}
                  className="h-8 min-w-0 flex-1 bg-transparent text-[13px] text-white outline-none placeholder:text-white/30" />
                <button type="submit" disabled={!input.trim() || thinking} aria-label="Yuborish"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[.08] text-white/70 transition hover:bg-orange-500 hover:text-black disabled:opacity-30">
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>

              {/* To‘xtatish / qayta eshitish */}
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" onClick={() => voice.stop()} disabled={!voice.speaking} aria-label="Ovozni to‘xtatish"
                  className="grid h-10 w-10 place-items-center rounded-xl bg-white/[.05] text-white/60 transition hover:text-white disabled:opacity-30 sm:h-9 sm:w-9">
                  <Square className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => { if (answerText) void voice.speak(answerText); }} disabled={!answerText}
                  aria-label="Qayta eshitish"
                  className="grid h-10 w-10 place-items-center rounded-xl bg-white/[.05] text-white/60 transition hover:text-white disabled:opacity-30 sm:h-9 sm:w-9">
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] text-white/30">
              <span className="flex items-center gap-1">
                <span className={cx('h-1.5 w-1.5 rounded-full', voice.sttEngine === 'none' ? 'bg-red-400' : 'bg-emerald-400')} />
                {micHint}
              </span>
              <span>·</span>
              <span>{limit?.limit === null || limit?.limit === undefined ? 'Savollar: cheksiz' : `Qoldi: ${limit.left ?? '—'} / ${limit.limit}`}</span>
              {engine && <><span>·</span><span>{engine === 'gemini' ? `Gemini ${gemini?.model ?? ''}` : 'Qoida dvigateli (Gemini kaliti yo‘q)'}</span></>}
              {voice.error && <><span>·</span><span className="text-orange-300">{voice.error}</span></>}
            </div>
          </div>
        </div>
      )}

      <VoiceSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} voice={voice} />
    </div>
  );
}

// ─── Insightlar (savol berilmasa proaktiv ko‘rsatiladi) ───────
function InsightsGrid({ onPick }: { onPick: (q: string) => void }) {
  const { db, filters, go } = useApp();
  const s = useMemo(() => scopeOf(db, filters), [db, filters]);
  const cards = useMemo(() => insightCards(db, s, filters.currency, { from: filters.from, to: filters.to }), [db, s, filters]);
  return (
    <div className="relative">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[12px] text-white/45">Kompaniya ma’lumotlaridan avtomatik hisoblangan insightlar</p>
        <button onClick={() => go('approvals')} className="flex items-center gap-1 text-[11.5px] text-orange-400 hover:text-orange-300">
          <ShieldAlert className="h-3.5 w-3.5" /> Tasdiqlash markazi
        </button>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c, i) => (
          <button key={i} onClick={() => onPick(c.prompt)}
            className="group rounded-2xl border border-white/[.07] bg-[#0f0f0f]/80 p-3.5 text-left backdrop-blur-xl transition hover:border-orange-500/30 hover:bg-[#141414]">
            <div className="mb-1.5 flex items-center justify-between">
              <span className={cx('rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider',
                c.kind === 'fact' ? 'bg-emerald-500/15 text-emerald-300' : c.kind === 'estimate' ? 'bg-sky-500/15 text-sky-300' : 'bg-orange-500/15 text-orange-300')}>
                {c.kind === 'fact' ? 'FAKT' : c.kind === 'estimate' ? 'TAXMIN' : 'TAVSIYA'}
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-white/20 transition group-hover:translate-x-0.5 group-hover:text-orange-400" />
            </div>
            <p className="text-[12.5px] font-semibold leading-snug text-white/90">{c.title}</p>
            <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-white/45">{c.body}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

