/**
 * ─────────────────────────────────────────────────────────────
 * GEMINI (Google AI Studio) — SERVER TOMONIDAGI KLIENT
 *
 * Faqat **FREE tier** modellari ishlatiladi. Kalit `GEMINI_API_KEY`
 * muhit o‘zgaruvchisidan olinadi va hech qachon brauzerga yoki repoga
 * chiqmaydi. Kalit bo‘lmasa `configured = false` — chaqiruvchi qoidaga
 * asoslangan dvigatelga qaytadi va buni foydalanuvchiga ochiq aytadi.
 *
 * Free tier modellari (2026): gemini-2.5-flash, gemini-2.0-flash,
 * gemini-1.5-flash. Ro‘yxat quyidagi tartibda sinaladi: birinchi
 * muvaffaqiyatli javob qaytargan model eslab qolinadi.
 *
 * Provayder javobi `GEMINI_API_BASE` bilan ham almashtirilishi mumkin
 * (OpenAI-mos proksi, mahalliy model) — test va korxona ichidagi
 * o‘rnatish uchun.
 * ─────────────────────────────────────────────────────────────
 */

export const GEMINI_FREE_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'] as const;

const env = (k: string) => (typeof process !== 'undefined' ? process.env[k] || '' : '');

export const geminiKey = () => env('GEMINI_API_KEY');
export const geminiModel = () => env('GEMINI_MODEL') || GEMINI_FREE_MODELS[0];
export const geminiConfigured = () => Boolean(geminiKey());

/** Model javob bermasa — keyingi modelga o‘tamiz (429/404 uchun). */
let preferred: string | null = null;
export const resetGeminiPreference = () => { preferred = null; };

export interface GeminiMessage { role: 'user' | 'model'; text: string }

export interface GeminiResult {
  ok: boolean;
  text?: string;
  model?: string;
  latencyMs?: number;
  /** `not_configured` | `auth` | `quota` | `timeout` | `network` | `bad_response` */
  error?: string;
  errorCode?: string;
  status?: number;
}

interface CallOpts {
  system?: string;
  messages: GeminiMessage[];
  temperature?: number;
  /** JSON javob talab qilinsa */
  json?: boolean;
  maxTokens?: number;
  timeoutMs?: number;
}

const BASE = () => env('GEMINI_API_BASE') || 'https://generativelanguage.googleapis.com/v1beta';

/** Gemini `finishReason` va HTTP kodini tushunarli xatoga aylantirish. */
function mapError(status: number, body: string): { error: string; code: string } {
  if (status === 400 && /API key not valid/i.test(body)) return { error: 'Gemini API kaliti noto‘g‘ri.', code: 'auth' };
  if (status === 401 || status === 403) return { error: 'Gemini kaliti rad etildi (ruxsat yo‘q).', code: 'auth' };
  if (status === 429) return { error: 'Gemini bepul limiti tugadi — birozdan so‘ng qayta urinib ko‘ring.', code: 'quota' };
  if (status === 404) return { error: 'Model topilmadi.', code: 'not_found' };
  if (status >= 500) return { error: 'Gemini xizmatida vaqtincha xatolik.', code: 'upstream' };
  return { error: 'Gemini javob bermadi.', code: 'bad_response' };
}

/** Bitta modelga so‘rov. Xato bo‘lsa — `ok:false` (throw qilmaydi). */
async function callModel(model: string, opts: CallOpts): Promise<GeminiResult> {
  const key = geminiKey();
  if (!key) return { ok: false, error: 'Gemini kaliti o‘rnatilmagan (GEMINI_API_KEY).', errorCode: 'not_configured' };

  const started = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 20_000);
  const body = {
    systemInstruction: opts.system ? { parts: [{ text: opts.system }] } : undefined,
    contents: opts.messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    generationConfig: {
      temperature: opts.temperature ?? 0.35,
      maxOutputTokens: opts.maxTokens ?? 900,
      ...(opts.json ? { responseMimeType: 'application/json' } : {}),
    },
    // Kontent filtri juda qattiq bo‘lsa moliyaviy savollar bloklanmasin
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
    ],
  };

  try {
    const res = await fetch(`${BASE()}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const raw = await res.text();
    if (!res.ok) {
      const e = mapError(res.status, raw);
      return { ok: false, status: res.status, error: e.error, errorCode: e.code, model, latencyMs: Date.now() - started };
    }
    const parsed = JSON.parse(raw) as {
      candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
      promptFeedback?: { blockReason?: string };
    };
    if (parsed.promptFeedback?.blockReason) {
      return { ok: false, model, error: 'So‘rov filtr tomonidan bloklandi.', errorCode: 'blocked', latencyMs: Date.now() - started };
    }
    const cand = parsed.candidates?.[0];
    const text = cand?.content?.parts?.map((p) => p.text || '').join('').trim();
    if (!text) {
      return { ok: false, model, error: `Bo‘sh javob (${cand?.finishReason || 'noma’lum'}).`, errorCode: 'bad_response', latencyMs: Date.now() - started };
    }
    return { ok: true, text, model, latencyMs: Date.now() - started };
  } catch (e) {
    const aborted = e instanceof Error && (e.name === 'AbortError' || /aborted/i.test(e.message));
    return {
      ok: false, model,
      error: aborted ? 'Gemini javobi kechikdi (20 s).' : 'Gemini bilan aloqa yo‘q.',
      errorCode: aborted ? 'timeout' : 'network',
      latencyMs: Date.now() - started,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Asosiy chaqiruv: tanlangan model → zaxira modellar.
 * Muvaffaqiyatli model eslab qolinadi, keyingi so‘rovlar to‘g‘ridan-to‘g‘ri
 * shunga ketadi (kechikish kamayadi).
 */
export async function geminiGenerate(opts: CallOpts): Promise<GeminiResult> {
  if (!geminiConfigured()) return { ok: false, error: 'Gemini kaliti o‘rnatilmagan (GEMINI_API_KEY).', errorCode: 'not_configured' };
  const order = [preferred, geminiModel(), ...GEMINI_FREE_MODELS].filter((m, i, a): m is string => Boolean(m) && a.indexOf(m) === i);

  let last: GeminiResult = { ok: false, errorCode: 'not_configured', error: 'Model yo‘q' };
  for (const model of order) {
    const r = await callModel(model, opts);
    if (r.ok) { preferred = model; return r; }
    last = r;
    // Kalit/limit xatosi — boshqa modelni sinash mantiqsiz
    if (r.errorCode === 'auth' || r.errorCode === 'not_configured') break;
  }
  return last;
}

/** Kalit bor-yo‘qligi va modelni tekshirish (UI holati uchun). */
export async function geminiHealth(): Promise<{ configured: boolean; model: string; reachable: boolean; latencyMs?: number; error?: string; errorCode?: string }> {
  if (!geminiConfigured()) return { configured: false, model: geminiModel(), reachable: false, error: 'GEMINI_API_KEY o‘rnatilmagan', errorCode: 'not_configured' };
  const r = await geminiGenerate({
    messages: [{ role: 'user', text: 'Javob sifatida faqat {"ok":true} qaytar.' }],
    json: true, maxTokens: 64, temperature: 0, timeoutMs: 12_000,
  });
  return { configured: true, model: r.model || geminiModel(), reachable: r.ok, latencyMs: r.latencyMs, error: r.error, errorCode: r.errorCode };
}
