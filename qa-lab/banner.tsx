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
const mk = () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost:3000/app', pretendToBeVisual: true });
  const w = dom.window as any; const g = globalThis as any;
  g.window = w; g.document = w.document;
  try { Object.defineProperty(g, 'navigator', { value: w.navigator, configurable: true }); } catch {}
  for (const k of ['HTMLElement','Element','Node','Event','MouseEvent','KeyboardEvent','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','HTMLAnchorElement','SVGElement','DocumentFragment','getComputedStyle']) g[k] = w[k];
  g.requestAnimationFrame = (cb: any) => setTimeout(() => cb(Date.now()), 0);
  g.ResizeObserver = w.ResizeObserver = class { observe(){} unobserve(){} disconnect(){} };
  g.IntersectionObserver = w.IntersectionObserver = class { observe(){} unobserve(){} disconnect(){} };
  g.matchMedia = w.matchMedia = () => ({ matches: false, addEventListener(){}, removeEventListener(){} });
  w.Element.prototype.scrollIntoView = function(){};
  g.IS_REACT_ACT_ENVIRONMENT = true;
  return w;
};
async function run(needs: 'type' | 'profile' | null, type: string | null) {
  const w = mk();
  (globalThis as any).fetch = async (u: any) => {
    const url = String(u);
    if (url.includes('/api/billing/organization')) return new Response(JSON.stringify({ authenticated: true, type, needs, modules: [], fields: [], org: { type, data: needs === 'profile' ? { legalName: '' } : {} } }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (url.includes('/api/billing/subscription')) return new Response(JSON.stringify({ authenticated: true, today: '2026-09-23' }), { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response(fs.readFileSync('/home/user/Shaxboz/src/data/demo-factory.json'), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  useApp.setState({ status: 'idle', ready: false, orgType: null, onboarding: { loaded: false, needs: null, completed: true }, nav: { module: 'dashboard', tab: undefined, params: {} } } as any);
  const el = w.document.createElement('div'); w.document.body.appendChild(el);
  const errs: string[] = []; const oe = console.error; console.error = (...a: any[]) => errs.push(a.map(String).join(' '));
  await act(async () => { createRoot(el).render(React.createElement(App)); });
  for (let i = 0; i < 14; i++) await act(async () => { await sleep(30); });
  console.error = oe;
  const txt = (el.textContent || '').replace(/\s+/g, ' ');
  return { txt, errs, st: useApp.getState() };
}
(async () => {
  const a = await run('type', null);
  check('tur tanlanmagan → banner', /Tashkilot turini tanlang/.test(a.txt));
  check('banner tugmasi "Turni tanlash"', /Turni tanlash/.test(a.txt));
  check('onboarding holati saqlandi', a.st.onboarding.needs === 'type' && a.st.onboarding.loaded === true, JSON.stringify(a.st.onboarding));
  const b = await run('profile', 'factory');
  check('profil to‘lmagan → banner', /ma’lumotlarini to‘ldiring/.test(b.txt), (b.txt.match(/[A-Za-z‘’]+ ma’lumotlarini/) || [''])[0]);
  check('banner tugmasi "Davom ettirish"', /Davom ettirish/.test(b.txt));
  const c = await run(null, 'factory');
  check('tayyor tashkilot → banner yo‘q', !/Tashkilot turini tanlang|ma’lumotlarini to‘ldiring/.test(c.txt));
  const bad = [...a.errs, ...b.errs, ...c.errs].filter((e) => !/not wrapped in act|unique "key"|width\(0\)|height\(0\)|minWidth|aspect/.test(e));
  check('konsol xatosiz', bad.length === 0, bad.slice(0, 1).join('').slice(0, 160));
  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(0);
})();
