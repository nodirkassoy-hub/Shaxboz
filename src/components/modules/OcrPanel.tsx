'use client';
/**
 * HUJJATDAN MA'LUMOT AJRATISH (OCR) PANELI
 *
 * Foydalanuvchi PDF/rasm yuklaydi yoki matnni qo'yadi. Server maydonlarni
 * ajratadi. Har bir topilgan qiymat **manba satri bilan** ko'rsatiladi —
 * foydalanuvchi tekshirib, kerak bo'lganini formaga qo'llaydi.
 *
 * Topilmagan maydon "topilmadi" deb turadi (bo'sh qoldirilmaydi, taxmin
 * qilinmaydi). Provayder bo'lmasa xabar ochiq: qo'lda kiritish yoki matn.
 */
import { useEffect, useState } from 'react';
import { ScanText, Upload, Check, AlertTriangle, Loader2, ChevronDown, Copy, Info } from 'lucide-react';
import { Button, Badge, Field, cx } from '@/components/ui';
import type { OcrField, OcrResult } from '@/lib/ocr';

export interface OcrValues {
  stir: string | null; invoiceNo: string | null; contractNo: string | null;
  date: string | null; dueDate: string | null; amount: number | null; vat: number | null; party: string | null;
}

export function OcrPanel({ onApply, onTitle }: { onApply: (v: OcrValues) => void; onTitle?: (t: string, kind?: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<OcrResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [status, setStatus] = useState<{ imageExtraction: boolean; provider: string | null; note: string } | null>(null);
  const [picked, setPicked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch('/api/ocr', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j && setStatus(j))
      .catch(() => setStatus(null));
  }, []);

  const run = async (payload: FormData | { text: string }) => {
    setBusy(true); setErr(null); setRes(null);
    try {
      const res2 = await fetch('/api/ocr', {
        method: 'POST',
        ...(payload instanceof FormData ? { body: payload } : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }),
      });
      const json = (await res2.json().catch(() => ({}))) as OcrResult;
      if (!res2.ok && res2.status !== 200) {
        setErr(json.error || `Server javobi: HTTP ${res2.status}`);
        if (json.fields?.length) setRes(json);
      } else {
        setRes(json);
        // Aniq topilgan maydonlarni standart holatda tanlangan qilamiz
        const p: Record<string, boolean> = {};
        for (const f of json.fields || []) if (f.value && f.confidence >= 0.8) p[f.key] = true;
        setPicked(p);
        if (!json.ok) setErr(json.error || 'Maydon topilmadi — qo‘lda kiritish kerak.');
      }
    } catch (e) {
      setErr(`Tarmoq xatosi: ${e instanceof Error ? e.message : 'noma’lum'}`);
    } finally { setBusy(false); }
  };

  const onFile = (f: File | undefined | null) => {
    if (!f) return;
    if (f.size > 12 * 1024 * 1024) { setErr('Fayl hajmi 12 MB dan oshmasligi kerak.'); return; }
    const fd = new FormData(); fd.append('file', f); fd.append('lang', 'uz');
    void run(fd);
  };

  const apply = () => {
    if (!res) return;
    const g = (k: OcrField['key']) => (picked[k] ? res.fields.find((f) => f.key === k)?.value ?? null : null);
    const amount = g('amount'); const vat = g('vat');
    onApply({
      stir: g('stir'), invoiceNo: g('invoiceNo'), contractNo: g('contractNo'),
      date: g('date'), dueDate: g('dueDate'),
      amount: amount ? Number(amount) : null, vat: vat ? Number(vat) : null, party: g('party'),
    });
  };

  const found = res?.fields.filter((f) => f.value) || [];
  const missing = res?.fields.filter((f) => !f.value) || [];

  return (
    <div className="rounded-xl border border-line bg-surface-2 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-t1"><ScanText className="h-3.5 w-3.5 text-accent" />Hujjatdan ma’lumot ajratish</p>
        {status && (
          <Badge tone={status.imageExtraction ? 'pos' : 'neutral'}>
            {status.imageExtraction ? `OCR: ${status.provider}` : 'Rasm OCR ulanmagan · matn rejimi ishlaydi'}
          </Badge>
        )}
      </div>

      <div className="mb-2 flex gap-1">
        {(['file', 'text'] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)}
            className={cx('rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition', mode === m ? 'bg-accent text-white' : 'bg-surface-solid text-t2 hover:text-t1')}>
            {m === 'file' ? 'Fayl (PDF/rasm)' : 'Matn'}
          </button>
        ))}
      </div>

      {mode === 'file' ? (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line py-4 text-center transition hover:border-accent/50">
          <Upload className="h-5 w-5 text-t3" />
          <span className="text-[12px] text-t2">Fayl tanlang yoki bu yerga tashlang</span>
          <span className="text-[10.5px] text-t3">PDF, JPG, PNG · 12 MB gacha{status && !status.imageExtraction ? ' (rasm OCR uchun provayder kerak)' : ''}</span>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      ) : (
        <div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Hujjat matnini shu yerga qo‘ying (PDF dan nusxa, e-pochta matni yoki qo‘lda yozilgan ma’lumot)…"
            className="w-full resize-y rounded-lg border border-line bg-surface-solid p-2 text-[12px] text-t1 outline-none placeholder:text-t3 focus:border-accent" />
          <Button size="xs" className="mt-1.5" variant="secondary" disabled={!text.trim() || busy} onClick={() => void run({ text })}>Matndan ajratish</Button>
        </div>
      )}

      {busy && <p className="mt-2 flex items-center gap-1.5 text-[12px] text-t3"><Loader2 className="h-3.5 w-3.5 animate-spin" />Hujjat o‘qilmoqda…</p>}
      {err && <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-warn/10 px-2 py-1.5 text-[11.5px] text-t2"><Info className="mt-px h-3.5 w-3.5 shrink-0 text-warn" />{err}</p>}

      {res && found.length > 0 && (
        <div className="mt-2">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-t3">Topilgan maydonlar — belgilanganlar formaga qo‘llanadi</p>
          <div className="space-y-1">
            {found.map((f) => (
              <label key={f.key} className="flex cursor-pointer items-start gap-2 rounded-lg bg-surface-solid px-2 py-1.5">
                <input type="checkbox" checked={!!picked[f.key]} onChange={(e) => setPicked({ ...picked, [f.key]: e.target.checked })} className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)]" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-1.5">
                    <span className="text-[11.5px] text-t3">{f.label}:</span>
                    <span className="text-[12.5px] font-medium text-t1">{f.value}</span>
                    <span className={cx('rounded px-1 text-[9.5px] font-bold', f.confidence >= 0.85 ? 'bg-pos/15 text-pos' : 'bg-warn/15 text-warn')}>{Math.round(f.confidence * 100)}%</span>
                  </span>
                  {f.evidence && <span className="mt-0.5 block truncate font-mono text-[10px] text-t3" title={f.evidence}>“{f.evidence}”</span>}
                </span>
              </label>
            ))}
          </div>
          {missing.length > 0 && (
            <details className="mt-1.5">
              <summary className="cursor-pointer text-[11px] text-t3"><ChevronDown className="mr-1 inline h-3 w-3" />Topilmagan {missing.length} maydon — qo‘lda to‘ldiriladi</summary>
              <p className="mt-1 text-[11px] text-t3">{missing.map((f) => f.label).join(', ')}</p>
            </details>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Button size="xs" variant="primary" icon={<Check className="h-3 w-3" />} disabled={!Object.values(picked).some(Boolean)} onClick={apply}>Formaga qo‘llash</Button>
            {res.rawText && (
              <Button size="xs" variant="ghost" icon={<Copy className="h-3 w-3" />} onClick={() => void navigator.clipboard?.writeText(res.rawText || '')}>Matnni nusxalash</Button>
            )}
            {onTitle && found.length > 0 && (
              <Button size="xs" variant="ghost" onClick={() => {
                const p = res.fields.find((f) => f.key === 'party')?.value;
                const n = res.fields.find((f) => f.key === 'invoiceNo')?.value || res.fields.find((f) => f.key === 'contractNo')?.value;
                onTitle([p, n].filter(Boolean).join(' · ') || 'Hujjat', res.kind);
              }}>Nomini to‘ldirish</Button>
            )}
          </div>
        </div>
      )}

      {res && found.length === 0 && !busy && (
        <p className="mt-2 flex items-start gap-1.5 text-[11.5px] text-t3"><AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-warn" />Matnda aniq maydon topilmadi. Qiymatlarni qo‘lda kiriting — tizim taxmin qilmaydi.</p>
      )}
    </div>
  );
}
