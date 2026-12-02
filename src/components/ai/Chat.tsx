'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Lightbulb, AlertTriangle, TrendingUp, BarChart3, CheckCircle2, ArrowUpRight, Info, ShieldCheck, Database, RotateCcw, Mic, MicOff, Volume2, VolumeX, Square, Play, Settings2, Sparkles } from 'lucide-react';
import { useApp } from '@/lib/store';
import { ask, SUGGESTED, type AiAnswer, type AiAction } from '@/lib/ai';
import { scopeOf } from '@/lib/analytics';
import { cx, Badge, Delta, Button, Modal } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { roleOf } from '@/lib/rbac';
import { useBilling, useEntitlements } from '@/lib/billing/store';
import { RobotFace, RobotAvatar, type RobotMood } from './RobotFace';
import { useVoice, VOICE_LANGS, VOICE_HINT } from '@/lib/voice';
import { answerToSpeech, moodForAnswer } from '@/lib/ai-speech';

type Msg = { id: number; role: 'user' | 'ai'; text?: string; answer?: AiAnswer & { intent: string } };

export const INSIGHT_META = {
  insight: { icon: Lightbulb, label: '💡 Insight', tone: 'text-amber-500 bg-amber-500/10 border-amber-500/20' },
  risk: { icon: AlertTriangle, label: '⚠️ Risk', tone: 'text-neg bg-neg/10 border-neg/20' },
  opportunity: { icon: TrendingUp, label: '📈 Imkoniyat', tone: 'text-pos bg-pos/10 border-pos/20' },
  analysis: { icon: BarChart3, label: '📊 Tahlil', tone: 'text-sky-500 bg-sky-500/10 border-sky-500/20' },
  recommendation: { icon: CheckCircle2, label: '✅ Tavsiya', tone: 'text-accent bg-accent-soft border-accent/20' },
} as const;

const KIND = { fact: { label: 'FAKT', cls: 'border-pos/30 bg-pos/[.06]', badge: 'pos' as const }, estimate: { label: 'TAXMIN', cls: 'border-sky-500/30 bg-sky-500/[.06]', badge: 'info' as const }, recommendation: { label: 'TAVSIYA', cls: 'border-accent/30 bg-accent-soft', badge: 'accent' as const } };

let seq = 1;
const STORE_KEY = 'finexpert.ai.history';

export function Chat({ compact, initialPrompt }: { compact?: boolean; initialPrompt?: string }) {
  const { db, filters, go, closeAi, dispatch, role } = useApp();
  const t = useT();
  const [msgs, setMsgs] = useState<Msg[]>(() => { try { return JSON.parse(sessionStorage.getItem(STORE_KEY) || '[]'); } catch { return []; } });
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [explain, setExplain] = useState<AiAnswer | null>(null);
  const ent = useEntitlements();
  const askQuota = useBilling((s) => s.askAi);
  const endRef = useRef<HTMLDivElement>(null);
  const s = useMemo(() => scopeOf(db, filters), [db, filters]);
  const sent = useRef(false);
  // ── Ovozli suhbat ──
  const voice = useVoice();
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [introAnswered, setIntroAnswered] = useState(false);

  const lastAnswer = useMemo(() => [...msgs].reverse().find((m) => m.answer)?.answer ?? null, [msgs]);
  /** Robotning joriy emotsiyasi — holat va oxirgi javob mazmunidan. */
  const mood: RobotMood = voice.listening
    ? 'listening'
    : voice.speaking
      ? 'speaking'
      : thinking
        ? 'thinking'
        : voice.error
          ? 'error'
          : lastAnswer ? moodForAnswer(lastAnswer) : 'waiting';

  useEffect(() => { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(msgs.slice(-30))); } catch { /* ignore */ } endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, thinking]);
  const send = (q: string) => {
    const text = q.trim(); if (!text || thinking) return;
    // Tarif cheklovi: AI CFO savollar limiti (backendda ham tekshiriladi)
    const quota = askQuota();
    if (!quota.ok) {
      setMsgs((m) => [...m, { id: seq++, role: 'user', text }, { id: seq++, role: 'ai', text: `⚠️ ${quota.error || 'Limit tugadi.'} Hisob sahifasida tarifni yangilang yoki keyingi oyni kuting.` }]);
      setInput('');
      return;
    }
    setMsgs((m) => [...m, { id: seq++, role: 'user', text }]); setInput(''); setThinking(true);
    setTimeout(() => {
      const a = ask(db, s, filters.currency, { from: filters.from, to: filters.to }, text);
      const id = seq++;
      setMsgs((m) => [...m, { id, role: 'ai', answer: a }]);
      setThinking(false);
      // Ovoz yoqilgan bo‘lsa — robot javobni ovozda aytadi (matn bir vaqtda ekranda)
      if (voice.settings.enabled && voice.settings.autoSpeak && !compact) {
        setSpeakingId(id);
        void voice.speak(answerToSpeech(a)).finally(() => setSpeakingId(null));
      }
    }, 450 + Math.random() * 450);
  };
  useEffect(() => { if (initialPrompt && !sent.current) { sent.current = true; send(initialPrompt); } }, [initialPrompt]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Mikrofon: tinglash → matn → ovozli javob. */
  const askByVoice = () => {
    if (voice.listening) { voice.stopListening(); return; }
    voice.listen((text) => { if (text) send(text); });
  };

  /** Javobni qayta eshitish. */
  const replay = (m: Msg) => {
    const text = m.answer ? answerToSpeech(m.answer) : m.text || '';
    if (!text) return;
    setSpeakingId(m.id);
    void voice.speak(text).finally(() => setSpeakingId(null));
  };

  const act = (a: AiAction, ans: AiAnswer) => {
    if (a.type === 'nav' && a.module) { go(a.module, a.tab, a.params); if (compact) closeAi(); }
    if (a.type === 'ask' && a.prompt) send(a.prompt);
    if (a.type === 'explain') setExplain(ans);
    if (a.type === 'propose' && a.proposal) {
      const p = a.proposal;
      const r = dispatch('approval.request', { kind: 'ai_action', title: `AI taklifi: ${p.title}`, description: p.description, amount: p.amount, companyId: filters.companyId === 'all' ? (p.data.companyId as string) || 'trd' : filters.companyId, approverRole: p.approverRole, deadline: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), payload: { action: p.action, data: p.data } }, { success: 'Taklif Tasdiqlash markaziga yuborildi' });
      if (r) setMsgs((m) => [...m, { id: seq++, role: 'ai', text: `✅ “${p.title}” tasdiqlash uchun yuborildi. Moliyaviy yozuvlar faqat mas’ul shaxs tasdiqlagandan keyin o‘zgaradi.` }]);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {/* Robot salomlashuvi — ovozli suhbat shu yerdan boshlanadi */}
        <div className="flex gap-3">
          <div className="flex flex-col items-center gap-1">
            <RobotFace mood={introAnswered ? mood : (voice.listening ? 'listening' : voice.speaking ? 'speaking' : 'happy')} size={compact ? 44 : 56} amplitude={voice.level} />
            <span className={cx('text-[9.5px] font-medium', voice.speaking ? 'text-accent' : voice.listening ? 'text-pos' : 'text-t3')}>
              {voice.listening ? 'Tinglayapman…' : voice.speaking ? 'Gapiryapman…' : thinking ? 'O‘ylayapman…' : 'AI CFO'}
            </span>
          </div>
          <div className="max-w-[92%] rounded-2xl rounded-tl-md border border-line bg-surface-2 px-4 py-3">
            <p className="text-[13.5px] font-semibold text-t1">{t('ai.greeting')}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-t2">{roleOf(role).persona.split(' ')[0]}, men kompaniyangizning buxgalteriya va operatsion ma’lumotlari asosida javob beraman. Har bir javobda <b className="text-pos">FAKT</b>, <b className="text-sky-500">TAXMIN</b> va <b className="text-accent">TAVSIYA</b> ajratib ko‘rsatiladi.</p>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-t3"><Database className="h-3 w-3" /> Kontekst: {filters.companyId === 'all' ? 'BALANS GROUP (konsolidatsiya)' : db.companies.find((c) => c.id === filters.companyId)?.name} · {filters.currency}</p>
          </div>
        </div>
        {msgs.length === 0 && (
          <div className="pl-[68px]">
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => { setIntroAnswered(true); askByVoice(); }} disabled={!voice.supported.stt}
                className={cx('relative inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium transition',
                  voice.listening ? 'bg-pos/15 text-pos mic-live' : 'bg-accent text-white hover:brightness-110',
                  !voice.supported.stt && 'cursor-not-allowed opacity-50')}>
                {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {voice.listening ? 'Tinglashni to‘xtatish' : 'Ovoz bilan gaplashish'}
              </button>
              <button onClick={() => { setIntroAnswered(true); void voice.speak(t('ai.greeting')); }} disabled={voice.engine === 'none'}
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-[12.5px] text-t2 transition hover:text-t1 disabled:opacity-50">
                <Volume2 className="h-4 w-4" /> Salomlashuvni eshitish
              </button>
              <button onClick={() => setVoiceOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-[12.5px] text-t2 transition hover:text-t1">
                <Settings2 className="h-4 w-4" /> Ovoz sozlamalari
              </button>
            </div>
            {!voice.supported.stt && (
              <p className="mt-1.5 text-[10.5px] text-t3">Bu brauzerda mikrofon orqali nutqni aniqlash yo‘q (Chrome yoki Edge tavsiya etiladi) — savolni matn bilan yozing.</p>
            )}
          </div>
        )}
        {msgs.length === 0 && (
          <div className={cx('grid gap-2 pl-11', compact ? 'grid-cols-1' : 'sm:grid-cols-2')}>
            {SUGGESTED.slice(0, compact ? 6 : 11).map((q) => <button key={q} onClick={() => send(q)} className="group flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-left text-[12.5px] text-t1 transition hover:border-accent/40 hover:bg-accent-soft">{q}<ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-t3 group-hover:text-accent" /></button>)}
          </div>
        )}
        {msgs.map((m) => m.role === 'user' ? (
          <div key={m.id} className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-tr-md bg-gradient-to-br from-accent to-accent-2 px-4 py-2.5 text-[13.5px] text-white shadow-card">{m.text}</div></div>
        ) : m.answer ? <AnswerView key={m.id} a={m.answer} onAction={(x) => act(x, m.answer!)} compact={compact}
            robotMood={speakingId === m.id ? 'speaking' : undefined} level={voice.level}
            onReplay={() => replay(m)} speaking={speakingId === m.id} onStop={voice.stop} /> : (
          <div key={m.id} className="flex gap-3"><RobotAvatar mood={speakingId === m.id ? 'speaking' : 'happy'} size={32} /><div className="rounded-2xl rounded-tl-md border border-pos/25 bg-pos/[.06] px-4 py-2.5 text-[13px] text-t1">{m.text}</div></div>
        ))}
        {thinking && (
          <div className="flex gap-3"><RobotAvatar mood="thinking" size={32} /><div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-surface-2 px-4 py-3 text-[12.5px] text-t3">
            <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${i * 120}ms` }} />)}</span> Bosh kitob va sub-kitoblar tahlil qilinmoqda…
          </div></div>
        )}
        <div ref={endRef} />
      </div>
      <div className="border-t border-line p-3">
        {msgs.length > 0 && <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">{SUGGESTED.slice(0, 8).map((q) => <button key={q} onClick={() => send(q)} className="shrink-0 rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-[11.5px] text-t2 hover:text-t1">{q}</button>)}<button onClick={() => { setMsgs([]); }} className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] text-t3 hover:text-t1"><RotateCcw className="h-3 w-3" />Tozalash</button></div>}
        {/* Ovoz holati: tinglanmoqda / gapirilmoqda */}
        {(voice.listening || voice.speaking || voice.transcript) && (
          <div className={cx('mb-2 flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px]',
            voice.listening ? 'border-pos/30 bg-pos/[.07] text-pos' : 'border-accent/30 bg-accent-soft text-t1')}>
            {voice.listening ? <Mic className="h-3.5 w-3.5 shrink-0 animate-pulse" /> : <Volume2 className="h-3.5 w-3.5 shrink-0" />}
            <span className="min-w-0 flex-1 truncate">{voice.listening ? (voice.transcript || 'Eshityapman… savolingizni ayting') : 'Javob o‘qilmoqda…'}</span>
            {voice.speaking && <button onClick={voice.stop} className="shrink-0 rounded-lg px-2 py-0.5 text-[11.5px] hover:bg-surface-solid" aria-label="Ovozni to‘xtatish"><Square className="h-3 w-3" /></button>}
          </div>
        )}
        {voice.error && (
          <div className="mb-2 flex items-start gap-2 rounded-xl border border-warn/30 bg-warn/[.08] px-3 py-2 text-[11.5px] text-t1">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn" />
            <span className="flex-1">{voice.error}</span>
            <button onClick={voice.resetError} className="shrink-0 text-t3 hover:text-t1" aria-label="Yopish">✕</button>
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-1.5 rounded-2xl border border-line bg-surface-2 p-1.5 pl-3.5 focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--accent-soft)]">
          <Sparkles className="h-4 w-4 shrink-0 text-accent" />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={ent.aiLeft === 0 ? 'Bu oy uchun savol limiti tugadi — tarifni yangilang' : t('ai.placeholder')} className="h-9 min-w-0 flex-1 bg-transparent text-[13.5px] text-t1 outline-none placeholder:text-t3" aria-label="AI savol" />
          {/* Mikrofon — ovoz bilan savol */}
          <button type="button" onClick={askByVoice} disabled={!voice.supported.stt || thinking}
            title={voice.supported.stt ? 'Ovoz bilan savol berish' : 'Bu brauzerda mikrofon qo‘llanmaydi'}
            aria-label={voice.listening ? 'Tinglashni to‘xtatish' : 'Ovoz bilan savol berish'}
            className={cx('relative grid h-9 w-9 shrink-0 place-items-center rounded-xl transition',
              voice.listening ? 'bg-pos text-white mic-live' : 'bg-surface-3 text-t2 hover:text-t1',
              (!voice.supported.stt || thinking) && 'cursor-not-allowed opacity-40')}>
            {voice.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          {/* Oxirgi javobni qayta eshitish */}
          <button type="button" onClick={() => { const last = [...msgs].reverse().find((m) => m.answer || m.text); if (last) replay(last); }}
            disabled={voice.engine === 'none' || !msgs.length}
            title="Oxirgi javobni qayta eshitish" aria-label="Qayta eshitish"
            className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl transition', voice.speaking ? 'bg-accent-soft text-accent' : 'bg-surface-3 text-t2 hover:text-t1', (voice.engine === 'none' || !msgs.length) && 'opacity-40')}>
            {voice.speaking ? <Square className="h-3.5 w-3.5" onClick={voice.stop} /> : <Play className="h-4 w-4" />}
          </button>
          <button type="submit" disabled={!input.trim() || thinking} className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white transition disabled:opacity-40" aria-label="Yuborish"><Send className="h-4 w-4" /></button>
        </form>
        <p className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-snug text-t3"><ShieldCheck className="mt-px h-3 w-3 shrink-0" />AI javoblari DEMO ma’lumotlarga asoslangan va rasmiy moliyaviy/soliq maslahati emas. AI hech qachon buxgalteriya yozuvlarini o‘zi o‘zgartirmaydi — barcha takliflar tasdiqlashdan o‘tadi.</p>
      </div>
      <VoiceSettings open={voiceOpen} onClose={() => setVoiceOpen(false)} voice={voice} />
      <Modal open={!!explain} onClose={() => setExplain(null)} title="Hisob-kitob qanday qilingan?" icon={<Info className="h-4 w-4" />} size="md">
        {explain && (
          <div className="space-y-3 text-[13px] leading-relaxed text-t2">
            {explain.explain && <p>{explain.explain}</p>}
            <div><p className="mb-1 text-[11.5px] font-semibold uppercase tracking-wide text-t3">Ma’lumot manbalari</p><ul className="list-disc space-y-0.5 pl-5">{explain.sources.map((s) => <li key={s}>{s}</li>)}</ul></div>
            <p className="rounded-xl border border-line bg-surface-2 p-3 text-[12px]">Bu javob brauzer ichidagi qoidaga asoslangan tahlil dvigateli tomonidan tayyorlangan. Tashqi AI modeli ulanmagan (Sozlamalar → Integratsiyalar).</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

/** Kichik robot avatar (xabarlar uchun). */
function AiAvatar() { return <RobotAvatar mood="happy" size={32} />; }

function AnswerView({ a, onAction, compact, robotMood, level = 0, onReplay, speaking, onStop }: {
  a: AiAnswer; onAction: (x: AiAction) => void; compact?: boolean;
  robotMood?: RobotMood; level?: number; onReplay?: () => void; speaking?: boolean; onStop?: () => void;
}) {
  const meta = INSIGHT_META[a.insight];
  return (
    <div className="anim-rise flex gap-3">
      <RobotFace mood={robotMood ?? moodForAnswer(a)} size={32} amplitude={level} idle={false} />
      <div className="min-w-0 max-w-[96%] flex-1 rounded-2xl rounded-tl-md border border-line bg-surface-2 p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className={cx('rounded-md border px-1.5 py-0.5 text-[10.5px] font-semibold', meta.tone)}>{meta.label}</span><Badge tone="warn">DEMO</Badge>
          {!compact && (onReplay || speaking) && (
            <button onClick={() => (speaking ? onStop?.() : onReplay?.())} title={speaking ? 'To‘xtatish' : 'Ovozda eshitish'}
              aria-label={speaking ? 'Ovozni to‘xtatish' : 'Ovozda eshitish'}
              className={cx('ml-auto grid h-6 w-6 place-items-center rounded-md border transition', speaking ? 'border-accent bg-accent-soft text-accent' : 'border-line text-t3 hover:text-t1')}>
              {speaking ? <Square className="h-3 w-3" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
        <h4 className="text-[14px] font-semibold text-t1">{a.title}</h4>
        {a.metrics && a.metrics.length > 0 && (
          <div className={cx('mt-3 grid gap-2', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4')}>
            {a.metrics.map((m) => <div key={m.label} className="rounded-xl border border-line bg-surface-solid/60 p-2.5"><div className="truncate text-[10.5px] text-t3">{m.label}</div><div className="num mt-0.5 text-[14px] font-semibold text-t1">{m.value}</div>{m.delta !== undefined && <Delta v={m.delta} good={m.good} />}</div>)}
          </div>
        )}
        <div className="mt-3 space-y-2">
          {a.blocks.map((b, i) => (
            <div key={i} className={cx('rounded-xl border-l-[3px] border px-3 py-2', KIND[b.kind].cls)}>
              <Badge tone={KIND[b.kind].badge} className="mb-1">{KIND[b.kind].label}</Badge>
              <p className="text-[12.8px] leading-relaxed text-t1">{b.text}</p>
            </div>
          ))}
        </div>
        {a.table && a.table.rows.length > 0 && (
          <div className="thin-scroll mt-3 overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-[12px]"><thead className="bg-surface-3"><tr>{a.table.cols.map((c) => <th key={c} className="whitespace-nowrap px-2.5 py-1.5 text-left font-semibold text-t3">{c}</th>)}</tr></thead>
              <tbody>{a.table.rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className={cx('whitespace-nowrap px-2.5 py-1.5 text-t1', j > 0 && 'num')}>{c}</td>)}</tr>)}</tbody></table>
          </div>
        )}
        {a.actions.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{a.actions.map((x) => <Button key={x.label} size="xs" variant={x.type === 'propose' ? 'primary' : x.type === 'nav' ? 'secondary' : 'soft'} onClick={() => onAction(x)} icon={x.type === 'propose' ? <ShieldCheck className="h-3 w-3" /> : x.type === 'explain' ? <Info className="h-3 w-3" /> : undefined}>{x.label}</Button>)}</div>}
        {a.sources.length > 0 && <p className="mt-2.5 text-[10.5px] text-t3">Manba: {a.sources.join(' · ')}</p>}
      </div>
    </div>
  );
}


/**
 * OVOZ SOZLAMALARI
 * Tezlik, balandlik, ovoz, til va "gapirganda to‘xtatish" (barge-in).
 * Qaysi dvigatel ishlayotgani ochiq yoziladi — soxta "AI ovoz" yo‘q.
 */
function VoiceSettings({ open, onClose, voice }: { open: boolean; onClose: () => void; voice: ReturnType<typeof useVoice> }) {
  const { settings, setSettings, voices, engine, supported, voiceMissing, activeVoice } = voice;
  const engineLabel = engine === 'server' ? 'Server ovoz xizmati' : engine === 'browser' ? 'Brauzer ovozi' : 'Ovoz mavjud emas — matn rejimi';
  return (
    <Modal open={open} onClose={onClose} title="AI CFO ovoz sozlamalari" icon={<Settings2 className="h-4 w-4" />} size="md">
      <div className="space-y-4">
        <div className={cx('rounded-xl border p-3 text-[12px]', engine === 'none' ? 'border-warn/30 bg-warn/[.07]' : 'border-line bg-surface-2')}>
          <p className="flex items-center gap-1.5 font-semibold text-t1">
            <Volume2 className="h-3.5 w-3.5 text-accent" />{engineLabel}
          </p>
          <p className="mt-1 leading-relaxed text-t2">
            {engine === 'server'
              ? 'Ovoz serverdagi xizmat orqali sintez qilinadi (kalitlar faqat serverda).'
              : engine === 'browser'
                ? 'Ovoz qurilmangizdagi nutq sintezatori orqali chiqadi — internet va API kaliti kerak emas.'
                : 'Bu qurilmada ovoz chiqarish qo‘llanmaydi. Suhbat matn bilan davom etadi.'}
            {supported.stt ? ' Mikrofon orqali savol berish mumkin.' : ' Mikrofon bu brauzerda qo‘llanmaydi.'}
          </p>
          {voiceMissing && activeVoice && (
            <p className="mt-1.5 text-[11px] text-warn">Qurilmada o‘zbekcha ovoz topilmadi — vaqtincha “{activeVoice.lang}” ovozi ishlatiladi.</p>
          )}
        </div>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
          <span><span className="block text-[12.5px] font-medium text-t1">Ovozli javob</span><span className="text-[11px] text-t3">Javobni avtomatik ovozda o‘qish</span></span>
          <input type="checkbox" checked={settings.autoSpeak} onChange={(e) => setSettings({ ...settings, autoSpeak: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
          <span><span className="block text-[12.5px] font-medium text-t1">Navbatni berish (barge-in)</span><span className="text-[11px] text-t3">Men gapira boshlasam, AI darhol to‘xtaydi</span></span>
          <input type="checkbox" checked={settings.bargeIn} onChange={(e) => setSettings({ ...settings, bargeIn: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
        </label>

        <div>
          <p className="mb-1.5 text-[12px] font-medium text-t2">Til</p>
          <div className="flex gap-1.5">
            {VOICE_LANGS.map((l) => (
              <button key={l.id} onClick={() => setSettings({ ...settings, lang: l.id, voiceURI: null })}
                className={cx('flex-1 rounded-lg border px-2 py-1.5 text-[12px] transition', settings.lang === l.id ? 'border-accent bg-accent-soft text-accent' : 'border-line text-t2 hover:text-t1')}>
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between"><p className="text-[12px] font-medium text-t2">Tezlik</p><span className="num text-[11.5px] text-t3">{settings.rate.toFixed(1)}×</span></div>
          <input type="range" min={0.6} max={1.6} step={0.1} value={settings.rate} onChange={(e) => setSettings({ ...settings, rate: Number(e.target.value) })} className="w-full accent-[var(--accent)]" />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between"><p className="text-[12px] font-medium text-t2">Balandlik (ohang)</p><span className="num text-[11.5px] text-t3">{settings.pitch.toFixed(1)}</span></div>
          <input type="range" min={0.6} max={1.4} step={0.1} value={settings.pitch} onChange={(e) => setSettings({ ...settings, pitch: Number(e.target.value) })} className="w-full accent-[var(--accent)]" />
        </div>

        {voices.length > 0 && (
          <div>
            <p className="mb-1.5 text-[12px] font-medium text-t2">Ovoz</p>
            <select value={settings.voiceURI ?? ''} onChange={(e) => setSettings({ ...settings, voiceURI: e.target.value || null })} className="field h-9 text-[12.5px]">
              <option value="">Avtomatik (til bo‘yicha)</option>
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}
            </select>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 p-3">
          <p className="text-[11.5px] leading-snug text-t3">{VOICE_HINT} — ovoz xizmati sozlanmagan bo‘lsa brauzer ovozi ishlatiladi. Kalitlar hech qachon brauzerga yuborilmaydi.</p>
          <Button size="sm" variant="secondary" icon={<Play className="h-3.5 w-3.5" />} onClick={() => void voice.speak('Salom! Men AI CFO. Moliyaviy savolingizni bering.')}>Sinash</Button>
        </div>
      </div>
    </Modal>
  );
}
