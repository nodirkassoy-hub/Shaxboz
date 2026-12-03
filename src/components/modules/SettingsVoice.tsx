'use client';
/**
 * SOZLAMALAR → AI CFO OVOZI
 *
 * Ovoz sozlamalari shu yerda ham, AI CFO suhbat oynasida ham bir xil manbadan
 * (`useVoice`) o'qiladi — ikki joyda ikki xil holat bo'lmaydi.
 */
import { useState } from 'react';
import { Volume2, Mic, Bot, ShieldCheck, Check } from 'lucide-react';
import { useVoice, VOICE_LANGS, VOICE_HINT } from '@/lib/voice';
import { BuxRobot } from '@/components/ai/BuxRobot';
import { Card, CardHeader, Button, Badge, Field, cx } from '@/components/ui';

export function VoiceSection() {
  const voice = useVoice();
  const [tested, setTested] = useState(false);
  const engineLabel = voice.engine === 'server' ? 'Server ovoz xizmati' : voice.engine === 'browser' ? 'Brauzer ovozi (qurilma)' : 'Ovoz mavjud emas — matn rejimi';
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader title="Robot ovozli yordamchi" subtitle="AI CFO javobni ovozda aytadi va mikrofon orqali savol oladi" icon={<Bot className="h-4 w-4" />}
          actions={<Badge tone={voice.engine === 'none' ? 'neg' : 'pos'}>{engineLabel}</Badge>} />
        <div className="flex items-center gap-4">
          <BuxRobot
            state={voice.speaking ? 'speaking' : voice.listening ? 'listening' : 'idle'}
            size={84}
            amplitude={voice.level}
            showLabel={false}
            glow={0}
          />
          <div className="min-w-0 flex-1 space-y-1.5 text-[12px]">
            <p className="flex items-center gap-1.5 text-t1"><Volume2 className={cx('h-3.5 w-3.5', voice.engine === 'none' ? 'text-t3' : 'text-pos')} />Ovoz chiqarish: {voice.engine === 'none' ? 'ulanmagan' : 'tayyor'}</p>
            <p className="flex items-center gap-1.5 text-t1"><Mic className={cx('h-3.5 w-3.5', voice.sttEngine !== 'none' ? 'text-pos' : 'text-t3')} />Mikrofon: {voice.sttEngine === 'server' ? 'server orqali (yozib yuboriladi)' : voice.sttEngine === 'browser' ? 'brauzer orqali' : 'qo‘llanmaydi'}</p>
            <p className="text-[11px] leading-snug text-t3">{voice.activeVoice ? `Ovoz: ${voice.activeVoice.name} (${voice.activeVoice.lang})` : 'Ovoz tanlanmagan — til bo‘yicha avtomatik.'}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Button size="xs" variant="primary" disabled={voice.engine === 'none'} onClick={() => { setTested(true); void voice.speak('Salom! Men FINEXPERT AI CFO. Moliyaviy savolingizni bering — javobni ovozda aytaman.'); }}>Ovozni sinash</Button>
              {voice.speaking && <Button size="xs" variant="ghost" onClick={voice.stop}>To‘xtatish</Button>}
            </div>
            {tested && voice.engine === 'none' && <p className="text-[11px] text-warn">Bu qurilmada ovoz sintezatori yo‘q. Suhbat matn bilan davom etadi — bu funksiya ishlamayotgani emas, qurilma cheklovi.</p>}
          </div>
        </div>
        <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-surface-2 p-2.5 text-[11px] leading-relaxed text-t3"><ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" />{VOICE_HINT} Nutqni aniqlash va sintez qilish so‘rovlari server orqali yuboriladi; API kalitlari brauzerga tushmaydi.</p>
      </Card>

      <Card>
        <CardHeader title="Ovoz parametrlari" icon={<Volume2 className="h-4 w-4" />} />
        <div className="space-y-3">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-line p-2.5">
            <span className="text-[12.5px] text-t1">Javobni avtomatik ovozda o‘qish</span>
            <input type="checkbox" checked={voice.settings.autoSpeak} onChange={(e) => voice.setSettings({ ...voice.settings, autoSpeak: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-line p-2.5">
            <span><span className="block text-[12.5px] text-t1">Navbatni berish (barge-in)</span><span className="text-[11px] text-t3">Gapira boshlasangiz AI to‘xtaydi</span></span>
            <input type="checkbox" checked={voice.settings.bargeIn} onChange={(e) => voice.setSettings({ ...voice.settings, bargeIn: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
          </label>
          <Field label="Til">
            <div className="flex gap-1.5">{VOICE_LANGS.map((l) => (
              <button key={l.id} onClick={() => voice.setSettings({ ...voice.settings, lang: l.id, voiceURI: null })}
                className={cx('flex-1 rounded-lg border px-2 py-1.5 text-[12px] transition', voice.settings.lang === l.id ? 'border-accent bg-accent-soft text-accent' : 'border-line text-t2 hover:text-t1')}>
                {l.label}
              </button>
            ))}</div>
          </Field>
          <div>
            <div className="mb-1 flex justify-between text-[12px]"><span className="text-t2">Tezlik</span><span className="num text-t3">{voice.settings.rate.toFixed(1)}×</span></div>
            <input type="range" min={0.6} max={1.6} step={0.1} value={voice.settings.rate} onChange={(e) => voice.setSettings({ ...voice.settings, rate: Number(e.target.value) })} className="w-full accent-[var(--accent)]" />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[12px]"><span className="text-t2">Balandlik</span><span className="num text-t3">{voice.settings.pitch.toFixed(1)}</span></div>
            <input type="range" min={0.6} max={1.4} step={0.1} value={voice.settings.pitch} onChange={(e) => voice.setSettings({ ...voice.settings, pitch: Number(e.target.value) })} className="w-full accent-[var(--accent)]" />
          </div>
          {voice.voices.length > 0 && (
            <Field label="Ovoz"><select value={voice.settings.voiceURI ?? ''} onChange={(e) => voice.setSettings({ ...voice.settings, voiceURI: e.target.value || null })} className="field h-9 text-[12.5px]">
              <option value="">Avtomatik (til bo‘yicha)</option>
              {voice.voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}
            </select></Field>
          )}
          <p className="flex items-center gap-1 text-[11px] text-t3"><Check className="h-3 w-3 text-pos" />Sozlamalar shu brauzerda saqlanadi (finexpert.voice.v1).</p>
        </div>
      </Card>
    </div>
  );
}
