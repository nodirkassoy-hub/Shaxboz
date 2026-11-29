/* Maktab paneli haqiqatan ta’lim KPI'larini ko‘rsatadimi? */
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

async function render(orgType: string | null) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, { url: 'http://localhost:3000/app', pretendToBeVisual: true });
  const w = dom.window as any; const g = globalThis as any;
  g.window = w; g.document = w.document;
  try { Object.defineProperty(g, 'navigator', { value: w.navigator, configurable: true }); } catch {}
  for (const k of ['HTMLElement', 'Element', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'HTMLInputElement', 'HTMLTextAreaElement', 'HTMLSelectElement', 'HTMLAnchorElement', 'SVGElement', 'DocumentFragment', 'getComputedStyle']) g[k] = w[k];
  g.requestAnimationFrame = (cb: any) => setTimeout(() => cb(Date.now()), 0);
  g.ResizeObserver = w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.IntersectionObserver = w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.matchMedia = w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.Element.prototype.scrollIntoView = function () {};
  g.IS_REACT_ACT_ENVIRONMENT = true;
  g.fetch = async (u: any) => {
    const url = String(u);
    if (url.includes('/api/billing/organization')) return new Response(JSON.stringify({ authenticated: true, type: orgType, needs: null, modules: [], fields: [], org: { type: orgType, data: {} } }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (url.includes('/api/billing/subscription')) return new Response(JSON.stringify({ authenticated: true, today: '2026-09-23' }), { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response(fs.readFileSync('/home/user/Shaxboz/src/data/demo-factory.json'), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  useApp.setState({ status: 'idle', ready: false, orgType: null, nav: { module: 'dashboard', tab: undefined, params: {} } } as any);
  const el = w.document.createElement('div'); w.document.body.appendChild(el);
  const root = createRoot(el);
  const errs: string[] = []; const oe = console.error; console.error = (...a: any[]) => errs.push(a.map(String).join(' '));
  await act(async () => { root.render(React.createElement(App)); });
  for (let i = 0; i < 16; i++) await act(async () => { await sleep(30); });
  console.error = oe;
  const txt = (el.textContent || '').replace(/\s+/g, ' ');
  try { await act(async () => root.unmount()); } catch {}
  return { txt, errs, orgType: useApp.getState().orgType };
}

(async () => {
  // 1. Maktab
  const a = await render('school');
  check('orgType= school holatga yozildi', a.orgType === 'school', String(a.orgType));
  check('maktab paneli ko‘rsatildi', /Ta’lim boshqaruv paneli|Ta’lim markazi/.test(a.txt));
  check('KPI: faol o‘quvchilar', /Faol o‘quvchilar/.test(a.txt));
  check('KPI: qarzdorlik', /Qarzdorlik/.test(a.txt));
  check('o‘quvchi soni real (66)', /66/.test(a.txt), (a.txt.match(/Faol o‘quvchilar.{0,40}/) || [''])[0]);
  check('guruhlar bandligi bloki', /Guruhlar bandligi/.test(a.txt), (a.txt.match(/\d+ guruh/) || [''])[0]);
  check('kontrakt tushumi grafigi', /Kontrakt tushumi/.test(a.txt));
  check('qarzdorlar ro‘yxati', /Eng katta qarzlar/.test(a.txt));
  check('umumiy ERP KPI ko‘rinmaydi (Vidjetlar)', !/Vidjetlar/.test(a.txt));
  check('maktab panelida NaN yo‘q', !/NaN|undefined so‘m/.test(a.txt));
  const bad = a.errs.filter((e) => !/not wrapped in act|unique "key"|width\(0\)|height\(0\)|minWidth|aspect/.test(e));
  check('konsol xatosiz', bad.length === 0, bad.slice(0, 1).join('').slice(0, 200));

  // 2. Zavod — umumiy panel
  const b = await render('factory');
  check('zavodda umumiy panel', /Vidjetlar/.test(b.txt) && !/Ta’lim boshqaruv paneli/.test(b.txt));

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(0);
})();
