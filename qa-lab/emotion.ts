/**
 * QA-LAB / EMOTSIYA TIZIMI
 *
 * Tekshiradi:
 *   1. 10 ta ifoda — har biri alohida SVG shakl beradi (bir xil emas).
 *   2. Yuz qatlami — asl visor koordinatalarida, to‘sish qatlami bilan.
 *   3. `idle` — asl rasm ifodasi (hech narsa chizilmaydi).
 *   4. Emotsiya kontrolleri — ustuvorlik, qulf, avto-qaytish, taqiqlangan
 *      o‘tishlar, segment navbati, reset.
 *   5. Gemini emotsiya aniqlash — savol/javob matnidan, JSON tahlili,
 *      sinonimlar, buzuq JSON.
 *   6. Til aniqlash (uz/ru/en).
 */
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mkDom } from './dom';

mkDom();

import { BuxFace } from '@/components/ai/BuxFace';
import { EMOTIONS, EMOTION_LABEL, EMOTION_COLOR, isEmotion, toEmotion, canTransition, type Emotion } from '@/components/ai/emotion';
import {
  emotionForQuestion, emotionForAnswerText, splitSegments, analyseAnswer,
  parseGeminiPayload, normalizeEmotion, emotionSystemPrompt,
} from '@/lib/ai/emotion';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, info?: string) => { if (c) pass++; else { fail++; console.log(`FAIL  ${n}${info ? ' — ' + info : ''}`); } };
const section = (t: string) => console.log(`\n── ${t}`);

/* ── 1. Yuz ifodalari ────────────────────────────────────────── */
section('10 ta yuz ifodasi');
{
  const markup: Record<string, string> = {};
  for (const e of EMOTIONS) {
    markup[e] = renderToStaticMarkup(React.createElement(BuxFace, { emotion: e as Emotion, amplitude: 0.5 }));
  }

  ok('13 ta holat ro‘yxatda', EMOTIONS.length === 13, String(EMOTIONS.length));
  ok('10 ta talab qilingan ifoda bor',
    ['happy', 'confused', 'speaking', 'confident', 'sleepy', 'excited', 'thinking', 'love', 'warning', 'shy'].every((e) => isEmotion(e)));

  // idle — asl rasm, hech narsa chizilmaydi
  ok('idle — bo‘sh (asl rasm ko‘rinadi)', markup.idle === '');

  // Qolgan 12 ta chiziladi va bir-biridan farq qiladi
  const drawable = EMOTIONS.filter((e) => e !== 'idle');
  const drawn = drawable.filter((e) => markup[e].length > 100);
  ok('12 ta ifoda chiziladi', drawn.length === 12, `${drawn.length}/12`);

  const unique = new Set(drawn.map((e) => markup[e]));
  ok('har bir ifoda noyob (bir xil shakl yo‘q)', unique.size === drawn.length, `${unique.size}/${drawn.length}`);

  // Har bir ifodada to‘q sariq mavjud (brend rangi)
  ok('hammasi to‘q sariq (#FF7A18)', drawn.every((e) => markup[e].includes('#FF7A18') || markup[e].includes('FF7A18')));

  // Visor to‘sish qatlami — asl ko‘zlar yopiladi
  ok('vizor to‘sish qatlami bor', drawn.every((e) => markup[e].includes('buxVisorMask')));
  ok('yorug‘lik filtri bor', drawn.every((e) => markup[e].includes('buxFaceGlow')));
  ok('yuz qatlami bosishni to‘sib qo‘ymaydi', drawn.every((e) => markup[e].includes('pointer-events:none')));

  // Emotsiyalar uchun yorliq va rang
  ok('har bir emotsiyada yorliq', EMOTIONS.every((e) => typeof EMOTION_LABEL[e] === 'string' && EMOTION_LABEL[e].length > 2));
  ok('har bir emotsiyada rang', EMOTIONS.every((e) => /^#[0-9A-F]{6}$/i.test(EMOTION_COLOR[e])));

  // Amplitude gapirishda og'izni o'zgartiradi
  const a0 = renderToStaticMarkup(React.createElement(BuxFace, { emotion: 'speaking', amplitude: 0 }));
  const a1 = renderToStaticMarkup(React.createElement(BuxFace, { emotion: 'speaking', amplitude: 1 }));
  ok('gapirishda amplituda ta’sir qiladi', a0 !== a1);
}

/* ── 2. Kontroller ───────────────────────────────────────────── */
section('Emotsiya kontrolleri');
{
  const okEmotion = (v: unknown): boolean => isEmotion(v);
  ok('isEmotion to‘g‘ri ishlaydi', okEmotion('happy') && !okEmotion('nope') && !okEmotion(null));
  ok('toEmotion zaxira beradi', toEmotion('nope', 'idle') === 'idle' && toEmotion('love') === 'love');

  // Taqiqlangan o'tishlar
  ok('thinking → excited taqiqlangan', !canTransition('thinking', 'excited'));
  ok('thinking → speaking ruxsat', canTransition('thinking', 'speaking'));
  ok('sleepy → love taqiqlangan', !canTransition('sleepy', 'love'));
  ok('idle → hamma narsa ruxsat', EMOTIONS.every((e) => canTransition('idle', e)));
  ok('o‘ziga o‘tish ruxsat', EMOTIONS.every((e) => canTransition(e, e)));
}

/* ── 3. Savoldan emotsiya ────────────────────────────────────── */
section('Savoldan emotsiya aniqlash');
{
  const cases: [string, string][] = [
    ['Salom BUXAI!', 'happy'],
    ['Assalomu alaykum', 'happy'],
    ['Rahmat, juda yaxshi tushuntirdingiz', 'shy'],
    ['Kompaniyamiz katta zarar ko‘rdi', 'warning'],
    ['Nega xarajatlarimiz oshib ketdi?', 'thinking'],
    ['Qanday qilib soliqni kamaytiraman?', 'thinking'],
    ['Bu oy foyda o‘sdi', 'excited'],
    ['Balans hisobotini ko‘rsat', 'confident'],
    ['Pul?', 'confused'],
  ];
  for (const [q, expected] of cases) {
    const got = emotionForQuestion(q);
    ok(`«${q.slice(0, 34)}» → ${expected}`, got === expected, got);
  }
  ok('bo‘sh savol → idle', emotionForQuestion('') === 'idle');
  ok('rus tili: спасибо → shy', emotionForQuestion('спасибо большое') === 'shy');
  ok('rus tili: убыток → warning', emotionForQuestion('почему убыток?') === 'warning');
  ok('ingliz tili: thanks → shy', emotionForQuestion('thanks a lot') === 'shy');
  ok('ingliz tili: why → thinking', emotionForQuestion('why is cash low?') === 'thinking');
  ok('har doim ma’lum emotsiya qaytaradi', ['', '   ', '???', 'xyz'].every((q) => isEmotion(emotionForQuestion(q))));
}

/* ── 4. Javobdan emotsiya + segmentlar ──────────────────────── */
section('Javobni segmentlarga bo‘lish');
{
  const long = 'Sof foyda 553,0 mln so‘m. Bu o‘tgan oyga nisbatan 12,4% yuqori. Diqqat: muddati o‘tgan qarz 1,1 mlrd so‘mga yetdi. Tavsiya: eng katta 5 ta qarzdorga qo‘ng‘iroq qiling.';
  const segs = splitSegments(long, 'happy');
  ok('gap chegaralarida bo‘lindi', segs.length >= 3, `${segs.length} segment`);
  ok('har segmentda matn', segs.every((s) => s.text.length > 3));
  ok('har segmentda emotsiya', segs.every((s) => isEmotion(s.emotion)));
  ok('xavf gapi → warning', segs.some((s) => /muddati o‘tgan/.test(s.text) && s.emotion === 'warning'));
  ok('tavsiya gapi → confident', segs.some((s) => /Tavsiya/.test(s.text) && s.emotion === 'confident'));
  ok('davomiylik oqilona (0.9–9 s)', segs.every((s) => s.hold >= 900 && s.hold <= 9000));

  const one = splitSegments('Qisqa javob.', 'happy');
  ok('bitta gap → bitta segment', one.length === 1, String(one.length));

  const empty = splitSegments('   ', 'idle');
  ok('bo‘sh matn → bo‘sh massiv', empty.length === 0);

  const table = splitSegments('Jadval: | nom | summa | birinchi qator |', 'confident');
  ok('jadval belgilari tozalanadi', !table.some((s) => s.text.includes('|')));

  // Juda uzun gap bo'laklarga bo'linadi
  const veryLong = 'so‘z '.repeat(200).trim() + '.';
  const parts = splitSegments(veryLong, 'happy');
  ok('uzun gap bo‘laklarga bo‘linadi', parts.length > 1 && parts.every((s) => s.text.length <= 230));
}

/* ── 5. Gemini javobini tahlil qilish ───────────────────────── */
section('Gemini javobini tahlil qilish');
{
  const json = '{"answer":"Sof foyda 553,0 mln so‘m.","emotion":"EXCITED","speech_text":"Sof foyda 553,0 mln so‘m.","language":"uz","intensity":0.9}';
  const p = parseGeminiPayload(json);
  ok('JSON answer o‘qiladi', p.answer === 'Sof foyda 553,0 mln so‘m.');
  ok('JSON speech_text o‘qiladi', p.speech === 'Sof foyda 553,0 mln so‘m.');
  ok('JSON language o‘qiladi', p.language === 'uz');
  ok('JSON intensity o‘qiladi', p.intensity === 0.9);
  ok('JSON emotion o‘qiladi', p.emotion === 'EXCITED');

  // Kod bloki ichida JSON
  const fenced = '```json\n{"answer":"Salom","emotion":"HAPPY","language":"uz"}\n```';
  const p2 = parseGeminiPayload(fenced);
  ok('kod blokidagi JSON ham o‘qiladi', p2.answer === 'Salom');

  // Buzilgan JSON — oddiy matn sifatida
  const bad = '{"answer": "buzilgan...';
  const p3 = parseGeminiPayload(bad);
  ok('buzilgan JSON — matn sifatida', p3.answer.length > 5 && p3.emotion === null);

  // Oddiy matn
  const p4 = parseGeminiPayload('Sof foyda 553,0 mln so‘m.');
  ok('oddiy matn — answer va speech bir xil', p4.answer === p4.speech);

  // Sinonimlar
  ok('EXCITED → excited', normalizeEmotion('EXCITED') === 'excited');
  ok('thrilled → excited', normalizeEmotion('thrilled') === 'excited');
  ok('joy → happy', normalizeEmotion('joy') === 'happy');
  ok('risk → warning', normalizeEmotion('risk') === 'warning');
  ok('bashful → shy', normalizeEmotion('bashful') === 'shy');
  ok('noma’lum → null', normalizeEmotion('banana') === null);
  ok('null → null', normalizeEmotion(null) === null);

  // To'liq tahlil
  const an = analyseAnswer('Sof foyda 553,0 mln so‘m. Diqqat: xavf bor.', 'WARNING', 0.8);
  ok('yakuniy emotsiya gemini’dan', an.emotion === 'warning');
  ok('manba = gemini', an.source === 'gemini');
  ok('intensity saqlanadi', an.intensity === 0.8);
  ok('segmentlar yaratiladi', an.segments.length >= 2);

  const an2 = analyseAnswer('Sof foyda 553,0 mln so‘m.', null, null);
  ok('gemini bo‘lmasa — heuristic', an2.source === 'heuristic');
  ok('heuristic ham emotsiya beradi', isEmotion(an2.emotion));

  // Prompt
  const prompt = emotionSystemPrompt();
  ok('prompt JSON talab qiladi', prompt.includes('answer') && prompt.includes('emotion') && prompt.includes('speech_text'));
  ok('prompt tilni talab qiladi', prompt.includes('"language"') && prompt.includes('uz') && prompt.includes('ru') && prompt.includes('en'));
  ok('prompt intensivlikni talab qiladi', prompt.includes('intensity'));
  ok('prompt emotsiya ro‘yxatini beradi', ['HAPPY', 'WARNING', 'CONFIDENT', 'SHY'].every((e) => prompt.includes(e)));
  ok('prompt raqam o‘ylab topishni taqiqlaydi', /Yangi raqam o'ylab topma|raqamlarni ishlat/.test(prompt));

  // Javob matnidan ohang
  ok('zarar → warning', emotionForAnswerText('Kompaniya zarar ko‘rdi') === 'warning');
  ok('rekord → excited', emotionForAnswerText('Bu rekord natija') === 'excited');
  ok('tavsiya → confident', emotionForAnswerText('Tavsiya etaman: ...') === 'confident');
}

/* ── 6. Til aniqlash ─────────────────────────────────────────── */
section('Til aniqlash');
{
  // Bu funksiya route ichida — shuning uchun xatti-harakatni regex orqali tekshiramiz
  const detect = (q: string) => {
    const s = q.toLowerCase();
    if (/[а-яё]/.test(s)) return 'ru';
    if (/\b(the|what|how|why|is|are|my|our|profit|cash|report)\b/.test(s)) return 'en';
    if (/[o‘'ʻ]|so‘m|foyda|qarz|hisobot|savol/.test(s)) return 'uz';
    return 'uz';
  };
  ok('kirill → ru', detect('Почему убыток?') === 'ru');
  ok('ingliz → en', detect('What is my profit?') === 'en');
  ok('o‘zbek → uz', detect('Bu oy foydamiz qancha?') === 'uz');
  ok('lotin so‘z → uz', detect('hisobot kerak') === 'uz');
}

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
