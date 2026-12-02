'use client';
import { Play, Settings2, Volume2 } from 'lucide-react';
import { useVoice, VOICE_LANGS, VOICE_HINT } from '@/lib/voice';
import { cx, Button, Modal } from '@/components/ui';

/**
 * OVOZ SOZLAMALARI
 * Tezlik, balandlik, ovoz, til va "gapirganda to‘xtatish" (barge-in).
 * Qaysi dvigatel ishlayotgani ochiq yoziladi — soxta "AI ovoz" yo‘q.
 */
export function VoiceSettings({ open, onClose, voice }: { open: boolean; onClose: () => void; voice: ReturnType<typeof useVoice> }) {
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
            {supported.serverStt ? ' Mikrofon server orqali ishlaydi.' : supported.stt ? ' Mikrofon orqali savol berish mumkin.' : ' Mikrofon bu brauzerda qo‘llanmaydi.'}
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
