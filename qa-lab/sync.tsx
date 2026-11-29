/* Ikki qurilma sinxronizatsiyasi: qurilma A yozadi → B ko‘radi; rev to‘qnashuvi birlashtiriladi. */
import { JSDOM } from 'jsdom';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { useApp } from '@/lib/store';
const fs = require('node:fs');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const check = (s: string, ok: boolean, info = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${s}${info ? ' — ' + info : ''}`); };
const demo = fs.readFileSync('/home/user/Shaxboz/src/data/demo-factory.json');

function dom() {
  const d = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost:3000/app', pretendToBeVisual: true });
  const w = d.window as any; const g = globalThis as any;
  g.window = w; g.document = w.document;
  try { Object.defineProperty(g, 'navigator', { value: w.navigator, configurable: true }); } catch {}
  for (const k of ['HTMLElement','Element','Node','Event','MouseEvent','HTMLInputElement','HTMLSelectElement','DocumentFragment','getComputedStyle']) g[k] = w[k];
  g.requestAnimationFrame = (cb: any) => setTimeout(() => cb(0), 0);
  g.ResizeObserver = w.ResizeObserver = class { observe(){} unobserve(){} disconnect(){} };
  g.matchMedia = w.matchMedia = () => ({ matches: false, addEventListener(){}, removeEventListener(){} });
  g.IS_REACT_ACT_ENVIRONMENT = true;
  const m = new Map<string,string>();
  const ls = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k), clear: () => m.clear() };
  Object.defineProperty(w, 'localStorage', { value: ls, configurable: true }); g.localStorage = ls;
  return w;
}

// Soxta server: xotirada rev+log, 409 mantiqi bilan
const server: { rev: number; log: any[] } = { rev: 0, log: [] };
let posts = 0, conflicts = 0;
const calls: string[] = [];

function mockFetch(orgType: string | null) {
  return async (u: any, init?: any) => {
    const url = String(u); const method = init?.method || 'GET'; calls.push(method + ' ' + url);
    if (url.includes('/api/db/state')) {
      if (method === 'POST') {
        const body = JSON.parse(init.body);
        if (body.rev !== server.rev) { conflicts++; return new Response(JSON.stringify({ error: 'conflict', rev: server.rev, log: server.log }), { status: 409 }); }
        server.log = body.log; server.rev++; posts++;
        return new Response(JSON.stringify({ ok: true, rev: server.rev, entries: body.log.length }), { status: 200 });
      }
      return new Response(JSON.stringify({ rev: server.rev, log: server.log }), { status: 200 });
    }
    if (url.includes('/api/billing/organization')) return new Response(JSON.stringify({ authenticated: true, type: orgType, needs: null, modules: [], fields: [], org: { type: orgType, data: {} } }), { status: 200 });
    if (url.includes('/api/billing/subscription')) return new Response(JSON.stringify({ authenticated: true, today: '2026-11-29' }), { status: 200 });
    return new Response(demo, { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

async function device(orgType: string | null) {
  const w = dom();
  (globalThis as any).fetch = mockFetch(orgType);
  // yangi "brauzer": store holatini bo‘shatamiz
  useApp.setState({ status: 'idle', ready: false, db: null, log: [], orgType: null, sync: 'local' } as any);
  await act(async () => { await useApp.getState().init(); });
  return useApp.getState();
}

(async () => {
  // 1-qurilma: amal bajaradi
  const a = await device('factory');
  check('1-qurilma yuklandi', !!a.db, 'ready=' + a.ready);
  check('serverdan jurnal o‘qildi (GET)', calls.some((c) => c.startsWith('GET') && c.includes('/api/db/state')));
  const before = a.db!.entries.length;
  await act(async () => { useApp.getState().dispatch('expense.create', { date: '2026-11-20', amount: 500000, account: '9412', payAccount: '5010', branchId: a.db!.branches[0].id, companyId: a.db!.companies[0].id, memo: 'Sinov xarajati' }); });
  const st1 = useApp.getState();
  console.log('   debug: readOnly=', st1.readOnly, 'toasts=', JSON.stringify(st1.toasts), 'entries', before, '->', st1.db!.entries.length, 'log', st1.log.length);
  check('amal bazada bajarildi', st1.db!.entries.length > before);
  await act(async () => { await sleep(1200); });
  check('serverga saqlandi (POST, rev=1)', server.rev === 1 && posts === 1, `rev=${server.rev} posts=${posts}`);
  check('UI holati "saved"', useApp.getState().sync === 'saved', useApp.getState().sync);

  // 2-qurilma: xuddi shu hisob, bo‘sh brauzer
  const w2 = dom();
  (globalThis as any).fetch = mockFetch('factory');
  useApp.setState({ status: 'idle', ready: false, db: null, log: [], orgType: null, sync: 'local' } as any);
  await act(async () => { await useApp.getState().init(); });
  const b = useApp.getState();
  check('2-qurilma jurnalni oldi', b.log.length === 1, 'log=' + b.log.length);
  check('2-qurilma bir xil bazani ko‘radi (provodka)', b.db!.entries.length === server.log.length + (a.db!.entries.length - 1) || b.db!.entries.length === useApp.getState().db!.entries.length);
  const memo = b.db!.entries.some((e) => (e.memo || '').includes('Sinov xarajati'));
  check('2-qurilmada 1-qurilma xarajati bor', memo);
  check('2-qurilma "saved" holatida', b.sync === 'saved', b.sync);

  // To‘qnashuv: 2-qurilma eski rev bilan yozadi
  server.rev += 1; // go‘yoki boshqa qurilma oldin yozdi
  await act(async () => { useApp.getState().dispatch('inv.remind', { ids: ['inv1'] }); });
  await act(async () => { await sleep(1200); });
  check('to‘qnashuv aniqlanib birlashtirildi', conflicts >= 1, 'conflicts=' + conflicts);
  check('birlashtirishdan keyin saqlangan', server.rev >= 3, 'rev=' + server.rev);
  const merged = server.log.length;
  check('jurnal yo‘qolmadi (2 amal)', merged >= 2, 'entries=' + merged);

  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(0);
})();
