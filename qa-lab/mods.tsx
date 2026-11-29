/* Har bir modulni jsdom'da ochib: konsol xatosi, NaN, bo'sh ekran, error-boundary. */
import { JSDOM } from 'jsdom';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { useApp } from '@/lib/store';
import * as loaderNS from '@/lib/demo/loader';
import { App } from '@/components/shell/App';
const fs = require('node:fs');
const loader = loaderNS as any;

export function mkDom(theme = 'dark') {
  const dom = new JSDOM(`<!doctype html><html class="${theme}"><body><div id="root"></div></body></html>`, { url: 'http://localhost:3000/app', pretendToBeVisual: true });
  const w = dom.window as any;
  const g = globalThis as any;
  g.window = w; g.document = w.document;
  try { Object.defineProperty(g, 'navigator', { value: w.navigator, configurable: true }); } catch { /* mavjud */ }
  g.self = w; g.sessionStorage = w.sessionStorage;
  for (const k of ['HTMLElement', 'Element', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'HTMLInputElement', 'HTMLTextAreaElement', 'HTMLSelectElement', 'HTMLAnchorElement', 'SVGElement', 'DocumentFragment', 'getComputedStyle']) g[k] = w[k];
  g.requestAnimationFrame = (cb: any) => setTimeout(() => cb(Date.now()), 0);
  g.cancelAnimationFrame = (id: any) => clearTimeout(id);
  g.ResizeObserver = w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.IntersectionObserver = w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  g.matchMedia = w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  w.Element.prototype.scrollIntoView = function () {};
  g.scrollTo = () => {}; w.scrollTo = () => {};
  const m = new Map<string, string>();
  const ls = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, String(v)), removeItem: (k: string) => m.delete(k), clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } };
  Object.defineProperty(w, 'localStorage', { value: ls, configurable: true });
  g.localStorage = ls;
  g.IS_REACT_ACT_ENVIRONMENT = true;
  return w;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// Maktab ma’lumoti ham shu bazaga `seedSchoolDemo` orqali qo‘shiladi (store.init).
const payloadFor = (_orgType: string | null) => new Response(
  fs.readFileSync('/home/user/Shaxboz/src/data/demo-factory.json'),
  { status: 200, headers: { 'content-type': 'application/json' } },
);
let ORG: string | null = null;

const MODULES = ['dashboard', 'ai', 'approvals', 'accounting', 'finance', 'sales', 'purchasing', 'inventory', 'warehouse', 'manufacturing', 'crm', 'hr', 'taxes', 'documents', 'assets', 'projects', 'reports', 'analytics', 'notifications', 'settings', 'students'];
const TABS: Record<string, string[]> = {
  accounting: ['journal', 'coa', 'ledger', 'tb', 'statements', 'close'],
  finance: ['cash', 'flow', 'calendar', 'plan'],
  sales: ['customers', 'orders', 'invoices', 'funnel', 'debtors'],
  purchasing: ['suppliers', 'orders', 'prices'],
  inventory: ['balances', 'moves', 'min', 'stocktake', 'wh'],
  manufacturing: ['bom', 'usage', 'cost', 'scrap', 'shifts'],
  hr: ['employees', 'payroll', 'advances', 'leave', 'attendance'],
  taxes: ['types', 'calc', 'deadlines', 'alerts'],
  students: ['students', 'groups', 'billing', 'debtors'],
  ai: ['chat', 'insights', 'radar', 'automation'],
};

let passes = 0, failures = 0;
const check = (s: string, ok: boolean, info?: string) => { if (ok) passes++; else failures++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${s}${info ? ' — ' + info : ''}`); };

async function scenario(module: string, tab?: string) {
  const w = mkDom();
  (globalThis as any).fetch = async (u: any) => {
    const url = String(u);
    if (url.includes('/api/billing/organization')) return new Response(JSON.stringify({ authenticated: true, type: ORG, needs: ORG ? null : 'type', modules: [], fields: [], org: ORG ? { type: ORG, data: {} } : null }), { status: 200, headers: { 'content-type': 'application/json' } });
    if (url.includes('/api/billing/subscription')) return new Response(JSON.stringify({ authenticated: false, today: '2026-09-23' }), { status: 200, headers: { 'content-type': 'application/json' } });
    return payloadFor(ORG);
  };
  useApp.setState({ status: 'idle', ready: false, error: null, errorDetail: null, errorCode: null, orgType: null } as any);
  if (loader.__resetCache) loader.__resetCache();
  const errs: string[] = [];
  const oe = console.error, ow = console.warn;
  console.error = (...a: any[]) => errs.push('E ' + a.map((x) => (x && x.stack ? String(x.stack).split('\n').slice(0, 3).join(' | ') : String(x))).join(' '));
  console.warn = (...a: any[]) => errs.push('W ' + a.map(String).join(' '));
  const el = w.document.createElement('div'); w.document.body.appendChild(el);
  const root = createRoot(el);
  await act(async () => { root.render(React.createElement(App)); });
  for (let i = 0; i < 14; i++) await act(async () => { await sleep(25); });
  await act(async () => { useApp.getState().go(module as any, tab); });
  for (let i = 0; i < 16; i++) await act(async () => { await sleep(25); });
  console.error = oe; console.warn = ow;
  const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
  try { await act(async () => { root.unmount(); }); } catch { /* ignore */ }
  const bad: string[] = [];
  const nan = txt.match(/.{0,40}(NaN|undefined|\[object Object\]|Infinity).{0,40}/);
  if (nan) bad.push('NaN/undefined: ' + nan[0]);
  if (/Xatolik yuz berdi|Kutilmagan xatolik|Something went wrong/.test(txt)) bad.push('error-boundary');
  if (txt.length < 200) bad.push('empty (' + txt.length + ')');
  const errsF = errs.filter((e) => !/not wrapped in act|ReactDOMTestUtils|Warning: An update to|unique "key"|width\(0\) and height\(0\)|minWidth\(0\)|aspect\(undefined\)|please check the style of container|or add a minWidth|height and width|The width/.test(e));
  const key = module + (tab ? '/' + tab : '');
  check(key, bad.length === 0 && errsF.length === 0, ([...bad, ...errsF.slice(0, 2)].join(' ; ')).slice(0, 320) || undefined);
}

(async () => {
  const SCHOOL_MODULES = ['dashboard', 'students', 'finance', 'hr', 'accounting', 'taxes', 'reports', 'ai', 'documents', 'notifications', 'settings'];
  const mode = process.argv[2] || 'factory';
  if (mode === 'school') { ORG = 'school'; MODULES.length = 0; MODULES.push(...SCHOOL_MODULES); }
  for (const m of MODULES) {
    await scenario(m);
    for (const t of TABS[m] || []) if (mode !== 'school' || m !== 'ai') await scenario(m, t);
  }
  console.log(`\n${passes} PASS, ${failures} FAIL`);
  process.exit(0);
})();
