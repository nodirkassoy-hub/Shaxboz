'use client';
import { create } from 'zustand';
import type { DB, Ctx } from './db';
import { OpError, nowTime } from './db';
import { runAction } from './actions';
import type { Currency, Lang, RoleId, ModuleId } from './types';
import { TODAY } from './core/dates';
import { roleOf } from './rbac';
import { registerAccount } from './core/coa';
import { loadDemo, getCached, DemoLoadError, type DemoErrorCode, type DemoPayload } from './demo/loader';
import { seedSchoolDemo } from './seed/school';
import type { Brand } from './demo/types';
import type { OrgType } from './config/org';

export type LogEntry = LoggedAction;

export interface OnboardingState { loaded: boolean; needs: 'type' | 'profile' | null; completed: boolean; orgName?: string }

export interface LoggedAction { type: string; payload: unknown; ctx: Ctx }

export type Toast = { id: number; kind: 'success' | 'error' | 'info'; title: string; body?: string };

export interface Filters { companyId: string | 'all'; branchId: string | 'all'; warehouseId: string | 'all'; currency: Currency; from: string; to: string }

export interface NavState { module: ModuleId; tab?: string; params?: Record<string, string> }

export interface Widget { id: string; visible: boolean }

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface Store {
  status: LoadStatus;
  ready: boolean;
  error: string | null;
  errorDetail: string | null;
  errorCode: DemoErrorCode | null;
  db: DB;
  log: LoggedAction[];
  brand: Brand;
  role: RoleId;
  lang: Lang;
  theme: 'dark' | 'light';
  filters: Filters;
  nav: NavState;
  sidebarCollapsed: boolean;
  mobileMenu: boolean;
  aiOpen: boolean;
  aiPrompt?: string;
  searchOpen: boolean;
  toasts: Toast[];
  widgets: Record<string, Widget[]>;
  /** Tarif cheklovi sababli ochilgan "Tarifni yangilang" oynasi */
  gate: ModuleId | null;
  /** O‘qish rejimi (yozish yopiq) */
  readOnly: boolean;
  /** Tashkilot turi (serverdan) — menyu va dashboard shunga moslashadi. */
  orgType: OrgType | null;
  /** Onboarding holati: 'type' — tur tanlanmagan, 'profile' — tur bor lekin profil to‘ldirilmagan, null — tayyor */
  onboarding: OnboardingState;
  /** Serverga saqlash holati: saved = bulutda, offline = faqat brauzerda */
  sync: SyncState;
  init: () => Promise<void>;
  setOnboarding: (o: OnboardingState) => void;
  initBrand: (b: Brand) => Promise<void>;
  retry: () => Promise<void>;
  setBrand: (b: Brand) => void;
  dispatch: <T = unknown>(type: string, payload: unknown, opts?: { success?: string; silent?: boolean }) => T | undefined;
  setRole: (r: RoleId) => void;
  setLang: (l: Lang) => void;
  toggleTheme: () => void;
  setFilters: (f: Partial<Filters>) => void;
  go: (module: ModuleId, tab?: string, params?: Record<string, string>) => void;
  toggleSidebar: () => void;
  setMobileMenu: (v: boolean) => void;
  openAi: (prompt?: string) => void;
  closeAi: () => void;
  setSearch: (v: boolean) => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
  setWidgets: (dash: string, w: Widget[]) => void;
  resetDemo: () => void;
  setReadOnly: (v: boolean) => void;
  openGate: (m: ModuleId) => void;
  closeGate: () => void;
}

const LS_LOG = 'finexpert.log.v5';
const LS_REV = 'finexpert.rev.v1';
const LS_PENDING = 'finexpert.pending.v1';

/** Server bilan sinxronlash holati (UI'da ko‘rsatiladi). */
export type SyncState = 'local' | 'saving' | 'saved' | 'offline' | 'conflict';
let syncState: SyncState = 'local';
let syncRev = 0;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let seenTypes = new Set<string>();
const LS_PREF = 'finexpert.pref.v5';

/** Replay qilingan amallar uchun baza nusxasi (JSON klon — toza va tez). */
/** Xatoni yagona joyda state'ga yozish (kod + xabar + diagnostika). */
function errorState(e: unknown): { status: 'error'; ready: false; error: string; errorDetail: string | null; errorCode: DemoErrorCode } {
  const err = e as DemoLoadError;
  return {
    status: 'error', ready: false,
    error: err?.message || 'Demo ma’lumotlarni yuklab bo‘lmadi.',
    errorDetail: err?.detail || null,
    errorCode: err instanceof DemoLoadError ? err.code : 'server',
  };
}

/**
 * Demo payload → DB. **Normallashtirish**: eski yoki qisman payload'da yangi
 * kolleksiyalar (masalan `students`, `groups`) bo‘lmasligi mumkin — modul
 * `undefined.filter` bilan yiqilmasligi uchun bo‘sh massiv qo‘yiladi.
 */
function fromPayload(p: DemoPayload): DB {
  const db = JSON.parse(JSON.stringify(p.db)) as DB;
  return normalizeDb(db);
}

const ARRAY_FIELDS = [
  'companies', 'branches', 'warehouses', 'parties', 'products', 'moves', 'entries', 'salesOrders',
  'invoices', 'bills', 'payments', 'purchaseOrders', 'boms', 'workOrders', 'machines', 'employees',
  'students', 'groups', 'attendance', 'leaves', 'payrollRuns', 'assets', 'projects', 'budgets',
  'taxTypes', 'taxObligations', 'documents', 'approvals', 'bankLines', 'leads', 'activities',
  'audit', 'alertRules', 'schedules', 'periods', 'customAccounts', 'sessions', 'logins', 'readAlerts',
] as const;

export function normalizeDb(db: DB): DB {
  const rec = db as unknown as Record<string, unknown>;
  for (const f of ARRAY_FIELDS) if (!Array.isArray(rec[f])) rec[f] = [];
  if (!rec.stock || typeof rec.stock !== 'object') rec.stock = {};
  if (!rec.seq || typeof rec.seq !== 'object') rec.seq = {};
  if (!rec.radarState || typeof rec.radarState !== 'object') rec.radarState = {};
  return db;
}

/**
 * Tashkilot turi bo‘yicha bazani tayyorlash.
 *
 * Maktab / o‘quv markazi tanlangan bo‘lsa, demo bazaga o‘quvchilar, guruhlar,
 * kontrakt hisob-fakturalari va to‘lovlar qo‘shiladi (hammasi haqiqiy
 * buxgalteriya orqali). Bir marta ishlaydi — takroriy qo‘shilmaydi.
 */
/** Joriy tashkilot turi (billing store'dan, sinxron). */
function currentOrgType(): OrgType | null {
  try {
    // Aylanma importni oldini olish uchun lazy require
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('./billing/store') as typeof import('./billing/store');
    return mod.useBilling.getState().orgType();
  } catch {
    return null;
  }
}

/**
 * Tashkilot turiga mos demo ma’lumotlarni tayyorlaydi.
 * `opts.seed === false` — serverda allaqachon saqlangan jurnal bor: uni
 * qayta o‘ynatish maktab bazasini ikki marta qo‘shib yuborardi.
 */
function applyOrgType(db: DB, type: OrgType | null | undefined, opts: { seed?: boolean } = {}): DB {
  if (type !== 'school' || opts.seed === false) return db;
  if (db.students.length > 0) return db; // allaqachon bor — takrorlamaymiz
  try {
    const co = db.companies[0];
    if (!co) return db;
    seedSchoolDemo(db, { companyId: co.id, branchId: co.branchIds[0] ?? db.branches[0]?.id ?? '', ctx: { user: 'Tizim (demo)', role: 'chief_accountant', date: TODAY } });
  } catch (e) {
    // Demo ma’lumot qo‘shilmasa ham asosiy ilova ishlashda davom etadi
    console.warn('[demo] maktab ma’lumotlari qo‘shilmadi', e);
  }
  return db;
}

/**
 * Jurnalni deterministik baza ustida qayta o‘ynatish.
 * `lenient` — serverdan kelgan yoki boshqa qurilma yozgan jurnal: ba’zi
 * amallar eskirgan bo‘lishi mumkin, shuning uchun ular jimgina tashlanadi.
 * Bunda birorta amal muvaffaqiyatsiz bo‘lsa, uning yozgan yarim holati
 * qolmasligi uchun butun baza nusxasi qaytariladi (atomar).
 */
function replay(db: DB, log: LoggedAction[]): { db: DB; log: LoggedAction[] } {
  const ok: LoggedAction[] = [];
  for (const a of log) {
    const backup = structuredClone(db);
    try {
      runAction(db, a.type, a.payload, a.ctx);
      ok.push(a);
    } catch {
      // Amal bajarilmadi — bazani shu amaldan oldingi holatga qaytaramiz
      for (const k of Object.keys(db)) {
        (db as unknown as Record<string, unknown>)[k] = (backup as unknown as Record<string, unknown>)[k];
      }
    }
  }
  for (const acc of db.customAccounts) registerAccount(acc);
  return { db, log: ok };
}

// ─── Serverga sinxronlash ─────────────────────────────────────
// Amallar jurnali serverda hisob bo‘yicha saqlanadi (boshqa qurilmada ham
// ochiladi). Saqlash `debounce` bilan, oflayn bo‘lsa jimgina qayta uriniladi.

async function pushState(log: LoggedAction[]): Promise<void> {
  syncState = 'saving';
  useApp.setState({ sync: 'saving' });
  try {
    const res = await fetch('/api/db/state', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ log, rev: syncRev }),
    });
    if (res.status === 409) {
      // Boshqa qurilma oldin yozgan: ularning jurnalini olamiz va qo‘shamiz.
      const body = (await res.json()) as { rev?: number; log?: LoggedAction[] };
      const theirs = Array.isArray(body.log) ? body.log : [];
      const seen = new Set(theirs.map((a) => JSON.stringify([a.type, a.payload])));
      const mineOnly = log.filter((a) => !seen.has(JSON.stringify([a.type, a.payload])));
      syncRev = Number(body.rev) || 0;
      syncState = 'conflict';
      useApp.setState({ sync: 'conflict' });
      if (mineOnly.length) await pushState([...theirs, ...mineOnly]);
      return;
    }
    if (!res.ok) { syncState = 'offline'; useApp.setState({ sync: 'offline' }); return; }
    const body = (await res.json()) as { rev?: number };
    syncRev = Number(body.rev) || syncRev;
    try { localStorage.setItem(LS_REV, String(syncRev)); } catch { /* ignore */ }
    syncState = 'saved';
    useApp.setState({ sync: 'saved' });
  } catch {
    syncState = 'offline';
    useApp.setState({ sync: 'offline' });
  }
}

function scheduleSync(log: LoggedAction[]) {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { void pushState(log); }, 900);
}

const defaultFilters = (): Filters => ({ companyId: 'all', branchId: 'all', warehouseId: 'all', currency: 'UZS', from: '2026-09-01', to: TODAY });

export const DEFAULT_WIDGETS: Record<string, string[]> = {
  owner: ['kpis', 'command', 'trend', 'cash', 'attention', 'ai', 'companies', 'forecast'],
  cfo: ['kpis', 'command', 'trend', 'cash', 'ar', 'ap', 'budget', 'ai', 'attention', 'taxes'],
  accountant: ['acc_kpis', 'tasks', 'recon', 'taxes', 'ar', 'ap', 'journal', 'period'],
  factory: ['fac_kpis', 'production', 'machines', 'workorders', 'materials', 'waste', 'costing'],
  warehouse: ['wh_kpis', 'lowstock', 'receiving', 'shipping', 'transfers', 'movements'],
};

export const useApp = create<Store>((set, get) => ({
  status: 'idle',
  ready: false,
  error: null,
  errorDetail: null,
  errorCode: null,
  db: null as unknown as DB,
  log: [],
  brand: 'factory',
  role: 'cfo',
  lang: 'uz',
  theme: 'dark',
  filters: defaultFilters(),
  nav: { module: 'dashboard' },
  sidebarCollapsed: false,
  mobileMenu: false,
  aiOpen: false,
  searchOpen: false,
  toasts: [],
  gate: null,
  readOnly: false,
  orgType: null,
  onboarding: { loaded: false, needs: null, completed: true },
  sync: 'local',
  widgets: Object.fromEntries(Object.entries(DEFAULT_WIDGETS).map(([k, v]) => [k, v.map((id) => ({ id, visible: true }))])),

  init: async () => {
    if (get().status === 'loading' || get().status === 'ready') return;
    let pref: Record<string, unknown> = {};
    try { pref = JSON.parse(localStorage.getItem(LS_PREF) || '{}'); } catch { /* buzilgan sozlama */ }
    const brand: Brand = pref.brand === 'trade' ? 'trade' : 'factory';
    const theme = (pref.theme as 'dark' | 'light') || 'dark';
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.lang = (pref.lang as string) || 'uz';
    set({ status: 'loading', brand, theme, lang: (pref.lang as Lang) || 'uz', role: (pref.role as RoleId) || 'cfo', error: null, errorDetail: null, errorCode: null });
    try {
      const payload = await loadDemo(brand);
      let log: LoggedAction[] = [];
      try { log = JSON.parse(localStorage.getItem(LS_LOG) || '[]'); } catch { /* buzilgan log */ }
      let bootLog: LogEntry[] = log;
      // Tashkilot turi replay'dan oldin kerak (maktab bazasi turga bog‘liq).
      let o2: { type?: OrgType | null; needs?: 'type' | 'profile' | null; org?: { completedAt?: string; data?: Record<string, string> } } = {};
      try {
        const res = await fetch('/api/billing/organization', { cache: 'no-store' });
        if (res.ok) o2 = (await res.json()) as typeof o2;
      } catch { /* oflayn */ }
      // Serverda saqlangan jurnal bo‘lsa — u manba (boshqa qurilmadagi yozuvlar).
      try {
        const res = await fetch('/api/db/state', { cache: 'no-store' });
        if (res.ok) {
          const st = (await res.json()) as { rev?: number; log?: LogEntry[] };
          const serverLog: LogEntry[] = Array.isArray(st.log) ? st.log : [];
          syncRev = Number(st.rev) || 0;
          try { localStorage.setItem(LS_REV, String(syncRev)); } catch { /* ignore */ }
          if (serverLog.length) {
            bootLog = serverLog;
            set({ sync: 'saved' });
            try { localStorage.setItem(LS_LOG, JSON.stringify(serverLog)); } catch { /* ignore */ }
          } else if (log.length) {
            // Mahalliy (eski) jurnal bor, serverda yo‘q — birinchi marta yuklaymiz
            void pushState(log);
          }
        }
      } catch { /* oflayn — mahalliy jurnal bilan ishlaymiz */ }
      if (o2.type) set({ orgType: o2.type });
      if (o2 && 'needs' in (o2 as object)) {
        set({ onboarding: { loaded: true, needs: o2.needs ?? null, completed: !o2.needs, orgName: o2.org?.data?.legalName || o2.org?.data?.brandName } });
      }
      const r = replay(fromPayload(payload), bootLog);
      applyOrgType(r.db, o2.type ?? currentOrgType(), { seed: bootLog.length === 0 });
      set({
        status: 'ready', ready: true, db: r.db, log: bootLog,
        widgets: (pref.widgets as Record<string, Widget[]>) || get().widgets,
        filters: { ...defaultFilters(), ...((pref.filters as Partial<Filters>) || {}) },
      });
    } catch (e) {
      set(errorState(e));
    }
  },

  setOnboarding: (o) => set({ onboarding: o }),

  retry: async () => {
    const brand = get().brand;
    set({ status: 'loading', error: null, errorDetail: null, errorCode: null });
    try {
      const payload = await loadDemo(brand, { force: !getCached(brand) });
      set({ status: 'ready', ready: true, db: fromPayload(payload), log: [] });
    } catch (e) {
      set(errorState(e));
    }
  },

  setBrand: (brand) => {
    if (brand === get().brand && get().status === 'ready') return;
    const cached = getCached(brand);
    if (cached) {
      const r = replay(fromPayload(cached), get().log);
      applyOrgType(r.db, currentOrgType());
      set({ brand, db: r.db, log: r.log, status: 'ready', ready: true, nav: { module: 'dashboard' }, filters: defaultFilters() });
      persistPref(get());
      return;
    }
    set({ brand, status: 'loading', ready: false, error: null, errorDetail: null, errorCode: null });
    void get().initBrand(brand);
  },

  initBrand: async (brand: Brand) => {
    try {
      const payload = await loadDemo(brand);
      set({ status: 'ready', ready: true, db: fromPayload(payload), log: [], nav: { module: 'dashboard' }, filters: defaultFilters() });
      persistPref(get());
    } catch (e) {
      set(errorState(e));
    }
  },

  dispatch: (type, payload, opts) => {
    const { db, role, log, readOnly } = get();
    if (!db) return undefined;
    if (readOnly) {
      set({ gate: get().nav.module });
      return undefined;
    }
    const ctx: Ctx = { user: roleOf(role).persona, role, date: TODAY, time: nowTime() };
    const draft: DB = structuredClone(db);
    try {
      const result = runAction(draft, type, payload, ctx);
      draft.entries = [...draft.entries];
      const nextLog = type === 'alert.read' ? log : [...log, { type, payload, ctx }];
      set({ db: draft, log: nextLog });
      try { localStorage.setItem(LS_LOG, JSON.stringify(nextLog)); } catch { /* kvota to‘lgan — jurnal xotirada qoladi */ }
      scheduleSync(nextLog);
      if (opts?.success && !opts.silent) get().toast({ kind: 'success', title: opts.success });
      return result as never;
    } catch (e) {
      const msg = e instanceof OpError || e instanceof Error ? e.message : String(e);
      get().toast({ kind: 'error', title: 'Amal bajarilmadi', body: msg });
      return undefined;
    }
  },

  setRole: (r) => { set({ role: r, nav: { module: 'dashboard' } }); persistPref(get()); },
  setLang: (l) => { set({ lang: l }); document.documentElement.lang = l; persistPref(get()); },
  toggleTheme: () => { const theme = get().theme === 'dark' ? 'light' : 'dark'; document.documentElement.classList.toggle('dark', theme === 'dark'); set({ theme }); persistPref(get()); },
  setFilters: (f) => { set({ filters: { ...get().filters, ...f } }); persistPref(get()); },
  go: (module, tab, params) => { set({ nav: { module, tab, params }, mobileMenu: false, searchOpen: false }); if (typeof window !== 'undefined') window.scrollTo({ top: 0 }); },
  toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
  setMobileMenu: (v) => set({ mobileMenu: v }),
  openAi: (prompt) => set({ aiOpen: true, aiPrompt: prompt }),
  closeAi: () => set({ aiOpen: false, aiPrompt: undefined }),
  setSearch: (v) => set({ searchOpen: v }),
  toast: (t) => { const id = Date.now() + Math.random(); set({ toasts: [...get().toasts, { ...t, id }] }); setTimeout(() => get().dismiss(id), t.kind === 'error' ? 7000 : 4200); },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  setWidgets: (dash, w) => { set({ widgets: { ...get().widgets, [dash]: w } }); persistPref(get()); },
  resetDemo: () => {
    try { localStorage.removeItem(LS_LOG); } catch { /* ignore */ }
    const cached = getCached(get().brand);
    if (cached) set({ db: fromPayload(cached), log: [] });
    get().toast({ kind: 'info', title: 'Demo ma’lumotlar qayta tiklandi' });
  },
  setReadOnly: (v) => set({ readOnly: v }),
  openGate: (m) => set({ gate: m }),
  closeGate: () => set({ gate: null }),
}));

function persistPref(s: Store) {
  try {
    localStorage.setItem(LS_PREF, JSON.stringify({ brand: s.brand, role: s.role, lang: s.lang, theme: s.theme, filters: s.filters, widgets: s.widgets }));
  } catch { /* ignore */ }
}
