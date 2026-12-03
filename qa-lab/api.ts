/**
 * QA-LAB / GEMINI API VA SUHBAT ENDPOINTI
 *
 * Bu test **haqiqiy Next.js route handler**ni chaqiradi (`POST /api/ai/chat`),
 * Gemini tarmog‘ini soxta server bilan almashtiradi va haqiqiy hisob yaratib,
 * haqiqiy sessiya cookie'si bilan avtorizatsiya qiladi.
 *
 * Tekshiriladi:
 *   1. Avtorizatsiyasiz so‘rov rad etiladi (401).
 *   2. Bo‘sh/buzuq so‘rov (422 / 400).
 *   3. Kalit bo‘lmasa — `engine: "rules"` (yashirilmaydi), javob baribir qaytadi.
 *   4. Kalit bo‘lsa — Gemini javobi (answer/speech/emotion/segments) qaytadi.
 *   5. Gemini o‘ylab topgan raqam rad etiladi (`verifyNumbers`).
 *   6. Buzilgan JSON — suhbat yiqilmaydi.
 *   7. Kalit rad etilsa — zaxira dvigatel, ochiq xabar.
 *   8. Til aniqlash (uz/ru/en).
 *   9. Kalit hech qachon javobda ko‘rinmaydi.
 */
import { mkDom } from './dom';

mkDom();

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, info?: string) => { if (c) pass++; else { fail++; console.log(`FAIL  ${n}${info ? ' — ' + info : ''}`); } };
const section = (t: string) => console.log(`\n── ${t}`);

/* ── Soxta Gemini serveri ────────────────────────────────────── */
let geminiReply = '';
let geminiStatus = 200;
let geminiCalls = 0;
let lastGeminiBody = '';
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input);
  if (url.includes('generativelanguage.googleapis.com')) {
    geminiCalls++;
    lastGeminiBody = String(init?.body || '');
    if (geminiStatus !== 200) {
      return new Response(JSON.stringify({ error: { message: 'fake error' } }), { status: geminiStatus });
    }
    return new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: geminiReply }] }, finishReason: 'STOP' }],
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  return realFetch(input, init);
}) as typeof fetch;

const setKey = (v?: string) => { if (v === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = v; };

(async () => {
  const route = await import('@/app/api/ai/chat/route');
  const { createAccount } = await import('@/lib/billing');
  const { store } = await import('@/lib/billing/persist');
  const { encodeSession, SESSION_COOKIE } = await import('@/lib/billing/server');

  // Haqiqiy hisob + haqiqiy sessiya
  // Faol tarif: `today` (2026-09-23) davr ichida bo‘lishi shart, aks holda
  // hisob o‘qish rejimiga tushadi va endpoint 402 qaytaradi.
  const acc = createAccount({ company: 'Test MChJ', name: 'Test User', phone: '+998901234567', email: 'test@finexpert.uz', today: '2026-09-20' });
  acc.org = { type: 'factory', data: {} } as never;
  acc.subscription = {
    planId: 'biznes' as never, cycle: 'monthly' as never, status: 'active' as never,
    startedAt: '2026-09-01', periodEnd: '2027-12-31', extraUsers: 0,
  } as never;
  await store.put(acc);
  const token = encodeSession(acc.id);
  const cookie = `${SESSION_COOKIE}=${token}`;

  const req = (body: unknown, withCookie = true) => new Request('https://app.test/api/ai/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(withCookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });

  /* ── 1. Avtorizatsiya ─────────────────────────────────────── */
  section('Xavfsizlik va validatsiya');
  {
    const r = await route.POST(req({ question: 'Salom' }, false));
    ok('cookie’siz → 401', r.status === 401, String(r.status));

    const rBad = await route.POST(req({ question: 'Salom' }, true));
    ok('haqiqiy sessiya bilan 200', rBad.status === 200, String(rBad.status));

    const r2 = await route.POST(req({ question: '' }));
    ok('bo‘sh savol → 422', r2.status === 422, String(r2.status));

    const r3 = await route.POST(new Request('https://app.test/x', { method: 'POST', headers: { cookie }, body: 'buzuq' }));
    ok('buzuq JSON → 400', r3.status === 400, String(r3.status));
  }

  /* ── 2. Kalitsiz rejim ────────────────────────────────────── */
  section('Gemini kaliti yo‘q — rules dvigateli');
  {
    setKey(undefined);
    const r = await route.POST(req({ question: 'Bu oy foydamiz qancha?' }));
    const j = await r.json();
    ok('javob 200', r.status === 200, String(r.status));
    ok('engine = rules (yashirilmagan)', j.engine === 'rules', j.engine);
    ok('gemini.configured = false', j.gemini.configured === false);
    ok('xato sababi ochiq', String(j.gemini.error).includes('GEMINI_API_KEY'));
    ok('javob matni bor', typeof j.speech === 'string' && j.speech.length > 10);
    ok('emotsiya beriladi', typeof j.emotion === 'string' && j.emotion.length > 2, j.emotion);
    ok('segmentlar bor', Array.isArray(j.segments) && j.segments.length > 0);
  }

  /* ── 3. Gemini bilan ─────────────────────────────────────── */
  section('Gemini bilan (soxta server)');
  {
    setKey('AIza-test-key-123');
    geminiReply = JSON.stringify({
      answer: 'Sof foyda 553,0 mln so‘m.',
      emotion: 'EXCITED',
      speech_text: 'Sof foyda 553,0 mln so‘m.',
      language: 'uz',
      intensity: 0.9,
    });
    geminiStatus = 200;
    geminiCalls = 0;

    const r = await route.POST(req({ question: 'Bu oy foydamiz qancha?', brand: 'factory' }));
    const j = await r.json();
    ok('Gemini chaqirildi', geminiCalls > 0, String(geminiCalls));
    ok('engine = gemini', j.engine === 'gemini', j.engine);
    ok('javob Gemini’dan', j.answer.includes('553,0'));
    ok('emotsiya EXCITED', j.emotion === 'excited', j.emotion);
    ok('emotsiya manbasi gemini', j.gemini.emotionSource === 'gemini', j.gemini.emotionSource);
    ok('intensity 0.9', j.intensity === 0.9, String(j.intensity));
    ok('segmentlar bor', j.segments.length >= 1);
    ok('raqamlar tekshirildi', j.gemini.numbersVerified === true);
    ok('kalit javobda KO‘RINMAYDI', !JSON.stringify(j).includes('AIza-test-key-123'));
    ok('JSON rejimi yoniq', lastGeminiBody.includes('application/json'));
    ok('emotsiya prompti yuborildi', lastGeminiBody.includes('speech_text') && lastGeminiBody.includes('intensity'));
    ok('moliyaviy kontekst yuborildi', lastGeminiBody.includes('KOMPANIYA'));
  }

  /* ── 4. O'ylab topilgan raqam ────────────────────────────── */
  section('Gemini o‘ylab topgan raqam — rad etiladi');
  {
    geminiReply = JSON.stringify({
      answer: 'Kompaniya foydasi 987654321 mln so‘m.',
      emotion: 'EXCITED', language: 'uz', intensity: 0.9,
    });
    const r = await route.POST(req({ question: 'Foyda qancha?', brand: 'factory' }));
    const j = await r.json();
    ok('to‘qima raqamli javob rad etiladi', j.engine === 'rules', j.engine);
    ok('rad etish sababi ko‘rsatilgan', String(j.gemini.error || '').includes('raqam'), j.gemini.error);
    ok('foydalanuvchi yolg‘on raqam ko‘rmaydi', !j.answer.includes('987654321'));
  }

  /* ── 5. Buzilgan JSON ───────────────────────────────────── */
  section('Buzilgan Gemini javobi');
  {
    geminiReply = 'Bu oddiy matn, JSON emas. Foyda 553,0 mln so‘m.';
    const r = await route.POST(req({ question: 'Foyda?', brand: 'factory' }));
    const j = await r.json();
    ok('buzilgan JSON — 200', r.status === 200);
    ok('suhbat yiqilmaydi', typeof j.answer === 'string' && j.answer.length > 5);
    ok('emotsiya baribir bor', typeof j.emotion === 'string');
  }

  /* ── 6. Kalit rad etildi ────────────────────────────────── */
  section('Gemini kaliti rad etildi (400)');
  {
    setKey('AIza-bad');
    geminiStatus = 400;
    geminiReply = '';
    const r = await route.POST(req({ question: 'Salom' }));
    const j = await r.json();
    ok('xatoda ham 200 (zaxira dvigatel)', r.status === 200);
    ok('engine = rules', j.engine === 'rules', j.engine);
    ok('xato foydalanuvchiga ko‘rsatiladi', typeof j.gemini.error === 'string' && j.gemini.error.length > 4, j.gemini.error);
    geminiStatus = 200;
  }

  /* ── 7. Til aniqlash ─────────────────────────────────────── */
  section('Til aniqlash');
  {
    setKey(undefined);
    const cases: [string, string][] = [
      ['Почему у нас убыток?', 'ru'],
      ['What is our profit this month?', 'en'],
      ['Bu oy foydamiz qancha?', 'uz'],
    ];
    for (const [q, expected] of cases) {
      const r = await route.POST(req({ question: q }));
      const j = await r.json();
      ok(`«${q.slice(0, 26)}» → ${expected}`, j.language === expected, j.language);
    }
  }

  /* ── 8. GET holat ───────────────────────────────────────── */
  section('GET /api/ai/chat');
  {
    const r = await route.GET(new Request('https://app.test/api/ai/chat', { headers: { cookie } }));
    const j = await r.json();
    ok('GET 200', r.status === 200);
    ok('emotsiyalar qo‘llanadi', j.emotions === true);
    ok('uch til qo‘llanadi', Array.isArray(j.languages) && j.languages.length === 3);

    const rNo = await route.GET(new Request('https://app.test/api/ai/chat'));
    ok('GET cookie’siz → 401', rNo.status === 401, String(rNo.status));
  }

  /* ── 9. Rate limit ──────────────────────────────────────── */
  section('So‘rov limiti');
  {
    setKey(undefined);
    let n = 0;
    let limited = 0;
    // 45 ta tez so‘rov — 40 dan keyin 429 bo'lishi kerak
    for (let i = 0; i < 45; i++) {
      const r = await route.POST(req({ question: 'test savol ' + i }));
      if (r.status === 200) n++;
      else if (r.status === 429) { limited++; break; }
    }
    ok('limit ishlaydi (429)', limited > 0, `429: ${limited}`);
  }

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})();
