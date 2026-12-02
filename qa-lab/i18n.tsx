/* Til almashtirish haqiqatan UI matnlarini o‘zgartiradimi? */
import { JSDOM } from 'jsdom';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { useApp } from '@/lib/store';
import { App } from '@/components/shell/App';
const fs = require('node:fs');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (s: string, ok: boolean, info = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${s}${info ? ' — ' + info : ''}`); };

function mkdom() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost:3000/app', pretendToBeVisual: true });
  const w = dom.window as any; const g = globalThis as any;
  g.window = w; g.document = w.document;
  try { Object.defineProperty(g, 'navigator', { value: w.navigator, configurable: true }); } catch {}
  for (const k of ['HTMLElement','Element','Node','Event','MouseEvent','KeyboardEvent','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','HTMLAnchorElement','SVGElement','DocumentFragment','getComputedStyle']) g[k] = w[k];
  g.requestAnimationFrame = (cb: any) => setTimeout(() => cb(0), 0);
  g.ResizeObserver = w.ResizeObserver = class { observe(){} unobserve(){} disconnect(){} };
  g.IntersectionObserver = w.IntersectionObserver = class { observe(){} unobserve(){} disconnect(){} };
  g.matchMedia = w.matchMedia = () => ({ matches: false, addEventListener(){}, removeEventListener(){} });
  w.Element.prototype.scrollIntoView = function(){};
  g.IS_REACT_ACT_ENVIRONMENT = true;
  const m = new Map<string, string>();
  const ls = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, String(v)), removeItem: (k: string) => m.delete(k), clear: () => m.clear() };
  Object.defineProperty(w, 'localStorage', { value: ls, configurable: true }); g.localStorage = ls;
  return w;
}

async function render(lang: string, module = 'accounting', tab?: string) {
  const w = mkdom();
  (globalThis as any).fetch = async (u: any) => {
    const url = String(u);
    if (url.includes('/api/billing/organization')) return new Response(JSON.stringify({ authenticated: true, type: 'factory', needs: null, modules: [], fields: [], org: { type: 'factory', data: {} } }), { status: 200 });
    if (url.includes('/api/billing/subscription')) return new Response(JSON.stringify({ authenticated: true, today: '2026-11-29' }), { status: 200 });
    if (url.includes('/api/db/state')) return new Response(JSON.stringify({ rev: 0, log: [] }), { status: 200 });
    return new Response(fs.readFileSync('/home/user/Shaxboz/src/data/demo-factory.json'), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  // Til saqlangan sozlamadan olinadi (init pref'ni o‘qiydi) — xuddi haqiqiy reload kabi
  (globalThis as any).localStorage.setItem('finexpert.pref.v5', JSON.stringify({ lang }));
  useApp.setState({ status: 'idle', ready: false, orgType: null, lang: 'uz' as never, nav: { module: module as never, tab, params: {} } } as any);
  const el = w.document.createElement('div'); w.document.body.appendChild(el);
  const errs: string[] = []; const oe = console.error; console.error = (...a: any[]) => errs.push(a.map(String).join(' '));
  await act(async () => { createRoot(el).render(React.createElement(App)); });
  for (let i = 0; i < 16; i++) await act(async () => { await sleep(30); });
  console.error = oe;
  const txt = (el.textContent || '').replace(/\s+/g, ' ');
  return { txt, errs, el, w, root: null };
}

(async () => {
  const uz = await render('uz', 'accounting', 'journal');
  const ru = await render('ru', 'accounting', 'journal');
  const en = await render('en', 'accounting', 'journal');

  check('uz: sahifa sarlavhasi o‘zbekcha', /Buxgalteriya/.test(uz.txt), (uz.txt.match(/Buxgalteriya.{0,30}/) || [''])[0]);
  check('ru: sahifa sarlavhasi ruscha', /Бухгалтерия/.test(ru.txt), (ru.txt.match(/Бухгалтерия.{0,30}/) || [''])[0]);
  check('en: sahifa sarlavhasi inglizcha', /Accounting/.test(en.txt), (en.txt.match(/Accounting.{0,30}/) || [''])[0]);

  // tugmalar
  const uzBtn = /Yangi provodka|Provodka/.test(uz.txt);
  const ruBtn = /Новая проводка|Проводк/.test(ru.txt);
  check('tugma: uz', uzBtn, (uz.txt.match(/Yangi provodka/) || ['yo‘q'])[0]);
  check('tugma: ru', ruBtn, (ru.txt.match(/Новая проводк\w+|Проводк\w+/) || ['yo‘q'])[0]);
  console.log('   ru tugma konteksti:', (ru.txt.match(/.{0,30}Проводк.{0,40}/) || ['yo‘q'])[0]);

  // jadval ustunlari
  check('jadval ustuni: uz "Sana"', /Sana/.test(uz.txt));
  check('jadval ustuni: ru "Дата"', /Дата/.test(ru.txt));
  check('jadval ustuni: en "Date"', /Date/.test(en.txt));

  const bad = [...uz.errs, ...ru.errs, ...en.errs].filter((e) => !/not wrapped in act|unique "key"|width\(0\)|height\(0\)|minWidth|aspect/.test(e));
  check('uch til ham konsol xatosiz', bad.length === 0, bad.slice(0,1).join('').slice(0,160));
  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(0);
})();
