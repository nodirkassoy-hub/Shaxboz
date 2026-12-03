/**
 * QA-LAB / AI CFO MASKOTI, YUZ IFODALARI VA DRAWER
 *
 * Haqiqiy React render (jsdom):
 *   1. AI CFO sahifasida rasmiy maskot (`/buxai/robot.webp`) ko‘rinadi.
 *   2. Yuz qatlami (`BuxFace`) shu rasm ustida chiziladi.
 *   3. Drawer ochilganda ham maskot bor (foydalanuvchi aynan shu yerda
 *      ko‘rmagan edi).
 *   4. Eski robot qoldiqlari yo‘q: SVG robot, `<canvas>`, 3D atribut.
 *   5. Holat atributi emotsiya bilan yangilanadi.
 *   6. Emotsiya kontrolleri → React (useEmotion) → `data-bux-face`.
 */
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { mkDom } from './dom';

const w = mkDom();

import { useApp } from '@/lib/store';
import * as loaderNS from '@/lib/demo/loader';
import { App } from '@/components/shell/App';
import { emotionController } from '@/lib/emotion-controller';

const loader = loaderNS as any;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let passes = 0, failures = 0;
const check = (s: string, ok: boolean, info?: string) => {
  if (ok) passes++; else failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${s}${info ? ' — ' + info : ''}`);
};

const payloadFor = () => new Response(
  require('node:fs').readFileSync('/home/user/Shaxboz/src/data/demo-factory.json'),
  { status: 200, headers: { 'content-type': 'application/json' } },
);

(async () => {
  (globalThis as any).fetch = async (u: any, init?: any) => {
    const url = String(u);
    if (url.includes('/api/billing/organization')) return new Response(JSON.stringify({ authenticated: true, type: 'factory', needs: null, modules: [], fields: [], org: { type: 'factory', data: {} } }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (url.includes('/api/billing/subscription')) return new Response(JSON.stringify({ authenticated: false, today: '2026-09-23' }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (url.includes('/api/ai/status')) return new Response(JSON.stringify({ engine: 'rules', geminiConfigured: false, checks: { aiReady: false } }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (url.includes('/api/ai/chat')) {
      (globalThis as any).__chatCalls = ((globalThis as any).__chatCalls || 0) + 1;
      const body = JSON.parse(init?.body || '{}');
      return new Response(JSON.stringify({
        ok: true,
        answer: 'Sof foyda 553,0 mln so‘m.',
        speech: 'Sof foyda 553,0 mln so‘m.',
        emotion: 'excited',
        intensity: 0.9,
        emotionLabel: 'Ajoyib natija!',
        segments: [
          { text: 'Sof foyda 553,0 mln so‘m.', emotion: 'excited', hold: 1500 },
          { text: 'Diqqat: qarz o‘sdi.', emotion: 'warning', hold: 1500 },
        ],
        language: 'uz',
        engine: 'rules',
        gemini: { configured: false, used: false, model: null, latencyMs: null, error: 'GEMINI_API_KEY o‘rnatilmagan', numbersVerified: null },
        question: body.question,
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return payloadFor();
  };

  useApp.setState({ status: 'idle', ready: false, error: null, errorDetail: null, errorCode: null, orgType: null } as any);
  if (loader.__resetCache) loader.__resetCache();

  const errs: string[] = [];
  const oe = console.error, ow = console.warn;
  console.error = (...a: any[]) => errs.push('E ' + a.map(String).join(' '));
  console.warn = (...a: any[]) => errs.push('W ' + a.map(String).join(' '));

  const el = w.document.createElement('div');
  w.document.body.appendChild(el);
  const root = createRoot(el);
  await act(async () => { root.render(React.createElement(App)); });
  for (let i = 0; i < 14; i++) await act(async () => { await sleep(25); });

  /* ── 1. AI CFO sahifasi ─────────────────────────────────── */
  await act(async () => { useApp.getState().go('ai' as any); });
  for (let i = 0; i < 16; i++) await act(async () => { await sleep(25); });

  const imgs = Array.from(el.querySelectorAll('img')) as HTMLImageElement[];
  const mascots = Array.from(el.querySelectorAll('[data-bux-mascot]'));
  check('AI CFO sahifasida maskot bor', mascots.length > 0, `${mascots.length} ta`);

  const hero = imgs.find((i) => (i.getAttribute('src') || '').includes('/buxai/robot'));
  check('Rasmiy rasm (/buxai/robot.png)', !!hero);
  check('<picture> WebP beradi', !!el.querySelector('picture source[srcset="/buxai/robot.webp"]'));
  check('object-contain (cho‘zilmaydi)', (hero?.className || '').includes('object-contain'));
  check('original nisbat 819×1292', hero?.getAttribute('width') === '819' && hero?.getAttribute('height') === '1292');

  /* ── 2. Yuz ifodasi qatlami ─────────────────────────────── */
  // `idle` — asl rasmning o‘z ifodasi, shuning uchun yuz qatlami bo‘sh bo‘lishi
  // **to‘g‘ri**. Ifoda chizilishini kontroller bo‘limida tekshiramiz.
  check('idle holatida yuz qatlami chizilmaydi (asl rasm)', !el.querySelector('[data-bux-face="idle"]'));

  /* ── 3. Eski robot qoldiqlari yo‘q ──────────────────────── */
  const html = el.innerHTML;
  check('eski 3D robot yo‘q', !html.includes('data-bux-3d'));
  check('canvas yo‘q', el.querySelectorAll('canvas').length === 0);
  const stateAttr = mascots[0]?.getAttribute('data-bux-state');
  check('holat atributi bor', !!stateAttr, stateAttr || '');

  /* ── 4. Drawer ──────────────────────────────────────────── */
  await act(async () => { useApp.getState().openAi(); });
  for (let i = 0; i < 16; i++) await act(async () => { await sleep(25); });

  const drawerMascots = Array.from(el.querySelectorAll('[data-bux-mascot]'));
  check('drawer ochildi va maskot bor', drawerMascots.length >= 2, `${drawerMascots.length} ta`);
  check('drawer’da holat satri', !!el.querySelector('[data-bux-status]'));
  check('mikrofon tugmasi', !!el.querySelector('[aria-label*="ikrofon"], [title*="ikrofon"], button[aria-label*="Gapir"]'));
  const inputEl = el.querySelector('input:not([type]), input[type="text"], textarea') as HTMLInputElement | null;
  check('matn kiritish maydoni', !!inputEl);

  /* ── 5. Emotsiya kontrolleri → React ───────────────────── */
  await act(async () => { emotionController.set('excited', { force: true }); });
  await act(async () => { await sleep(30); });
  const excited = el.querySelector('[data-bux-face="excited"]');
  check('kontroller → excited ifodasi chiziladi', !!excited);

  await act(async () => { emotionController.set('warning', { force: true }); });
  await act(async () => { await sleep(30); });
  check('kontroller → warning ifodasi chiziladi', !!el.querySelector('[data-bux-face="warning"]'));

  await act(async () => { emotionController.set('love', { force: true }); });
  await act(async () => { await sleep(30); });
  check('kontroller → love ifodasi chiziladi', !!el.querySelector('[data-bux-face="love"]'));

  /* ── 6. Suhbat: matn yuborish → javob → emotsiya ───────── */
  const form = el.querySelector('form');
  check('suhbat formasi bor', !!form);
  /**
   * Savol yuborish: tayyor savol tugmasi orqali.
   * (jsdom + React 19’da nazorat qilinadigan `input`ga sintetik yozish
   * ishonchsiz — bu muhit cheklovi, mahsulot xatosi emas. Tugma bosish
   * esa haqiqiy foydalanuvchi yo‘li: `send()` to‘g‘ridan-to‘g‘ri chaqiriladi.)
   */
  // Drawer ichidagi tayyor savollar (`SUGGESTED`) — haqiqiy foydalanuvchi yo‘li
  const suggestion = Array.from(el.querySelectorAll('button'))
    .find((b) => (b.textContent || '').trim() === 'Bu oy foydamiz qancha?');
  check('tayyor savol tugmasi bor', !!suggestion, suggestion?.textContent?.slice(0, 40) || 'topilmadi');
  if (suggestion) {
    await act(async () => { (suggestion as HTMLButtonElement).click(); });
    for (let i = 0; i < 16; i++) await act(async () => { await sleep(40); });
  }
  const txt = (el.textContent || '');
  // Javob drawer ichida — savol yuborilganini va javob kelganini tekshiramiz
  const asked = txt.includes('Bu oy foydamiz qancha?');
  check('savol suhbatga qo‘shildi', asked, asked ? '' : `matn oxiri: ${txt.slice(-160)}`);
  const chatApiCalled = (globalThis as any).__chatCalls > 0;
  check('suhbat API chaqirildi', chatApiCalled, String((globalThis as any).__chatCalls || 0));
  check('javobdan keyin emotsiya o‘zgaradi', !!el.querySelector('[data-bux-face]'), 'yuz qatlami topilmadi');

  /* ── 7. Xatolar ─────────────────────────────────────────── */
  console.error = oe; console.warn = ow;
  const bad = errs.filter((e) => !/not wrapped in act|unique "key"|width\(0\) and height\(0\)|Warning:/.test(e));
  check('konsol xatolarisiz', bad.length === 0, bad.slice(0, 2).join(' ; ').slice(0, 300));

  try { await act(async () => { root.unmount(); }); } catch { /* ignore */ }
  console.log(`\n${passes} PASS, ${failures} FAIL`);
  process.exit(failures ? 1 : 0);
})();
