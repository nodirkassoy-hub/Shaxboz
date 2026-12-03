/**
 * QA-LAB / JSDOM MUHITI
 *
 * Node ichida brauzerni taqlid qiladi (jsdom) va Next.js/React uchun yetishmay-
 * digan brauzer API'larini to‘ldiradi:
 *   • `scrollIntoView` / `scrollTo` — jsdom'da yo‘q (Chat ularni chaqiradi);
 *   • `ResizeObserver` — recharts va o‘lchamga bog‘liq komponentlar;
 *   • `matchMedia` — mavzu va `prefers-reduced-motion`;
 *   • `localStorage`/`sessionStorage`;
 *   • `fetch` — demo ma’lumotlarni fayldan beruvchi stub.
 *
 * Diqqat: jsdom muhitida `speechSynthesis` va `SpeechRecognition` yo‘q —
 * ovoz komponentlari `engine: "none"` holatiga tushadi. Bu **kutilgan**
 * xatti-harakat va u ham test qilinadi (qarang: `qa-lab/voice.ts`).
 */
import * as fs from 'node:fs';
import { JSDOM } from 'jsdom';

// Node'ning global `fetch`/`Response`i jsdom o'rnatilishidan **oldin** olinadi
// (undici jsdom'ning `Event`ini ko'rmasligi kerak, aks holda yiqiladi).
const nodeFetch = globalThis.fetch;
const NodeResponse = globalThis.Response;

export interface MkDomOptions {
  url?: string;
  payload?: (input: string) => Response | null;
}

let dom: JSDOM | null = null;

export function mkDom(opts: MkDomOptions = {}): Window & typeof globalThis {
  if (dom) return dom.window as unknown as Window & typeof globalThis;

  dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: opts.url ?? 'https://app.test/app',
    pretendToBeVisual: true,
  });
  const w = dom.window as unknown as Window & typeof globalThis;
  const g = globalThis as unknown as Record<string, unknown>;

  (g as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

  for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'CustomEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'DocumentFragment', 'SVGElement']) {
    const v = (w as unknown as Record<string, unknown>)[key];
    if (v === undefined) continue;
    const desc = Object.getOwnPropertyDescriptor(g, key);
    if (desc && !desc.writable && !desc.set) continue;
    g[key] = typeof v === 'function' && key !== 'window' ? (v as (...a: unknown[]) => unknown).bind(w) : v;
  }
  g.window = w;
  g.self = w;

  // jsdom "Not implemented" xatolarini bermasin
  w.scrollTo = (() => {}) as typeof w.scrollTo;
  w.scrollBy = (() => {}) as typeof w.scrollBy;
  w.scroll = (() => {}) as unknown as typeof w.scroll;
  w.alert = (() => {}) as typeof w.alert;
  w.print = (() => {}) as typeof w.print;

  if (!w.Element.prototype.scrollIntoView) {
    w.Element.prototype.scrollIntoView = function scrollIntoView() {};
  }
  if (!w.Element.prototype.scrollTo) {
    w.Element.prototype.scrollTo = function scrollTo() {};
  }
  if (!('innerText' in w.HTMLElement.prototype)) {
    Object.defineProperty(w.HTMLElement.prototype, 'innerText', {
      get() { return this.textContent ?? ''; },
      set(v: string) { this.textContent = v; },
    });
  }

  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (w as unknown as Record<string, unknown>).ResizeObserver = ResizeObserverStub;
  g.ResizeObserver = ResizeObserverStub;

  if (!w.matchMedia) {
    (w as unknown as Record<string, unknown>).matchMedia = (query: string) => ({
      matches: false, media: query, onchange: null,
      addEventListener() {}, removeEventListener() {},
      addListener() {}, removeListener() {},
      dispatchEvent() { return false; },
    });
  }

  try { w.localStorage.clear(); w.sessionStorage.clear(); } catch { /* ignore */ }

  const payload = opts.payload;
  g.fetch = (async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : String((input as Request).url);
    const custom = payload?.(url);
    if (custom) return custom;
    if (url.includes('/data/demo-factory.json')) {
      return new NodeResponse(fs.readFileSync('/home/user/Shaxboz/src/data/demo-factory.json'), {
        status: 200, headers: { 'content-type': 'application/json' },
      });
    }
    return new NodeResponse(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  (w as unknown as Record<string, unknown>).fetch = g.fetch;

  // jsdom'da `Response`/`Request`/`Headers` yo‘q — Node'nikini beramiz
  for (const k of ['Response', 'Request', 'Headers']) {
    const v = (globalThis as unknown as Record<string, unknown>)[k];
    if (v !== undefined) (w as unknown as Record<string, unknown>)[k] = v;
  }

  return w;
}

export { nodeFetch };
