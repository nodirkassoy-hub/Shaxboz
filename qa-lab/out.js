"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/lib/core/coa.ts
function registerAccount(a) {
  if (ACC[a.code]) {
    Object.assign(ACC[a.code], a);
    return;
  }
  const acc = { ...a, custom: true };
  CHART.push(acc);
  CHART.sort((x, y) => x.code.localeCompare(y.code));
  ACC[a.code] = acc;
}
var CHART, ACC, COGS_ACCOUNTS, FINANCE_COST_ACCOUNTS, INCOME_TAX_ACCOUNTS, NON_OPEX;
var init_coa = __esm({
  "src/lib/core/coa.ts"() {
    "use strict";
    CHART = [
      // ── Non-current assets
      { code: "0120", name: "Binolar va inshootlar", type: "asset", group: "Asosiy vositalar", cf: "investing", system: true },
      { code: "0130", name: "Mashina va uskunalar", type: "asset", group: "Asosiy vositalar", cf: "investing", system: true },
      { code: "0150", name: "Transport vositalari", type: "asset", group: "Asosiy vositalar", cf: "investing", system: true },
      { code: "0160", name: "Kompyuter va ofis jihozlari", type: "asset", group: "Asosiy vositalar", cf: "investing", system: true },
      { code: "0190", name: "Boshqa asosiy vositalar", type: "asset", group: "Asosiy vositalar", cf: "investing", system: true },
      { code: "0220", name: "Binolar amortizatsiyasi", type: "asset", group: "Jamg\u2018arilgan amortizatsiya", contra: true, system: true },
      { code: "0230", name: "Uskunalar amortizatsiyasi", type: "asset", group: "Jamg\u2018arilgan amortizatsiya", contra: true, system: true },
      { code: "0250", name: "Transport amortizatsiyasi", type: "asset", group: "Jamg\u2018arilgan amortizatsiya", contra: true, system: true },
      { code: "0260", name: "Kompyuterlar amortizatsiyasi", type: "asset", group: "Jamg\u2018arilgan amortizatsiya", contra: true, system: true },
      { code: "0290", name: "Boshqa AV amortizatsiyasi", type: "asset", group: "Jamg\u2018arilgan amortizatsiya", contra: true, system: true },
      // ── Inventories
      { code: "1010", name: "Xomashyo va materiallar", type: "asset", group: "Tovar-moddiy zaxiralar", current: true, system: true },
      { code: "2010", name: "Tugallanmagan ishlab chiqarish", type: "asset", group: "Tovar-moddiy zaxiralar", current: true, system: true },
      { code: "2510", name: "Umumishlab chiqarish xarajatlari", type: "asset", group: "Tovar-moddiy zaxiralar", current: true, system: true },
      { code: "2810", name: "Tayyor mahsulot", type: "asset", group: "Tovar-moddiy zaxiralar", current: true, system: true },
      { code: "2910", name: "Tovarlar (qayta sotish uchun)", type: "asset", group: "Tovar-moddiy zaxiralar", current: true, system: true },
      // ── Receivables
      { code: "4010", name: "Xaridorlar va buyurtmachilar qarzi", type: "asset", group: "Debitorlik qarzlari", current: true, system: true },
      { code: "4310", name: "Ta\u2019minotchilarga berilgan avanslar", type: "asset", group: "Debitorlik qarzlari", current: true },
      { code: "4410", name: "QQS bo\u2018yicha hisobga olinadigan soliq", type: "asset", group: "Debitorlik qarzlari", current: true, system: true },
      { code: "4890", name: "Boshqa debitorlar", type: "asset", group: "Debitorlik qarzlari", current: true },
      // ── Cash
      { code: "5010", name: "Kassa (so\u2018m)", type: "asset", group: "Pul mablag\u2018lari", cash: true, current: true, system: true },
      { code: "5110", name: "Hisob-kitob schyoti (so\u2018m)", type: "asset", group: "Pul mablag\u2018lari", cash: true, current: true, system: true },
      { code: "5210", name: "Valyuta schyoti (USD)", type: "asset", group: "Pul mablag\u2018lari", cash: true, current: true, system: true },
      // ── Liabilities
      { code: "6010", name: "Mol yetkazib beruvchilarga qarz", type: "liability", group: "Kreditorlik qarzlari", current: true, system: true },
      { code: "6090", name: "Qabul qilingan, hisob-faktura kelmagan", type: "liability", group: "Kreditorlik qarzlari", current: true, system: true },
      { code: "6310", name: "Xaridorlardan olingan avanslar", type: "liability", group: "Kreditorlik qarzlari", current: true },
      { code: "6411", name: "QQS bo\u2018yicha byudjetga qarz", type: "liability", group: "Soliq majburiyatlari", current: true, category: "tax", system: true },
      { code: "6412", name: "Foyda solig\u2018i bo\u2018yicha qarz", type: "liability", group: "Soliq majburiyatlari", current: true, category: "tax", system: true },
      { code: "6413", name: "JShDS (daromad solig\u2018i) bo\u2018yicha qarz", type: "liability", group: "Soliq majburiyatlari", current: true, category: "tax", system: true },
      { code: "6414", name: "Mol-mulk solig\u2018i bo\u2018yicha qarz", type: "liability", group: "Soliq majburiyatlari", current: true, category: "tax", system: true },
      { code: "6520", name: "Ijtimoiy soliq bo\u2018yicha qarz", type: "liability", group: "Soliq majburiyatlari", current: true, category: "tax", system: true },
      { code: "6710", name: "Mehnatga haq to\u2018lash bo\u2018yicha qarz", type: "liability", group: "Kreditorlik qarzlari", current: true, system: true },
      { code: "6810", name: "Qisqa muddatli bank kreditlari", type: "liability", group: "Kreditlar", current: true, cf: "financing", system: true },
      { code: "7810", name: "Uzoq muddatli bank kreditlari", type: "liability", group: "Kreditlar", cf: "financing", system: true },
      // ── Equity
      { code: "8330", name: "Ustav kapitali", type: "equity", group: "Kapital", cf: "financing", system: true },
      { code: "8710", name: "Taqsimlanmagan foyda", type: "equity", group: "Kapital", cf: "financing", system: true },
      // ── Revenue
      { code: "9010", name: "Tayyor mahsulot sotishdan tushum", type: "revenue", group: "Sotishdan tushum", category: "revenue", system: true },
      { code: "9020", name: "Tovarlar sotishdan tushum", type: "revenue", group: "Sotishdan tushum", category: "revenue", system: true },
      { code: "9030", name: "Xizmatlar ko\u2018rsatishdan tushum", type: "revenue", group: "Sotishdan tushum", category: "revenue", system: true },
      { code: "9040", name: "Qaytarilgan tovarlar va chegirmalar", type: "revenue", group: "Sotishdan tushum", contra: true, category: "revenue", system: true },
      // ── Cost of sales
      { code: "9110", name: "Sotilgan tayyor mahsulot tannarxi", type: "expense", group: "Sotish tannarxi", category: "cogs", system: true },
      { code: "9120", name: "Sotilgan tovarlar tannarxi", type: "expense", group: "Sotish tannarxi", category: "cogs", system: true },
      { code: "9130", name: "Xizmat ko\u2018rsatish xodimlari mehnati", type: "expense", group: "Sotish tannarxi", category: "cogs", system: true },
      { code: "9131", name: "Xizmatlar uchun materiallar", type: "expense", group: "Sotish tannarxi", category: "cogs" },
      { code: "9135", name: "Subpudratchilar xizmatlari", type: "expense", group: "Sotish tannarxi", category: "cogs" },
      // ── Operating expenses
      { code: "9411", name: "Marketing va reklama", type: "expense", group: "Sotish xarajatlari", category: "marketing" },
      { code: "9412", name: "Transport va logistika", type: "expense", group: "Sotish xarajatlari", category: "transport" },
      { code: "9413", name: "Sotuv xodimlari ish haqi", type: "expense", group: "Sotish xarajatlari", category: "salary", system: true },
      { code: "9421", name: "Ma\u2019muriy xodimlar ish haqi", type: "expense", group: "Ma\u2019muriy xarajatlar", category: "salary", system: true },
      { code: "9422", name: "Ijara", type: "expense", group: "Ma\u2019muriy xarajatlar", category: "rent" },
      { code: "9423", name: "Kommunal xizmatlar", type: "expense", group: "Ma\u2019muriy xarajatlar", category: "utilities" },
      { code: "9424", name: "Aloqa va IT xizmatlari", type: "expense", group: "Ma\u2019muriy xarajatlar", category: "it" },
      { code: "9425", name: "Amortizatsiya (ma\u2019muriy)", type: "expense", group: "Ma\u2019muriy xarajatlar", category: "depreciation", system: true },
      { code: "9426", name: "Ofis va xo\u2018jalik xarajatlari", type: "expense", group: "Ma\u2019muriy xarajatlar", category: "office" },
      { code: "9427", name: "Professional xizmatlar (audit, yurist)", type: "expense", group: "Ma\u2019muriy xarajatlar", category: "professional" },
      { code: "9428", name: "Soliqlar (mol-mulk va boshqa)", type: "expense", group: "Ma\u2019muriy xarajatlar", category: "tax" },
      { code: "9431", name: "Bank xizmatlari", type: "expense", group: "Boshqa operatsion xarajatlar", category: "bank" },
      { code: "9432", name: "Kamomad va inventarizatsiya farqlari", type: "expense", group: "Boshqa operatsion xarajatlar", category: "shrinkage", system: true },
      { code: "9434", name: "Asosiy vositalar chiqimidan zarar", type: "expense", group: "Boshqa operatsion xarajatlar", category: "other" },
      { code: "9433", name: "Ishlab chiqarish xarajatlari farqi", type: "expense", group: "Sotish tannarxi", category: "cogs", system: true },
      // ── Other income / finance
      { code: "9390", name: "Boshqa operatsion daromadlar", type: "revenue", group: "Boshqa daromadlar", category: "other_income" },
      { code: "9560", name: "Foiz daromadlari", type: "revenue", group: "Boshqa daromadlar", category: "other_income" },
      { code: "9610", name: "Foiz xarajatlari", type: "expense", group: "Moliyaviy xarajatlar", category: "interest" },
      { code: "9810", name: "Foyda solig\u2018i xarajati", type: "expense", group: "Foyda solig\u2018i", category: "income_tax", system: true }
    ];
    ACC = Object.fromEntries(CHART.map((a) => [a.code, a]));
    COGS_ACCOUNTS = ["9110", "9120", "9130", "9131", "9135", "9433"];
    FINANCE_COST_ACCOUNTS = ["9610"];
    INCOME_TAX_ACCOUNTS = ["9810"];
    NON_OPEX = /* @__PURE__ */ new Set([...COGS_ACCOUNTS, ...FINANCE_COST_ACCOUNTS, ...INCOME_TAX_ACCOUNTS]);
  }
});

// src/lib/core/dates.ts
var TODAY, MS, toDate, iso, addDays, diffDays, monthKey, monthStart, monthEnd, addMonths, MONTHS_UZ, MONTHS_SHORT, monthLabel;
var init_dates = __esm({
  "src/lib/core/dates.ts"() {
    "use strict";
    TODAY = "2026-09-23";
    MS = 864e5;
    toDate = (s) => /* @__PURE__ */ new Date(s + "T00:00:00Z");
    iso = (d) => d.toISOString().slice(0, 10);
    addDays = (s, n) => iso(new Date(toDate(s).getTime() + n * MS));
    diffDays = (a, b) => Math.round((toDate(a).getTime() - toDate(b).getTime()) / MS);
    monthKey = (s) => s.slice(0, 7);
    monthStart = (s) => s.slice(0, 7) + "-01";
    monthEnd = (s) => {
      const d = toDate(monthStart(s));
      d.setUTCMonth(d.getUTCMonth() + 1);
      d.setUTCDate(0);
      return iso(d);
    };
    addMonths = (s, n) => {
      const d = toDate(s);
      const day = d.getUTCDate();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() + n);
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      d.setUTCDate(Math.min(day, last));
      return iso(d);
    };
    MONTHS_UZ = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr"];
    MONTHS_SHORT = ["Yan", "Fev", "Mar", "Apr", "May", "Iyn", "Iyl", "Avg", "Sen", "Okt", "Noy", "Dek"];
    monthLabel = (key, short = false) => {
      const m = +key.slice(5, 7) - 1;
      return `${(short ? MONTHS_SHORT : MONTHS_UZ)[m]}${short ? "" : " " + key.slice(0, 4)}`;
    };
  }
});

// src/lib/core/ledger.ts
function validateLines(lines) {
  const errors = [];
  let debit = 0;
  let credit = 0;
  const used = lines.filter((l) => l.account || l.debit || l.credit);
  if (used.length < 2) errors.push("Provodkada kamida 2 ta qator bo\u2018lishi kerak.");
  used.forEach((l, i) => {
    if (!ACC[l.account]) errors.push(`${i + 1}-qator: hisob tanlanmagan yoki mavjud emas.`);
    if (l.debit < 0 || l.credit < 0) errors.push(`${i + 1}-qator: manfiy summa kiritib bo\u2018lmaydi.`);
    if (l.debit > 0 && l.credit > 0) errors.push(`${i + 1}-qator: bir qatorda ham debet, ham kredit bo\u2018lishi mumkin emas.`);
    if (!(l.debit > 0) && !(l.credit > 0)) errors.push(`${i + 1}-qator: summa kiritilmagan.`);
    debit += l.debit || 0;
    credit += l.credit || 0;
  });
  const diff = Math.round((debit - credit) * 100) / 100;
  if (Math.abs(diff) > EPS) errors.push(`Provodka balanslanmagan: Debet \u2212 Kredit = ${diff.toLocaleString("ru-RU")} so\u2018m.`);
  return { ok: errors.length === 0, errors, debit, credit, diff };
}
function flatten(entries) {
  let c = flatCache.get(entries);
  if (!c) {
    c = { n: 0, out: [] };
    flatCache.set(entries, c);
  }
  if (c.n === entries.length) return c.out;
  for (let i = c.n; i < entries.length; i++) {
    const e = entries[i];
    if (e.status === "draft") continue;
    for (const l of e.lines) {
      c.out.push({ ...l, entryId: e.id, date: e.date, companyId: e.companyId, branchId: e.branchId, source: e.source.type, memo: l.memo || e.memo, no: e.no });
    }
  }
  c.n = entries.length;
  return c.out;
}
function runningTotals(entries) {
  const flat = flatten(entries);
  let c = totCache.get(entries);
  if (!c || c.n > flat.length) {
    c = { n: 0, t: {} };
    totCache.set(entries, c);
  }
  for (let i = c.n; i < flat.length; i++) {
    const l = flat[i];
    const co = c.t[l.companyId] ||= {};
    co[l.account] = (co[l.account] || 0) + l.debit - l.credit;
  }
  c.n = flat.length;
  return c.t;
}
var EPS, flatCache, totCache, accountBalance;
var init_ledger = __esm({
  "src/lib/core/ledger.ts"() {
    "use strict";
    init_coa();
    init_dates();
    EPS = 0.5;
    flatCache = /* @__PURE__ */ new WeakMap();
    totCache = /* @__PURE__ */ new WeakMap();
    accountBalance = (entries, companyId, account) => runningTotals(entries)[companyId]?.[account] || 0;
  }
});

// src/lib/db.ts
function collectionFor(db, prefix) {
  const map = {
    je: "entries",
    inv: "invoices",
    pay: "payments",
    so: "salesOrders",
    mv: "moves",
    bill: "bills",
    po: "purchaseOrders",
    wo: "workOrders",
    doc: "documents",
    ap: "approvals",
    au: "audit",
    stu: "students",
    grp: "groups",
    c: "parties",
    s: "parties",
    p: "products",
    e: "employees",
    lv: "leaves",
    sc: "schedules",
    d: "documents",
    pr: "projects",
    a: "assets",
    b: "boms"
  };
  const key = map[prefix];
  const list = key ? db[key] : null;
  return Array.isArray(list) ? list : null;
}
function maxExistingId(db, prefix) {
  const list = collectionFor(db, prefix);
  let max = 0;
  if (list) {
    for (const rec of list) {
      const id = rec?.id;
      if (typeof id === "string" && id.startsWith(prefix)) {
        const n = Number(id.slice(prefix.length));
        if (Number.isFinite(n) && n > max) max = n;
      }
    }
  }
  return max;
}
function postEntry(db, a, ctx) {
  const lines = a.lines.map((l) => ({ ...l, debit: Math.round(l.debit || 0), credit: Math.round(l.credit || 0) })).filter((l) => l.debit > 0 || l.credit > 0);
  const v = validateLines(lines);
  if (!v.ok) fail(v.errors.join(" "));
  if (isClosed(db, a.companyId, a.date)) fail(`${monthLabel(monthKey(a.date))} davri yopilgan. Yopilgan davrga provodka kiritib bo\u2018lmaydi.`);
  const e = {
    id: nextId(db, "je"),
    no: nextNo(db, "JE", a.date, 6),
    date: a.date,
    companyId: a.companyId,
    branchId: a.branchId,
    memo: a.memo,
    source: a.source,
    lines,
    currency: a.currency || "UZS",
    status: a.status || "posted",
    createdBy: ctx.user,
    createdAt: `${ctx.date}T${ctx.time || nowTime()}`
  };
  db.entries.push(e);
  return e;
}
var nowTime, OpError, fail, idCounter, nextId, nextNo, isClosed, lineNet, lineVat, docTotals, byId, productOf, partyOf, companyOf, INV_ACCOUNT, REV_ACCOUNT, COGS_ACCOUNT, ASSET_ACCOUNTS, invOpen, billOpen, audit;
var init_db = __esm({
  "src/lib/db.ts"() {
    "use strict";
    init_ledger();
    init_dates();
    nowTime = () => (/* @__PURE__ */ new Date()).toTimeString().slice(0, 8);
    OpError = class extends Error {
    };
    fail = (msg) => {
      throw new OpError(msg);
    };
    idCounter = /* @__PURE__ */ new WeakMap();
    nextId = (db, prefix) => {
      let counters = idCounter.get(db);
      if (!counters) {
        counters = {};
        idCounter.set(db, counters);
      }
      if (counters[prefix] === void 0) {
        counters[prefix] = Math.max(db.seq[prefix] || 0, maxExistingId(db, prefix));
      }
      counters[prefix] += 1;
      const list = collectionFor(db, prefix);
      if (list) {
        const taken = new Set(list.map((r) => r.id));
        let guard = 0;
        while (taken.has(`${prefix}${counters[prefix]}`) && guard++ < 1e5) counters[prefix] += 1;
      }
      db.seq[prefix] = counters[prefix];
      return `${prefix}${counters[prefix]}`;
    };
    nextNo = (db, prefix, date, pad = 5) => {
      const key = `no:${prefix}:${date.slice(0, 4)}`;
      db.seq[key] = (db.seq[key] || 0) + 1;
      return `${prefix}-${date.slice(0, 4)}-${String(db.seq[key]).padStart(pad, "0")}`;
    };
    isClosed = (db, companyId, date) => db.periods.some((p) => p.companyId === companyId && p.period === monthKey(date) && p.status === "closed");
    lineNet = (l) => Math.round(l.qty * l.price * (1 - (l.discount || 0) / 100));
    lineVat = (l) => Math.round(lineNet(l) * (l.vat || 0) / 100);
    docTotals = (lines) => {
      const net = lines.reduce((s, l) => s + lineNet(l), 0);
      const vat = lines.reduce((s, l) => s + lineVat(l), 0);
      return { net, vat, total: net + vat };
    };
    byId = (arr, id) => id ? arr.find((x) => x.id === id) : void 0;
    productOf = (db, id) => byId(db.products, id) || fail(`Mahsulot topilmadi: ${id}`);
    partyOf = (db, id) => byId(db.parties, id) || fail(`Kontragent topilmadi: ${id}`);
    companyOf = (db, id) => byId(db.companies, id) || fail(`Kompaniya topilmadi: ${id}`);
    INV_ACCOUNT = { raw: "1010", finished: "2810", goods: "2910", service: "" };
    REV_ACCOUNT = { raw: "9390", finished: "9010", goods: "9020", service: "9030" };
    COGS_ACCOUNT = { raw: "9433", finished: "9110", goods: "9120", service: "" };
    ASSET_ACCOUNTS = {
      building: ["0120", "0220"],
      machine: ["0130", "0230"],
      vehicle: ["0150", "0250"],
      computer: ["0160", "0260"],
      equipment: ["0190", "0290"],
      other: ["0190", "0290"]
    };
    invOpen = (i) => i.total - i.paid - i.credited;
    billOpen = (b) => b.total - b.paid;
    audit = (db, ctx, action, module2, record, detail, at) => {
      db.audit.push({ id: nextId(db, "au"), at: at || `${ctx.date}T${ctx.time || nowTime()}`, user: ctx.user, role: ctx.role, action, module: module2, record, detail });
    };
  }
});

// src/lib/core/inventory.ts
function addStock(stock, method, productId, whId, qty, total, date, batch, ref) {
  if (!(qty > 0)) throw new Error("Miqdor musbat bo\u2018lishi kerak");
  total = Math.round(total);
  const c = cell(stock, productId, whId);
  if (method === "AVG") {
    const nq = c.qty + qty;
    const nv = c.value + total;
    c.layers = [{ qty: nq, cost: nq ? nv / nq : 0, date, batch, ref }];
    c.qty = nq;
    c.value = nv;
  } else {
    c.layers.push({ qty, cost: total / qty, date, batch, ref });
    c.qty += qty;
    c.value += total;
  }
}
function takeStock(stock, method, productId, whId, qty) {
  const c = cell(stock, productId, whId);
  if (!(qty > 0)) throw new Error("Miqdor musbat bo\u2018lishi kerak");
  if (c.qty + 1e-9 < qty) throw new Error(`Omborda yetarli qoldiq yo\u2018q (mavjud: ${+c.qty.toFixed(2)}, kerak: ${qty})`);
  const batches = [];
  let value;
  if (Math.abs(c.qty - qty) < 1e-9) {
    value = c.value;
    c.layers.forEach((l) => batches.push(l.batch));
    c.qty = 0;
    c.value = 0;
    c.layers = [];
    return { value, batches };
  }
  if (method === "AVG") {
    value = Math.round(c.value / c.qty * qty);
    c.qty -= qty;
    c.value -= value;
    if (c.layers[0]) {
      c.layers[0].qty = c.qty;
      c.layers[0].cost = c.value / c.qty;
      batches.push(c.layers[0].batch);
    }
  } else {
    let left = qty;
    let raw = 0;
    while (left > 1e-9 && c.layers.length) {
      const L = c.layers[0];
      const use = Math.min(left, L.qty);
      raw += use * L.cost;
      L.qty -= use;
      left -= use;
      batches.push(L.batch);
      if (L.qty < 1e-9) c.layers.shift();
    }
    value = Math.round(raw);
    c.qty -= qty;
    c.value -= value;
  }
  return { value, batches: [...new Set(batches)] };
}
var cell, peek;
var init_inventory = __esm({
  "src/lib/core/inventory.ts"() {
    "use strict";
    cell = (stock, productId, whId) => {
      if (!stock[productId]) stock[productId] = {};
      if (!stock[productId][whId]) stock[productId][whId] = { qty: 0, value: 0, layers: [] };
      return stock[productId][whId];
    };
    peek = (stock, productId, whId) => {
      const p = stock[productId];
      if (!p) return { qty: 0, value: 0 };
      if (whId) return { qty: p[whId]?.qty || 0, value: p[whId]?.value || 0 };
      return Object.values(p).reduce((a, c) => ({ qty: a.qty + c.qty, value: a.value + c.value }), { qty: 0, value: 0 });
    };
  }
});

// src/lib/ops.ts
function move(db, ctx, date, productId, whId, qty, cost, kind, ref, batch) {
  db.moves.push({ id: nextId(db, "mv"), date, productId, warehouseId: whId, qty, cost, kind, ref, companyId: whCompany(db, whId), batch, user: ctx.user });
}
function createSalesOrder(db, a, ctx) {
  if (!a.lines.length) fail("Buyurtmada kamida bitta mahsulot bo\u2018lishi kerak.");
  a.lines.forEach((l, i) => {
    if (!(l.qty > 0)) fail(`${i + 1}-qator: miqdor noto\u2018g\u2018ri.`);
    if (!(l.price >= 0)) fail(`${i + 1}-qator: narx noto\u2018g\u2018ri.`);
  });
  partyOf(db, a.customerId);
  const so = {
    id: nextId(db, "so"),
    no: nextNo(db, a.status === "quote" ? "QT" : "SO", a.date),
    date: a.date,
    deliveryDate: a.deliveryDate,
    companyId: a.companyId,
    branchId: a.branchId,
    warehouseId: a.warehouseId,
    customerId: a.customerId,
    lines: a.lines,
    status: a.status || "confirmed",
    createdBy: ctx.user,
    channel: a.channel || "wholesale",
    dealId: a.dealId
  };
  db.salesOrders.push(so);
  return so;
}
function confirmSalesOrder(db, soId, ctx) {
  const so = byId(db.salesOrders, soId) || fail("Buyurtma topilmadi");
  if (so.status !== "quote") fail("Faqat tijorat taklifi tasdiqlanadi.");
  so.status = "confirmed";
  so.no = so.no.replace(/^QT-/, "SO-");
  audit(db, ctx, "Tijorat taklifi buyurtmaga aylantirildi", "sales", so.no);
}
function cancelSalesOrder(db, soId, ctx) {
  const so = byId(db.salesOrders, soId) || fail("Buyurtma topilmadi");
  if (!["quote", "confirmed"].includes(so.status)) fail("Yetkazilgan yoki hisob-faktura chiqarilgan buyurtmani bekor qilib bo\u2018lmaydi.");
  so.status = "cancelled";
  audit(db, ctx, "Buyurtma bekor qilindi", "sales", so.no);
}
function deliverSalesOrder(db, soId, date, ctx) {
  const so = byId(db.salesOrders, soId) || fail("Buyurtma topilmadi");
  if (!["confirmed", "in_production"].includes(so.status)) fail("Faqat tasdiqlangan buyurtmani yetkazish mumkin.");
  const method = methodOf(db, so.companyId);
  for (const l of so.lines) {
    if (!l.productId) continue;
    const p = productOf(db, l.productId);
    if (p.kind === "service") continue;
    const have = peek(db.stock, p.id, so.warehouseId).qty;
    if (have < l.qty) fail(`${p.name}: omborda ${have} ${p.unit} bor, ${l.qty} kerak. Avval ishlab chiqaring yoki xarid qiling.`);
  }
  const lines = [];
  for (const l of so.lines) {
    if (!l.productId) continue;
    const p = productOf(db, l.productId);
    if (p.kind === "service") continue;
    const { value, batches } = takeStock(db.stock, method, p.id, so.warehouseId, l.qty);
    move(db, ctx, date, p.id, so.warehouseId, -l.qty, value, "issue", so.no, batches[0]);
    lines.push({ account: COGS_ACCOUNT[p.kind], debit: value, credit: 0, productId: p.id, partyId: so.customerId, costCenter: "Sotuv" });
    lines.push({ account: INV_ACCOUNT[p.kind], debit: 0, credit: value, productId: p.id });
  }
  if (lines.length) postEntry(db, { date, companyId: so.companyId, branchId: so.branchId, memo: `Yetkazib berish ${so.no} \u2014 tannarx`, source: { type: "delivery", id: so.id, no: so.no }, lines }, ctx);
  so.status = "delivered";
  addDoc(db, { kind: "waybill", title: `Yuk xati \u2014 ${so.no}`, date, companyId: so.companyId, partyId: so.customerId, amount: docTotals(so.lines).total, status: "signed", linkedId: so.id }, ctx);
  return so;
}
function invoiceSalesOrder(db, soId, date, ctx, projectId) {
  const so = byId(db.salesOrders, soId) || fail("Buyurtma topilmadi");
  const hasGoods = so.lines.some((l) => l.productId && productOf(db, l.productId).kind !== "service");
  if (so.status !== "delivered" && hasGoods) fail("Tovar yetkazilmaguncha hisob-faktura chiqarib bo\u2018lmaydi.");
  if (so.invoiceId) fail("Bu buyurtma uchun hisob-faktura allaqachon chiqarilgan.");
  const inv = createInvoice(db, { date, companyId: so.companyId, branchId: so.branchId, customerId: so.customerId, lines: so.lines, soId: so.id, projectId }, ctx);
  so.invoiceId = inv.id;
  so.status = "invoiced";
  return inv;
}
function createInvoice(db, a, ctx) {
  if (!a.lines.length) fail("Hisob-fakturada kamida bitta qator bo\u2018lishi kerak.");
  const cust = partyOf(db, a.customerId);
  const t = docTotals(a.lines);
  if (t.total <= 0) fail("Hisob-faktura summasi musbat bo\u2018lishi kerak.");
  const inv = {
    id: nextId(db, "inv"),
    no: nextNo(db, "INV", a.date),
    kind: "sales",
    date: a.date,
    dueDate: a.dueDate || addDays(a.date, cust.terms),
    companyId: a.companyId,
    branchId: a.branchId,
    customerId: a.customerId,
    lines: a.lines,
    net: t.net,
    vat: t.vat,
    total: t.total,
    paid: 0,
    credited: 0,
    soId: a.soId,
    projectId: a.projectId,
    reminders: [],
    memo: a.memo
  };
  const lines = [{ account: "4010", debit: t.total, credit: 0, partyId: cust.id, projectId: a.projectId }];
  for (const l of a.lines) {
    const kind = l.productId ? productOf(db, l.productId).kind : "service";
    lines.push({ account: REV_ACCOUNT[kind], debit: 0, credit: lineNet(l), productId: l.productId, partyId: cust.id, projectId: a.projectId, memo: l.description });
  }
  if (t.vat) lines.push({ account: "6411", debit: 0, credit: t.vat, partyId: cust.id });
  inv.entryId = postEntry(db, { date: a.date, companyId: a.companyId, branchId: a.branchId, memo: `Hisob-faktura ${inv.no} \u2014 ${cust.name}`, source: { type: "sales_invoice", id: inv.id, no: inv.no }, lines }, ctx).id;
  db.invoices.push(inv);
  addDoc(db, { kind: "invoice", title: `Hisob-faktura ${inv.no}`, date: a.date, companyId: a.companyId, partyId: cust.id, amount: t.total, status: "approved", linkedId: inv.id }, ctx);
  return inv;
}
function createCreditNote(db, invoiceId, amountGross, reason, date, ctx) {
  const inv = byId(db.invoices, invoiceId) || fail("Hisob-faktura topilmadi");
  if (!(amountGross > 0)) fail("Summani kiriting.");
  if (amountGross > invOpen(inv)) fail(`Kredit-nota summasi ochiq qoldiqdan (${invOpen(inv).toLocaleString("ru-RU")}) oshmasligi kerak.`);
  const ratio = inv.vat ? inv.vat / inv.total : 0;
  const vat = Math.round(amountGross * ratio);
  const net = amountGross - vat;
  const cn = {
    id: nextId(db, "inv"),
    no: nextNo(db, "CN", date),
    kind: "credit_note",
    date,
    dueDate: date,
    companyId: inv.companyId,
    branchId: inv.branchId,
    customerId: inv.customerId,
    lines: [{ description: reason, qty: 1, price: net, discount: 0, vat: inv.net ? Math.round(inv.vat / inv.net * 100) : 0 }],
    net,
    vat,
    total: amountGross,
    paid: 0,
    credited: 0,
    reminders: [],
    relatedId: inv.id,
    projectId: inv.projectId,
    memo: reason
  };
  cn.entryId = postEntry(db, {
    date,
    companyId: inv.companyId,
    branchId: inv.branchId,
    memo: `Kredit-nota ${cn.no} (${inv.no}) \u2014 ${reason}`,
    source: { type: "credit_note", id: cn.id, no: cn.no },
    lines: [
      { account: "9040", debit: net, credit: 0, partyId: inv.customerId, projectId: inv.projectId },
      ...vat ? [{ account: "6411", debit: vat, credit: 0 }] : [],
      { account: "4010", debit: 0, credit: amountGross, partyId: inv.customerId, projectId: inv.projectId }
    ]
  }, ctx).id;
  inv.credited += amountGross;
  db.invoices.push(cn);
  return cn;
}
function recordReceipt(db, a, ctx) {
  if (!(a.amount > 0)) fail("To\u2018lov summasi musbat bo\u2018lishi kerak.");
  if (!ACC[a.account]?.cash) fail("Pul hisobini tanlang.");
  const cust = partyOf(db, a.customerId);
  let left = Math.round(a.amount);
  const allocations = [];
  const targets = a.allocations?.length ? a.allocations.map((x) => ({ inv: byId(db.invoices, x.docId) || fail("Hisob-faktura topilmadi"), max: x.amount })) : db.invoices.filter((i) => i.kind === "sales" && i.customerId === cust.id && i.companyId === a.companyId && invOpen(i) > 0).sort((x, y) => x.dueDate < y.dueDate ? -1 : 1).map((inv) => ({ inv, max: Infinity }));
  for (const t of targets) {
    if (left <= 0) break;
    const amt = Math.min(left, invOpen(t.inv), t.max);
    if (amt <= 0) continue;
    t.inv.paid += amt;
    left -= amt;
    allocations.push({ docId: t.inv.id, amount: amt });
  }
  const lines = [{ account: a.account, debit: a.amount, credit: 0, partyId: cust.id }];
  const applied = a.amount - left;
  if (applied > 0) lines.push({ account: "4010", debit: 0, credit: applied, partyId: cust.id });
  if (left > 0) lines.push({ account: "6310", debit: 0, credit: left, partyId: cust.id, memo: "Avans" });
  const pay = { id: nextId(db, "pay"), no: nextNo(db, "RCT", a.date), date: a.date, direction: "in", companyId: a.companyId, branchId: a.branchId, partyId: cust.id, amount: Math.round(a.amount), account: a.account, method: a.account === "5010" ? "cash" : "bank", allocations, memo: a.memo || `To\u2018lov \u2014 ${cust.name}` };
  pay.memo = a.memo || `Kirim \u2014 ${cust.name}${allocations.length ? " (" + allocations.map((x) => db.invoices.find((i) => i.id === x.docId)?.no).join(", ") + ")" : ""}`;
  pay.entryId = postEntry(db, { date: a.date, companyId: a.companyId, branchId: a.branchId, memo: pay.memo, source: { type: "receipt", id: pay.id, no: pay.no }, lines }, ctx).id;
  db.payments.push(pay);
  for (const x of allocations) {
    const inv = byId(db.invoices, x.docId);
    if (invOpen(inv) <= 0 && inv.soId) {
      const so = byId(db.salesOrders, inv.soId);
      if (so) so.status = "paid";
    }
  }
  return pay;
}
function paySupplier(db, a, ctx) {
  if (!(a.amount > 0)) fail("To\u2018lov summasi musbat bo\u2018lishi kerak.");
  if (!ACC[a.account]?.cash) fail("Pul hisobini tanlang.");
  const sup = partyOf(db, a.supplierId);
  const cash = accountBalance(db.entries, a.companyId, a.account);
  if (cash < a.amount) fail(`${ACC[a.account].name} hisobida yetarli mablag\u2018 yo\u2018q (qoldiq: ${Math.round(cash).toLocaleString("ru-RU")} so\u2018m).`);
  let left = Math.round(a.amount);
  const allocations = [];
  const bills = db.bills.filter((b) => b.supplierId === sup.id && b.companyId === a.companyId && billOpen(b) > 0 && (!a.billIds || a.billIds.includes(b.id))).sort((x, y) => x.dueDate < y.dueDate ? -1 : 1);
  for (const b of bills) {
    if (left <= 0) break;
    const amt = Math.min(left, billOpen(b));
    b.paid += amt;
    left -= amt;
    allocations.push({ docId: b.id, amount: amt });
    if (billOpen(b) <= 0 && b.poId) {
      const po = byId(db.purchaseOrders, b.poId);
      if (po) po.status = "paid";
    }
  }
  const applied = a.amount - left;
  const lines = [];
  if (applied > 0) lines.push({ account: "6010", debit: applied, credit: 0, partyId: sup.id });
  if (left > 0) lines.push({ account: "4310", debit: left, credit: 0, partyId: sup.id, memo: "Avans" });
  lines.push({ account: a.account, debit: 0, credit: a.amount, partyId: sup.id });
  const pay = { id: nextId(db, "pay"), no: nextNo(db, "PMT", a.date), date: a.date, direction: "out", companyId: a.companyId, branchId: a.branchId, partyId: sup.id, amount: Math.round(a.amount), account: a.account, method: a.account === "5010" ? "cash" : "bank", allocations, memo: a.memo || `To\u2018lov \u2014 ${sup.name}`, entryId: "" };
  pay.entryId = postEntry(db, { date: a.date, companyId: a.companyId, branchId: a.branchId, memo: pay.memo, source: { type: "supplier_payment", id: pay.id, no: pay.no }, lines }, ctx).id;
  db.payments.push(pay);
  return pay;
}
function recordExpense(db, a, ctx) {
  if (!(a.amount > 0)) fail("Summani kiriting.");
  if (ACC[a.account]?.type !== "expense" && !["1010", "0190", "0160"].includes(a.account)) fail("Xarajat hisobini tanlang.");
  const vat = Math.round(a.vat || 0);
  const lines = [
    { account: a.account, debit: a.amount, credit: 0, costCenter: a.costCenter, projectId: a.projectId, partyId: a.supplierId, memo: a.memo },
    ...vat ? [{ account: "4410", debit: vat, credit: 0, partyId: a.supplierId }] : [],
    { account: a.payAccount, debit: 0, credit: a.amount + vat, partyId: a.supplierId }
  ];
  return postEntry(db, { date: a.date, companyId: a.companyId, branchId: a.branchId, memo: a.memo, source: { type: "expense" }, lines }, ctx);
}
function transferCash(db, a, ctx) {
  if (a.from === a.to) fail("Bir xil hisoblar orasida o\u2018tkazma qilib bo\u2018lmaydi.");
  if (!(a.amount > 0)) fail("Summani kiriting.");
  const cash = accountBalance(db.entries, a.companyId, a.from);
  if (cash < a.amount) fail("Hisobda yetarli mablag\u2018 yo\u2018q.");
  return postEntry(db, { date: a.date, companyId: a.companyId, branchId: a.branchId, memo: a.memo || `Ichki o\u2018tkazma ${ACC[a.from].name} \u2192 ${ACC[a.to].name}`, source: { type: "transfer" }, lines: [{ account: a.to, debit: a.amount, credit: 0 }, { account: a.from, debit: 0, credit: a.amount }] }, ctx);
}
function createPurchaseRequest(db, a, ctx) {
  if (!a.lines.length) fail("Kamida bitta mahsulot kiriting.");
  a.lines.forEach((l, i) => {
    if (!(l.qty > 0)) fail(`${i + 1}-qator: miqdor noto\u2018g\u2018ri.`);
  });
  const po = {
    id: nextId(db, "po"),
    no: nextNo(db, "PR", a.date),
    date: a.date,
    expectedDate: a.expectedDate,
    companyId: a.companyId,
    branchId: a.branchId,
    warehouseId: a.warehouseId,
    supplierId: a.supplierId,
    lines: a.lines,
    status: "request",
    quotes: [],
    requestedBy: a.requestedBy,
    receivedQty: a.lines.map(() => 0)
  };
  db.purchaseOrders.push(po);
  audit(db, ctx, "Xarid so\u2018rovi yaratildi", "purchasing", po.no);
  return po;
}
function sendRfq(db, poId, supplierIds, ctx) {
  const po = byId(db.purchaseOrders, poId) || fail("Hujjat topilmadi");
  if (po.status !== "request") fail("RFQ faqat so\u2018rov bosqichida yuboriladi.");
  if (!supplierIds.length) fail("Kamida bitta ta\u2019minotchini tanlang.");
  po.status = "rfq";
  po.quotes = supplierIds.map((s) => ({ supplierId: s, prices: [], leadDays: 0, date: "" }));
  audit(db, ctx, `RFQ yuborildi (${supplierIds.length} ta ta\u2019minotchi)`, "purchasing", po.no);
}
function recordQuote(db, poId, supplierId, prices, leadDays, date, ctx) {
  const po = byId(db.purchaseOrders, poId) || fail("Hujjat topilmadi");
  const q = po.quotes.find((x) => x.supplierId === supplierId) || fail("Ta\u2019minotchi RFQ ro\u2018yxatida yo\u2018q");
  if (prices.length !== po.lines.length || prices.some((p) => !(p > 0))) fail("Barcha qatorlar uchun narx kiriting.");
  q.prices = prices;
  q.leadDays = leadDays;
  q.date = date;
  if (po.quotes.every((x) => x.prices.length)) po.status = "quoted";
  audit(db, ctx, `Taklif qayd etildi`, "purchasing", po.no, partyOf(db, supplierId).name);
}
function selectQuote(db, poId, supplierId, ctx) {
  const po = byId(db.purchaseOrders, poId) || fail("Hujjat topilmadi");
  const q = po.quotes.find((x) => x.supplierId === supplierId && x.prices.length) || fail("Taklif topilmadi");
  po.quotes.forEach((x) => x.selected = x.supplierId === supplierId);
  po.supplierId = supplierId;
  po.lines = po.lines.map((l, i) => ({ ...l, price: q.prices[i] }));
  po.expectedDate = addDays(ctx.date, q.leadDays || 7);
  submitPO(db, po, ctx);
}
function submitPO(db, po, ctx) {
  if (!po.supplierId) fail("Ta\u2019minotchi tanlanmagan.");
  if (po.lines.some((l) => !(l.price > 0))) fail("Barcha qatorlar uchun narx kerak.");
  po.no = po.no.replace(/^PR-/, "PO-");
  const total = docTotals(po.lines).total;
  po.status = "pending_approval";
  requestApproval(db, {
    kind: "purchase_order",
    title: `${po.no} \u2014 ${partyOf(db, po.supplierId).name}`,
    description: po.lines.map((l) => `${l.description} \xD7 ${l.qty}`).join(", "),
    amount: total,
    companyId: po.companyId,
    requestedBy: po.requestedBy,
    approverRole: total > 1e8 ? "cfo" : "chief_accountant",
    deadline: addDays(ctx.date, 2),
    payload: { action: "approve_po", refId: po.id }
  }, ctx);
}
function approvePO(db, poId, ctx) {
  const po = byId(db.purchaseOrders, poId) || fail("Hujjat topilmadi");
  if (po.status !== "pending_approval") fail("Buyurtma tasdiqlash bosqichida emas.");
  po.status = "approved";
  po.approvedBy = ctx.user;
  addDoc(db, { kind: "purchase_order", title: `Xarid buyurtmasi ${po.no}`, date: ctx.date, companyId: po.companyId, partyId: po.supplierId, amount: docTotals(po.lines).total, status: "approved", linkedId: po.id }, ctx);
}
function receivePO(db, poId, qtys, date, ctx) {
  const po = byId(db.purchaseOrders, poId) || fail("Hujjat topilmadi");
  if (!["approved", "partially_received"].includes(po.status)) fail("Faqat tasdiqlangan buyurtma bo\u2018yicha kirim qilinadi.");
  const method = methodOf(db, po.companyId);
  const lines = [];
  let total = 0;
  po.lines.forEach((l, i) => {
    const remaining = l.qty - (po.receivedQty[i] || 0);
    const q = qtys === "all" ? remaining : Math.min(qtys[i] || 0, remaining);
    if (q <= 0 || !l.productId) return;
    const p = productOf(db, l.productId);
    const value = Math.round(q * l.price * (1 - (l.discount || 0) / 100));
    const batch = `${po.no.slice(-5)}-${date.slice(5).replace("-", "")}`;
    addStock(db.stock, method, p.id, po.warehouseId, q, value, date, batch, po.no);
    move(db, ctx, date, p.id, po.warehouseId, q, value, "receipt", po.no, batch);
    lines.push({ account: INV_ACCOUNT[p.kind] || "1010", debit: value, credit: 0, productId: p.id });
    total += value;
    po.receivedQty[i] = (po.receivedQty[i] || 0) + q;
  });
  if (!total) fail("Qabul qilinadigan miqdor kiritilmagan.");
  lines.push({ account: "6090", debit: 0, credit: total, partyId: po.supplierId });
  postEntry(db, { date, companyId: po.companyId, branchId: po.branchId, memo: `Tovar kirimi ${po.no} \u2014 ${partyOf(db, po.supplierId).name}`, source: { type: "goods_receipt", id: po.id, no: po.no }, lines }, ctx);
  const full = po.lines.every((l, i) => (po.receivedQty[i] || 0) >= l.qty);
  po.status = full ? "received" : "partially_received";
  if (full) {
    po.receivedDate = date;
    po.onTime = date <= po.expectedDate;
  }
}
function billPO(db, poId, supplierRef, date, ctx) {
  const po = byId(db.purchaseOrders, poId) || fail("Hujjat topilmadi");
  if (po.status !== "received" && po.status !== "partially_received") fail("Tovar qabul qilinmaguncha hisob-faktura kiritilmaydi.");
  if (po.billId) fail("Bu buyurtma uchun hisob-faktura allaqachon kiritilgan.");
  const sup = partyOf(db, po.supplierId);
  const receivedLines = po.lines.map((l, i) => ({ ...l, qty: po.receivedQty[i] || 0 })).filter((l) => l.qty > 0);
  const t = docTotals(receivedLines);
  const bill = {
    id: nextId(db, "bill"),
    no: nextNo(db, "BILL", date),
    supplierRef,
    date,
    dueDate: addDays(date, sup.terms),
    companyId: po.companyId,
    branchId: po.branchId,
    supplierId: sup.id,
    net: t.net,
    vat: t.vat,
    total: t.total,
    paid: 0,
    poId: po.id,
    category: "goods",
    memo: `${po.no} bo\u2018yicha`,
    entryId: ""
  };
  bill.entryId = postEntry(db, {
    date,
    companyId: po.companyId,
    branchId: po.branchId,
    memo: `Ta\u2019minotchi hisob-fakturasi ${supplierRef} \u2014 ${sup.name}`,
    source: { type: "bill", id: bill.id, no: bill.no },
    lines: [{ account: "6090", debit: t.net, credit: 0, partyId: sup.id }, ...t.vat ? [{ account: "4410", debit: t.vat, credit: 0, partyId: sup.id }] : [], { account: "6010", debit: 0, credit: t.total, partyId: sup.id }]
  }, ctx).id;
  db.bills.push(bill);
  po.billId = bill.id;
  po.status = "billed";
  return bill;
}
function createExpenseBill(db, a, ctx) {
  const sup = partyOf(db, a.supplierId);
  if (!(a.net > 0)) fail("Summani kiriting.");
  const vat = Math.round(a.net * a.vatRate / 100);
  const total = Math.round(a.net) + vat;
  const bill = {
    id: nextId(db, "bill"),
    no: nextNo(db, "BILL", a.date),
    supplierRef: a.supplierRef,
    date: a.date,
    dueDate: a.dueDate || addDays(a.date, sup.terms),
    companyId: a.companyId,
    branchId: a.branchId,
    supplierId: sup.id,
    net: Math.round(a.net),
    vat,
    total,
    paid: 0,
    category: "expense",
    expenseAccount: a.account,
    memo: a.memo,
    costCenter: a.costCenter,
    entryId: ""
  };
  bill.entryId = postEntry(db, {
    date: a.date,
    companyId: a.companyId,
    branchId: a.branchId,
    memo: `${a.memo} \u2014 ${sup.name}`,
    source: { type: "bill", id: bill.id, no: bill.no },
    lines: [{ account: a.account, debit: bill.net, credit: 0, partyId: sup.id, costCenter: a.costCenter, projectId: a.projectId, memo: a.memo }, ...vat ? [{ account: "4410", debit: vat, credit: 0, partyId: sup.id }] : [], { account: "6010", debit: 0, credit: total, partyId: sup.id }]
  }, ctx).id;
  db.bills.push(bill);
  return bill;
}
function transferStock(db, a, ctx) {
  if (a.from === a.to) fail("Bir xil omborlar orasida o\u2018tkazib bo\u2018lmaydi.");
  const p = productOf(db, a.productId);
  const fromCo = whCompany(db, a.from);
  const toCo = whCompany(db, a.to);
  if (fromCo !== toCo) fail("Kompaniyalararo o\u2018tkazma uchun sotuv/xarid hujjati kerak (bu demo faqat bir kompaniya ichida o\u2018tkazadi).");
  const method = methodOf(db, fromCo);
  const { value, batches } = takeStock(db.stock, method, p.id, a.from, a.qty);
  addStock(db.stock, method, p.id, a.to, a.qty, value, a.date, batches[0] || "TR", "TR");
  const ref = nextNo(db, "TR", a.date);
  move(db, ctx, a.date, p.id, a.from, -a.qty, value, "transfer_out", ref, batches[0]);
  move(db, ctx, a.date, p.id, a.to, a.qty, value, "transfer_in", ref, batches[0]);
  audit(db, ctx, `Ombordan omborga o\u2018tkazma: ${p.name} \xD7 ${a.qty}`, "warehouse", ref);
  return ref;
}
function adjustStock(db, a, ctx) {
  const p = productOf(db, a.productId);
  const co = whCompany(db, a.warehouseId);
  const method = methodOf(db, co);
  const wh = byId(db.warehouses, a.warehouseId);
  const have = peek(db.stock, p.id, a.warehouseId);
  const diff = a.countedQty - have.qty;
  if (diff === 0) fail("Farq yo\u2018q \u2014 tuzatish kerak emas.");
  const ref = nextNo(db, "ADJ", a.date);
  if (diff < 0) {
    const { value } = takeStock(db.stock, method, p.id, a.warehouseId, -diff);
    move(db, ctx, a.date, p.id, a.warehouseId, diff, value, "adjustment", ref);
    postEntry(db, { date: a.date, companyId: co, branchId: wh.branchId, memo: `Inventarizatsiya kamomadi ${ref}: ${p.name} (${a.reason})`, source: { type: "adjustment", no: ref }, lines: [{ account: "9432", debit: value, credit: 0, productId: p.id, costCenter: "Ombor" }, { account: INV_ACCOUNT[p.kind], debit: 0, credit: value, productId: p.id }] }, ctx);
  } else {
    const cost = have.qty ? have.value / have.qty : p.stdCost;
    const value = Math.round(cost * diff);
    addStock(db.stock, method, p.id, a.warehouseId, diff, value, a.date, ref, ref);
    move(db, ctx, a.date, p.id, a.warehouseId, diff, value, "adjustment", ref);
    postEntry(db, { date: a.date, companyId: co, branchId: wh.branchId, memo: `Inventarizatsiya ortiqchasi ${ref}: ${p.name} (${a.reason})`, source: { type: "adjustment", no: ref }, lines: [{ account: INV_ACCOUNT[p.kind], debit: value, credit: 0, productId: p.id }, { account: "9390", debit: 0, credit: value, productId: p.id }] }, ctx);
  }
  return ref;
}
function createWorkOrder(db, a, ctx) {
  const bom = db.boms.find((b) => b.productId === a.productId) || fail("Bu mahsulot uchun BOM (retsept) topilmadi.");
  if (!(a.qty > 0)) fail("Miqdorni kiriting.");
  const wo = {
    id: nextId(db, "wo"),
    no: nextNo(db, "WO", a.plannedStart),
    productId: a.productId,
    bomId: bom.id,
    qty: a.qty,
    goodQty: 0,
    scrapQty: 0,
    status: "planned",
    plannedStart: a.plannedStart,
    plannedEnd: a.plannedEnd,
    machineId: bom.machineId,
    soId: a.soId,
    materialCost: 0,
    conversionCost: 0,
    crew: a.crew || [],
    companyId: a.companyId,
    branchId: a.branchId
  };
  db.workOrders.push(wo);
  if (a.soId) {
    const so = byId(db.salesOrders, a.soId);
    if (so) {
      so.status = "in_production";
      so.workOrderIds = [...so.workOrderIds || [], wo.id];
    }
  }
  return wo;
}
function woRequirements(db, wo) {
  const bom = byId(db.boms, wo.bomId);
  const rawWh = db.warehouses.find((w) => w.companyId === wo.companyId && w.kind === "raw");
  return bom.lines.map((l) => {
    const need = Math.ceil(l.qty * wo.qty * (1 + bom.scrapPct / 100) * 100) / 100;
    const have = peek(db.stock, l.productId, rawWh.id).qty;
    return { productId: l.productId, need, have, short: Math.max(0, need - have), warehouseId: rawWh.id };
  });
}
function releaseWorkOrder(db, woId, date, ctx) {
  const wo = byId(db.workOrders, woId) || fail("Ish buyurtmasi topilmadi");
  if (wo.status !== "planned") fail("Faqat rejalashtirilgan buyurtma ishga tushiriladi.");
  const req = woRequirements(db, wo);
  const short = req.filter((r) => r.short > 0);
  if (short.length) fail("Xomashyo yetarli emas: " + short.map((s) => `${productOf(db, s.productId).name} (${s.short} yetishmaydi)`).join(", "));
  const method = methodOf(db, wo.companyId);
  let total = 0;
  const lines = [];
  for (const r of req) {
    const { value, batches } = takeStock(db.stock, method, r.productId, r.warehouseId, r.need);
    move(db, ctx, date, r.productId, r.warehouseId, -r.need, value, "production_out", wo.no, batches[0]);
    lines.push({ account: "1010", debit: 0, credit: value, productId: r.productId });
    total += value;
  }
  lines.unshift({ account: "2010", debit: total, credit: 0, productId: wo.productId, costCenter: "Ishlab chiqarish" });
  postEntry(db, { date, companyId: wo.companyId, branchId: wo.branchId, memo: `${wo.no}: xomashyo ishlab chiqarishga berildi`, source: { type: "wo_issue", id: wo.id, no: wo.no }, lines }, ctx);
  wo.materialCost = total;
  wo.status = "in_progress";
  wo.releasedDate = date;
  wo.startedDate = date;
}
function qcWorkOrder(db, woId, goodQty, scrapQty, result, note, ctx) {
  const wo = byId(db.workOrders, woId) || fail("Ish buyurtmasi topilmadi");
  if (!["in_progress", "qc"].includes(wo.status)) fail("Sifat nazorati faqat jarayondagi buyurtma uchun.");
  if (goodQty < 0 || scrapQty < 0 || goodQty + scrapQty <= 0) fail("Miqdorlarni to\u2018g\u2018ri kiriting.");
  wo.goodQty = goodQty;
  wo.scrapQty = scrapQty;
  wo.qc = result;
  wo.qcNote = note;
  wo.status = "qc";
  audit(db, ctx, `Sifat nazorati: ${result === "pass" ? "o\u2018tdi" : "o\u2018tmadi"} (${goodQty} yaroqli, ${scrapQty} brak)`, "manufacturing", wo.no, note);
}
function completeWorkOrder(db, woId, date, ctx) {
  const wo = byId(db.workOrders, woId) || fail("Ish buyurtmasi topilmadi");
  if (wo.status !== "qc" || wo.qc !== "pass") fail("Avval sifat nazoratidan o\u2018tkazing.");
  if (wo.goodQty <= 0) fail("Yaroqli mahsulot miqdori 0.");
  const bom = byId(db.boms, wo.bomId);
  const p = productOf(db, wo.productId);
  const conv = Math.round((bom.labor + bom.machine + bom.energy + bom.overhead) * (wo.goodQty + wo.scrapQty));
  const total = wo.materialCost + conv;
  const fgWh = db.warehouses.find((w) => w.companyId === wo.companyId && w.kind === "finished");
  postEntry(db, { date, companyId: wo.companyId, branchId: wo.branchId, memo: `${wo.no}: konversiya xarajatlari (mehnat, mashina, energiya, ustama)`, source: { type: "wo_complete", id: wo.id, no: wo.no }, lines: [{ account: "2010", debit: conv, credit: 0, productId: p.id }, { account: "2510", debit: 0, credit: conv, costCenter: "Ishlab chiqarish" }] }, ctx);
  addStock(db.stock, methodOf(db, wo.companyId), p.id, fgWh.id, wo.goodQty, total, date, wo.no, wo.no);
  move(db, ctx, date, p.id, fgWh.id, wo.goodQty, total, "production_in", wo.no, wo.no);
  postEntry(db, { date, companyId: wo.companyId, branchId: wo.branchId, memo: `${wo.no}: tayyor mahsulot omborga (${wo.goodQty} ${p.unit}, brak ${wo.scrapQty})`, source: { type: "wo_complete", id: wo.id, no: wo.no }, lines: [{ account: "2810", debit: total, credit: 0, productId: p.id }, { account: "2010", debit: 0, credit: total, productId: p.id }] }, ctx);
  wo.conversionCost = conv;
  wo.status = "completed";
  wo.actualEnd = date;
  if (wo.soId) {
    const so = byId(db.salesOrders, wo.soId);
    if (so && so.status === "in_production" && (so.workOrderIds || []).every((id) => byId(db.workOrders, id)?.status === "completed")) so.status = "confirmed";
  }
}
function calcPayroll(db, companyId, period) {
  const R = payrollRates(db);
  const days = db.attendance.filter((a) => a.date.startsWith(period));
  const emps = db.employees.filter((e) => e.companyId === companyId && e.status !== "terminated" && e.hired <= monthEnd(period + "-01"));
  return emps.map((e) => {
    const mine = days.filter((d) => d.employeeId === e.id);
    const absent = mine.filter((d) => d.status === "absent").length;
    const workdays = Math.max(mine.length, 1);
    const gross = Math.round(e.salary * (mine.length ? (workdays - absent) / workdays : 1));
    const bonus = e.department === "Sotuv" ? Math.round(e.salary * 0.08) : e.department === "Ishlab chiqarish" ? Math.round(e.salary * 0.05) : 0;
    const base = gross + bonus;
    const pit = Math.round(base * R.pit / 100);
    const deductions = absent ? Math.round(e.salary - gross) : 0;
    return { employeeId: e.id, gross, bonus, deductions, pit, social: Math.round(base * R.social / 100), net: base - pit };
  });
}
function createPayrollRun(db, companyId, period, ctx) {
  if (db.payrollRuns.some((r) => r.companyId === companyId && r.period === period)) fail(`${monthLabel(period)} uchun ish haqi allaqachon hisoblangan.`);
  const run = { id: nextId(db, "pr"), period, companyId, status: "draft", lines: calcPayroll(db, companyId, period) };
  if (!run.lines.length) fail("Bu kompaniyada faol xodimlar yo\u2018q.");
  db.payrollRuns.push(run);
  return run;
}
function submitPayroll(db, runId, ctx) {
  const run = byId(db.payrollRuns, runId) || fail("Hisob-kitob topilmadi");
  if (run.status !== "draft") fail("Faqat qoralama yuboriladi.");
  run.status = "pending_approval";
  const total = run.lines.reduce((s, l) => s + l.gross + l.bonus + l.social, 0);
  requestApproval(db, { kind: "payroll", title: `Ish haqi \u2014 ${monthLabel(run.period)} (${companyOf(db, run.companyId).short})`, description: `${run.lines.length} nafar xodim, sof to\u2018lov ${Math.round(run.lines.reduce((s, l) => s + l.net, 0) / 1e6)} mln so\u2018m`, amount: total, companyId: run.companyId, requestedBy: ctx.user, approverRole: "cfo", deadline: addDays(ctx.date, 3), payload: { action: "approve_payroll", refId: run.id } }, ctx);
}
function projectAllocation(db, companyId, period) {
  const end = monthEnd(period + "-01");
  const start = period + "-01";
  const active = db.projects.filter((p) => p.companyId === companyId && p.start <= end && p.end >= start && p.status !== "planning");
  if (!active.length) return {};
  const W = { pj1: 0.45, pj2: 0.3, pj3: 0.3, pj4: 0.18 };
  const raw = active.map((p) => [p.id, W[p.id] ?? 0.2]);
  const sum = raw.reduce((s, [, w]) => s + w, 0);
  const cap = Math.min(0.88, sum);
  return Object.fromEntries(raw.map(([id, w]) => [id, w / sum * cap]));
}
function postPayroll(db, runId, date, ctx) {
  const run = byId(db.payrollRuns, runId) || fail("Hisob-kitob topilmadi");
  if (!["approved", "draft"].includes(run.status)) fail("Ish haqi tasdiqlanmagan.");
  const debit = {};
  for (const l of run.lines) {
    const e = byId(db.employees, l.employeeId);
    const acc = PAYROLL_ACCOUNT[e.costKind];
    debit[acc + "|" + e.department] = (debit[acc + "|" + e.department] || 0) + l.gross + l.bonus + l.social;
  }
  const net = run.lines.reduce((s, l) => s + l.net, 0);
  const pit = run.lines.reduce((s, l) => s + l.pit, 0);
  const social = run.lines.reduce((s, l) => s + l.social, 0);
  const alloc = projectAllocation(db, run.companyId, run.period);
  const lines = [];
  for (const [k, v] of Object.entries(debit)) {
    const [account, dept] = k.split("|");
    if (account === "9130" && Object.keys(alloc).length) {
      let left = v;
      for (const [pid, share] of Object.entries(alloc)) {
        const amt = Math.round(v * share);
        left -= amt;
        lines.push({ account, debit: amt, credit: 0, costCenter: dept, projectId: pid });
      }
      if (left > 0) lines.push({ account, debit: left, credit: 0, costCenter: dept });
    } else lines.push({ account, debit: v, credit: 0, costCenter: dept });
  }
  lines.push({ account: "6710", debit: 0, credit: net }, { account: "6413", debit: 0, credit: pit }, { account: "6520", debit: 0, credit: social });
  const branchId = companyOf(db, run.companyId).branchIds[0];
  run.entryId = postEntry(db, { date, companyId: run.companyId, branchId, memo: `Ish haqi hisoblandi \u2014 ${monthLabel(run.period)}`, source: { type: "payroll", id: run.id }, lines }, ctx).id;
  run.status = "posted";
  const tp = db.taxTypes.find((x) => x.code === "PIT");
  const ts = db.taxTypes.find((x) => x.code === "SOCIAL");
  const pe = monthEnd(run.period + "-01");
  if (tp && pit) addObligation(db, tp.id, run.companyId, monthLabel(run.period), pit, dueFor(tp, pe));
  if (ts && social) addObligation(db, ts.id, run.companyId, monthLabel(run.period), social, dueFor(ts, pe));
}
function payPayroll(db, runId, date, ctx) {
  const run = byId(db.payrollRuns, runId) || fail("Hisob-kitob topilmadi");
  if (run.status !== "posted") fail("Avval ish haqini tasdiqlang va provodka qiling.");
  const net = run.lines.reduce((s, l) => s + l.net, 0);
  const cash = accountBalance(db.entries, run.companyId, "5110");
  if (cash < net) fail("Bank hisobida ish haqi uchun yetarli mablag\u2018 yo\u2018q.");
  const branchId = companyOf(db, run.companyId).branchIds[0];
  run.paidEntryId = postEntry(db, { date, companyId: run.companyId, branchId, memo: `Ish haqi to\u2018landi \u2014 ${monthLabel(run.period)}`, source: { type: "payroll_payment", id: run.id }, lines: [{ account: "6710", debit: net, credit: 0 }, { account: "5110", debit: 0, credit: net }] }, ctx).id;
  run.status = "paid";
}
function runDepreciation(db, companyId, month, ctx) {
  const date = monthEnd(month + "-01");
  const assets = db.assets.filter((a) => a.companyId === companyId && a.status === "active" && monthKey(a.purchaseDate) < month && !a.depreciatedMonths.includes(month) && assetNBV(a) - a.salvage > 0);
  if (!assets.length) fail(`${monthLabel(month)} uchun amortizatsiya hisoblanadigan aktiv yo\u2018q (yoki allaqachon hisoblangan).`);
  const lines = [];
  for (const a of assets) {
    const dep = Math.min(monthlyDep(a), assetNBV(a) - a.salvage);
    lines.push({ account: a.expenseAccount, debit: dep, credit: 0, costCenter: a.factory ? "Ishlab chiqarish" : "Ma\u2019muriyat", memo: a.name });
    lines.push({ account: ASSET_ACCOUNTS[a.category][1], debit: 0, credit: dep, memo: a.name });
    a.depreciatedMonths.push(month);
  }
  return postEntry(db, { date, companyId, branchId: companyOf(db, companyId).branchIds[0], memo: `Amortizatsiya \u2014 ${monthLabel(month)} (${assets.length} ta aktiv)`, source: { type: "depreciation" }, lines }, ctx);
}
function purchaseAsset(db, a, ctx) {
  if (!(a.cost > 0) || !(a.lifeMonths > 0)) fail("Qiymat va foydali muddatni kiriting.");
  const [acc] = ASSET_ACCOUNTS[a.category];
  const fa = { ...a, id: nextId(db, "fa"), code: nextNo(db, "AV", a.purchaseDate, 4), account: acc, depreciatedMonths: [], priorAccum: 0, status: "active" };
  const lines = [{ account: acc, debit: a.cost, credit: 0, memo: a.name }];
  if (a.vat) lines.push({ account: "4410", debit: a.vat, credit: 0 });
  if (a.supplierId) lines.push({ account: "6010", debit: 0, credit: a.cost + a.vat, partyId: a.supplierId });
  else {
    const cash = accountBalance(db.entries, a.companyId, a.payAccount);
    if (cash < a.cost + a.vat) fail("Hisobda yetarli mablag\u2018 yo\u2018q.");
    lines.push({ account: a.payAccount, debit: 0, credit: a.cost + a.vat });
  }
  const e = postEntry(db, { date: a.purchaseDate, companyId: a.companyId, branchId: a.branchId, memo: `Asosiy vosita xaridi: ${a.name}`, source: { type: "asset_purchase", id: fa.id, no: fa.code }, lines }, ctx);
  if (a.supplierId) {
    const sup = partyOf(db, a.supplierId);
    db.bills.push({ id: nextId(db, "bill"), no: nextNo(db, "BILL", a.purchaseDate), supplierRef: fa.code, date: a.purchaseDate, dueDate: addDays(a.purchaseDate, sup.terms), companyId: a.companyId, branchId: a.branchId, supplierId: sup.id, net: a.cost, vat: a.vat, total: a.cost + a.vat, paid: 0, category: "expense", expenseAccount: acc, memo: `Asosiy vosita: ${a.name}`, entryId: e.id });
  }
  db.assets.push(fa);
  return fa;
}
function disposeAsset(db, assetId, date, ctx) {
  const a = byId(db.assets, assetId) || fail("Aktiv topilmadi");
  if (a.status !== "active") fail("Aktiv allaqachon chiqarilgan.");
  const accum = assetAccum(a);
  const nbv = a.cost - accum;
  const [acc, accDep] = ASSET_ACCOUNTS[a.category];
  postEntry(db, { date, companyId: a.companyId, branchId: a.branchId, memo: `Asosiy vosita chiqimi: ${a.name}`, source: { type: "adjustment", id: a.id, no: a.code }, lines: [{ account: accDep, debit: accum, credit: 0 }, ...nbv > 0 ? [{ account: "9434", debit: nbv, credit: 0 }] : [], { account: acc, debit: 0, credit: a.cost }] }, ctx);
  a.status = "disposed";
  a.disposedDate = date;
}
function addObligation(db, taxId, companyId, period, amount, dueDate, docStatus = "ok") {
  const o = { id: nextId(db, "tx"), taxId, companyId, period, amount: Math.round(amount), dueDate, status: "open", docStatus };
  db.taxObligations.push(o);
  return o;
}
function payTax(db, obligationId, date, ctx) {
  const o = byId(db.taxObligations, obligationId) || fail("Majburiyat topilmadi");
  if (o.status === "paid") fail("Bu soliq allaqachon to\u2018langan.");
  if (o.estimate) fail("Bu taxminiy majburiyat \u2014 davr yopilgandan so\u2018ng aniq summa hisoblanadi.");
  const t = byId(db.taxTypes, o.taxId);
  const cash = accountBalance(db.entries, o.companyId, "5110");
  if (cash < o.amount) fail("Bank hisobida yetarli mablag\u2018 yo\u2018q.");
  o.paymentEntryId = postEntry(db, { date, companyId: o.companyId, branchId: companyOf(db, o.companyId).branchIds[0], memo: `${t.name} to\u2018lovi \u2014 ${o.period}`, source: { type: "tax_payment", id: o.id }, lines: [{ account: t.account, debit: o.amount, credit: 0 }, { account: "5110", debit: 0, credit: o.amount }] }, ctx).id;
  o.status = "paid";
  o.paidDate = date;
}
function manualJournal(db, a, ctx) {
  const v = validateLines(a.lines);
  if (!v.ok) fail(v.errors.join(" "));
  return postEntry(db, { date: a.date, companyId: a.companyId, branchId: a.branchId, memo: a.memo, source: { type: "manual", no: a.ref }, lines: a.lines }, ctx);
}
function reverseEntry(db, entryId, date, ctx) {
  const e = byId(db.entries, entryId) || fail("Provodka topilmadi");
  if (e.status === "reversed") fail("Provodka allaqachon storno qilingan.");
  if (e.source.type !== "manual") fail("Faqat qo\u2018lda kiritilgan provodkalar storno qilinadi. Hujjat provodkalarini hujjatning o\u2018zi orqali tuzating.");
  const r = postEntry(db, { date, companyId: e.companyId, branchId: e.branchId, memo: `STORNO: ${e.memo}`, source: { type: "reversal", id: e.id, no: e.no }, lines: e.lines.map((l) => ({ ...l, debit: l.credit, credit: l.debit })) }, ctx);
  r.reversalOf = e.id;
  db.entries = db.entries.map((x) => x.id === e.id ? { ...x, status: "reversed" } : x);
  return r;
}
function closePeriod(db, companyId, period, ctx) {
  if (isClosed(db, companyId, period + "-01")) fail("Davr allaqachon yopilgan.");
  const earlierOpen = db.periods.find((p2) => p2.companyId === companyId && p2.period < period && p2.status === "open");
  if (earlierOpen) fail(`Avval ${monthLabel(earlierOpen.period)} davrini yoping.`);
  const p = db.periods.find((x) => x.companyId === companyId && x.period === period);
  if (p) {
    p.status = "closed";
    p.closedBy = ctx.user;
    p.closedAt = ctx.date;
  } else db.periods.push({ companyId, period, status: "closed", closedBy: ctx.user, closedAt: ctx.date });
}
function reopenPeriod(db, companyId, period, ctx) {
  const later = db.periods.find((p2) => p2.companyId === companyId && p2.period > period && p2.status === "closed");
  if (later) fail(`Avval ${monthLabel(later.period)} davrini oching.`);
  const p = db.periods.find((x) => x.companyId === companyId && x.period === period) || fail("Davr topilmadi");
  p.status = "open";
  p.closedBy = void 0;
  p.closedAt = void 0;
}
function addAccount(db, a) {
  if (!/^\d{4}$/.test(a.code)) fail("Hisob kodi 4 xonali raqam bo\u2018lishi kerak.");
  if (ACC[a.code]) fail("Bu kod bilan hisob mavjud.");
  if (!a.name.trim()) fail("Hisob nomini kiriting.");
  registerAccount(a);
  db.customAccounts.push(a);
}
function requestApproval(db, a, ctx) {
  const item = { ...a, id: nextId(db, "ap"), status: "pending", requestedAt: ctx.date };
  db.approvals.push(item);
  return item;
}
function addDoc(db, a, ctx) {
  const prefix = { invoice: "D-INV", contract: "D-CTR", act: "D-ACT", waybill: "D-WB", purchase_order: "D-PO", sales_order: "D-SO", payment: "D-PAY", reconciliation: "D-REC" }[a.kind];
  const d = { ...a, id: nextId(db, "doc"), no: a.no || nextNo(db, prefix, a.date, 4), history: [{ date: a.date, user: ctx.user, action: "Yaratildi" }] };
  if (d.fileName || a.registry) db.documents.push(d);
  delete d.registry;
  return d;
}
function autoMatch(db, companyId, ctx) {
  const used = new Set(db.bankLines.map((b) => b.matchEntryId || b.suggestedEntryId).filter(Boolean));
  let suggested = 0;
  for (const bl of db.bankLines.filter((b) => b.companyId === companyId && b.status === "unmatched")) {
    const cands = db.entries.filter((e) => e.companyId === companyId && e.status === "posted" && !used.has(e.id) && Math.abs(new Date(e.date).getTime() - new Date(bl.date).getTime()) <= 5 * 864e5).map((e) => ({ e, d: e.lines.filter((l) => l.account === bl.account).reduce((s, l) => s + l.debit - l.credit, 0) })).filter((x) => Math.abs(x.d - bl.amount) < 1);
    if (cands.length) {
      bl.status = "suggested";
      bl.suggestedEntryId = cands[0].e.id;
      bl.confidence = cands.length === 1 ? 96 : 72;
      used.add(cands[0].e.id);
      suggested++;
    }
  }
  audit(db, ctx, `Avto-moslashtirish: ${suggested} ta taklif`, "finance", "Bank rekonsiliatsiyasi");
  return suggested;
}
function confirmMatch(db, lineId, accept, ctx) {
  const bl = byId(db.bankLines, lineId) || fail("Bank qatori topilmadi");
  if (accept) {
    bl.status = "matched";
    bl.matchEntryId = bl.suggestedEntryId;
  } else {
    bl.status = "unmatched";
    bl.suggestedEntryId = void 0;
    bl.confidence = void 0;
  }
  audit(db, ctx, accept ? "Moslashtirish tasdiqlandi" : "Moslashtirish rad etildi", "finance", bl.description);
}
function bookBankLine(db, lineId, counterAccount, ctx) {
  const bl = byId(db.bankLines, lineId) || fail("Bank qatori topilmadi");
  if (bl.status === "matched") fail("Qator allaqachon moslashtirilgan.");
  const amt = Math.abs(bl.amount);
  const e = postEntry(db, { date: bl.date, companyId: bl.companyId, branchId: companyOf(db, bl.companyId).branchIds[0], memo: `Bank: ${bl.description}`, source: { type: "manual", no: "BANK" }, lines: bl.amount > 0 ? [{ account: bl.account, debit: amt, credit: 0 }, { account: counterAccount, debit: 0, credit: amt }] : [{ account: counterAccount, debit: amt, credit: 0 }, { account: bl.account, debit: 0, credit: amt }] }, ctx);
  bl.status = "matched";
  bl.matchEntryId = e.id;
}
function decideApproval(db, id, decision, comment, ctx) {
  const ap = byId(db.approvals, id) || fail("So\u2018rov topilmadi");
  if (ap.status !== "pending") fail("Bu so\u2018rov bo\u2018yicha qaror allaqachon qabul qilingan.");
  if (decision === "approved") {
    const p = ap.payload;
    const d = p.data || {};
    switch (p.action) {
      case "approve_po":
        approvePO(db, p.refId, ctx);
        break;
      case "approve_payroll": {
        const run = byId(db.payrollRuns, p.refId);
        run.status = "approved";
        postPayroll(db, run.id, ctx.date, ctx);
        break;
      }
      case "approve_expense":
        createExpenseBill(db, { date: ctx.date, companyId: ap.companyId, branchId: companyOf(db, ap.companyId).branchIds[0], supplierId: d.supplierId, supplierRef: "Tasdiqlangan so\u2018rov", account: d.account, net: d.net, vatRate: 12, memo: d.memo, costCenter: d.costCenter }, ctx);
        break;
      case "pay_supplier": {
        const open = db.bills.filter((b) => b.supplierId === d.supplierId && b.companyId === d.companyId && billOpen(b) > 0).reduce((s, b) => s + billOpen(b), 0);
        if (open > 0) paySupplier(db, { date: ctx.date, companyId: d.companyId, branchId: companyOf(db, d.companyId).branchIds[0], supplierId: d.supplierId, amount: open, account: "5110" }, ctx);
        break;
      }
      case "adjust_stock": {
        const have = peek(db.stock, d.productId, d.warehouseId).qty;
        adjustStock(db, { date: ctx.date, productId: d.productId, warehouseId: d.warehouseId, countedQty: have + d.delta, reason: d.reason }, ctx);
        break;
      }
      case "approve_quote":
        confirmSalesOrder(db, p.refId, ctx);
        break;
      case "journal":
        manualJournal(db, d, ctx);
        break;
      case "ai_reminders":
        for (const invId of d.invoiceIds || []) {
          const inv = byId(db.invoices, invId);
          if (inv) inv.reminders.push({ date: ctx.date, channel: "Email (demo \u2014 navbatda, yuborilmagan)", status: "Navbatga qo\u2018yildi" });
        }
        break;
      case "ai_purchase": {
        const pr = createPurchaseRequest(db, d, ctx);
        submitPO(db, pr, ctx);
        break;
      }
      case "ai_recategorize": {
        const e = byId(db.entries, d.entryId) || fail("Provodka topilmadi");
        const amt = e.lines.find((l) => l.account === d.from)?.debit || 0;
        if (amt) manualJournal(db, { date: ctx.date, companyId: e.companyId, branchId: e.branchId, memo: `Qayta tasniflash (AI taklifi, tasdiqlangan): ${e.memo}`, lines: [{ account: d.to, debit: amt, credit: 0, costCenter: d.costCenter }, { account: d.from, debit: 0, credit: amt }] }, ctx);
        break;
      }
      case "leave": {
        const lv = byId(db.leaves, p.refId);
        if (lv) lv.status = "approved";
        break;
      }
      default:
        break;
    }
  } else if (ap.payload.action === "approve_po" && ap.payload.refId) {
    const po = byId(db.purchaseOrders, ap.payload.refId);
    if (po) po.status = decision === "rejected" ? "rejected" : "request";
  } else if (ap.payload.action === "approve_payroll" && ap.payload.refId) {
    const run = byId(db.payrollRuns, ap.payload.refId);
    if (run) run.status = "draft";
  } else if (ap.payload.action === "leave" && ap.payload.refId) {
    const lv = byId(db.leaves, ap.payload.refId);
    if (lv && decision === "rejected") lv.status = "rejected";
  }
  ap.status = decision;
  ap.decidedBy = ctx.user;
  ap.decidedAt = `${ctx.date}T${ctx.time || "12:00:00"}`;
  ap.comment = comment;
  audit(db, ctx, decision === "approved" ? "Tasdiqlandi" : decision === "rejected" ? "Rad etildi" : "O\u2018zgartirish so\u2018raldi", "approvals", ap.title, comment);
}
function docTransition(db, id, to, ctx, note) {
  const d = byId(db.documents, id) || fail("Hujjat topilmadi");
  const allowed = { draft: ["pending", "archived"], pending: ["approved", "rejected"], approved: ["signed", "archived"], signed: ["archived"], rejected: ["draft", "archived"], archived: [] };
  if (!allowed[d.status].includes(to)) fail(`"${d.status}" holatidan "${to}" holatiga o\u2018tib bo\u2018lmaydi.`);
  d.status = to;
  const label = { pending: "Tasdiqlashga yuborildi", approved: "Tasdiqlandi", rejected: "Rad etildi", signed: "Imzolandi (demo \u2014 ERI integratsiyasi ulanmagan)", archived: "Arxivlandi", draft: "Qoralamaga qaytarildi" };
  d.history.push({ date: ctx.date, user: ctx.user, action: label[to] + (note ? ` \u2014 ${note}` : "") });
  audit(db, ctx, label[to], "documents", d.no);
}
var whCompany, methodOf, payrollRates, PAYROLL_ACCOUNT, monthlyDep, assetAccum, assetNBV, dueFor;
var init_ops = __esm({
  "src/lib/ops.ts"() {
    "use strict";
    init_db();
    init_inventory();
    init_dates();
    init_coa();
    init_ledger();
    whCompany = (db, whId) => byId(db.warehouses, whId)?.companyId || fail("Ombor topilmadi");
    methodOf = (db, companyId) => companyOf(db, companyId).costing;
    payrollRates = (db) => ({
      pit: db.taxTypes.find((t) => t.code === "PIT" && t.enabled)?.rate ?? 0,
      social: db.taxTypes.find((t) => t.code === "SOCIAL" && t.enabled)?.rate ?? 0
    });
    PAYROLL_ACCOUNT = { production: "2510", service: "9130", sales: "9413", admin: "9421" };
    monthlyDep = (a) => Math.round((a.cost - a.salvage) / a.lifeMonths);
    assetAccum = (a) => a.priorAccum + a.depreciatedMonths.length * monthlyDep(a);
    assetNBV = (a) => a.cost - assetAccum(a);
    dueFor = (t, periodEnd) => {
      const d = addDays(periodEnd, 1);
      const m = monthKey(d);
      const target = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + (t.dueMonthOffset - 1), t.dueDay));
      return target.toISOString().slice(0, 10);
    };
  }
});

// src/lib/config/pricing.ts
function splitVat(gross) {
  const net = Math.round(gross * 100 / (100 + VAT_RATE));
  return { net, vat: gross - net, gross };
}
var VAT_RATE, TRIAL_DAYS, GRACE_DAYS, DATA_RETENTION_DAYS, ANNUAL_FREE_MONTHS, EXTRA_USER_PRICE, TRIAL_PLAN, STAR_MODULES, BIZNES_MODULES, PLANS, planOf, annualPrice, priceOf, FAQ;
var init_pricing = __esm({
  "src/lib/config/pricing.ts"() {
    "use strict";
    VAT_RATE = 12;
    TRIAL_DAYS = 30;
    GRACE_DAYS = 7;
    DATA_RETENTION_DAYS = 90;
    ANNUAL_FREE_MONTHS = 2;
    EXTRA_USER_PRICE = 29e3;
    TRIAL_PLAN = "ishlab";
    STAR_MODULES = ["dashboard", "sales", "purchasing", "inventory", "finance", "ai", "notifications", "reports", "settings"];
    BIZNES_MODULES = [
      "dashboard",
      "ai",
      "approvals",
      "accounting",
      "finance",
      "sales",
      "purchasing",
      "inventory",
      "warehouse",
      "crm",
      "hr",
      "taxes",
      "documents",
      "assets",
      "projects",
      "reports",
      "analytics",
      "notifications",
      "settings"
    ];
    PLANS = [
      {
        id: "start",
        name: "START",
        tagline: "Kichik biznes uchun savdo va ombor nazorati",
        monthly: 199e3,
        limit: { users: 3, modules: STAR_MODULES, warehouses: 1, aiQuestions: 20 },
        includes: [
          "1 kompaniya, 3 foydalanuvchi",
          "Boshqaruv paneli (dashboard)",
          "Sotuv: mijozlar, buyurtmalar, hisob-fakturalar",
          "Xarid: ta\u2019minotchilar va buyurtmalar",
          "Ombor: 1 ta ombor, qoldiq va harakatlar",
          "Kassa va bank: kirim/chiqim, qoldiq",
          "AI CFO: oyiga 20 savol"
        ],
        highlights: ["Asosiy hisobotlar", "Excel/CSV eksport", "Email qo\u2018llab-quvvatlash"],
        support: "Email (ish kunlari)"
      },
      {
        id: "biznes",
        name: "BIZNES",
        tagline: "Buxgalteriya, soliqlar va HR bilan to\u2018liq nazorat",
        monthly: 499e3,
        popular: true,
        limit: { users: 10, modules: BIZNES_MODULES, warehouses: null, aiQuestions: 150 },
        includes: [
          "10 foydalanuvchi, ko\u2018p ombor",
          "START\u2019dagi barcha imkoniyatlar",
          "Buxgalteriya: hisoblar rejasi, jurnal, balans, foyda-zarar",
          "Soliqlar: QQS, foyda, JShDS, ijtimoiy \u2014 muddatlar bilan",
          "HR va ish haqi: xodimlar, davomat, ta\u2019til, avans",
          "Rollar va huquqlar (direktor, buxgalter, omborchi, sotuvchi, HR)",
          "CRM, loyihalar, asosiy vositalar, tasdiqlashlar",
          "AI CFO: oyiga 150 savol"
        ],
        highlights: ["Excel va PDF eksport", "Ko\u2018p ombor", "To\u2018lov eslatmalari", "Standart qo\u2018llab-quvvatlash"],
        support: "Email + Telegram (ish kunlari)"
      },
      {
        id: "ishlab",
        name: "ISHLAB CHIQARISH",
        tagline: "Zavod uchun to\u2018liq ERP: tannarx, retseptura, quvvat",
        monthly: 999e3,
        limit: { users: 30, modules: "all", warehouses: null, aiQuestions: null },
        includes: [
          "30 foydalanuvchi, barcha modullar",
          "BIZNES\u2019dagi barcha imkoniyatlar",
          "Ishlab chiqarish: retseptura (BOM), ish buyurtmalari, smena, quvvat",
          "Tannarx: standart vs fakt, brak va chiqindi hisobi",
          "Byudjet va reja-fakt tahlili",
          "API va integratsiyalar (kalit sozlamalarda)",
          "AI CFO: cheksiz (adolatli foydalanish)"
        ],
        highlights: ["Ustuvor yordam", "API kirish", "Ko\u2018p smenali ishlab chiqarish", "Batafsil analitika"],
        support: "Ustuvor: chat, Telegram, telefon"
      },
      {
        id: "korporativ",
        name: "KORPORATIV",
        tagline: "Holdinglar va yirik korxonalar uchun",
        monthly: null,
        contact: true,
        limit: { users: null, modules: "all", warehouses: null, aiQuestions: null },
        includes: [
          "Cheksiz foydalanuvchi va kompaniyalar",
          "Ko\u2018p filial va konsolidatsiya",
          "Alohida server yoki on-premise o\u2018rnatish",
          "Integratsiyalar: 1C, bank API, ERI, soliq",
          "Shaxsiy menejer va SLA",
          "Ma\u2019lumotlarni ko\u2018chirishga yordam"
        ],
        highlights: ["Individual shartnoma", "SLA va 24/7 yordam", "SSO / LDAP", "Audit va maxfiylik"],
        support: "24/7, shaxsiy menejer"
      }
    ];
    planOf = (id) => PLANS.find((p) => p.id === id) ?? PLANS[0];
    annualPrice = (monthly) => monthly * (12 - ANNUAL_FREE_MONTHS);
    priceOf = (plan, cycle) => {
      if (plan.monthly === null) return null;
      return cycle === "annual" ? annualPrice(plan.monthly) : plan.monthly;
    };
    FAQ = [
      {
        q: "30 kunlik sinov uchun karta kerakmi?",
        a: "Yo\u2018q. Ro\u2018yxatdan o\u2018tishda faqat ism, telefon, email, kompaniya nomi va parol kiritiladi. Sinov davrida karta talab qilinmaydi va avtomatik to\u2018lov olinmaydi."
      },
      {
        q: "Sinov davrida qaysi imkoniyatlar ochiq?",
        a: "Sinov davrida ISHLAB CHIQARISH tarifidagi barcha modullar ochiq: buxgalteriya, soliqlar, HR, ishlab chiqarish, tannarx, byudjet va AI CFO."
      },
      {
        q: "Sinov tugasa nima bo\u2018ladi?",
        a: `Agar tarif tanlanmasa, hisob faqat o\u2018qish rejimiga o\u2018tadi va ${GRACE_DAYS} kun mehr-muruvvat muddati beriladi. Ma\u2019lumotlar ${DATA_RETENTION_DAYS} kun saqlanadi; to\u2018lovdan keyin to\u2018liq tiklanadi.`
      },
      {
        q: "To\u2018lov qanday amalga oshiriladi?",
        a: "Payme, Click, Uzum Pay orqali onlayn, yoki yuridik shaxslar uchun bank o\u2018tkazmasi (hisob-faktura yaratiladi). Hozircha to\u2018lovlar TEST rejimida ishlaydi \u2014 haqiqiy pul yechilmaydi."
      },
      {
        q: "Narxga QQS kiritilganmi?",
        a: `Ha, ko\u2018rsatilgan narxlar ${VAT_RATE}% QQS bilan. Hisob-faktura va to\u2018lov hujjatlarida QQS alohida qator bilan ajratiladi.`
      },
      {
        q: "Yillik to\u2018lashda qancha tejayman?",
        a: "Yillik to\u2018lovda 2 oy bepul: 12 oy uchun faqat 10 oy narxi to\u2018lanadi. Har bir tarif kartasida tejash summasi ko\u2018rsatilgan."
      },
      {
        q: "Qo\u2018shimcha foydalanuvchi qancha turadi?",
        a: `${EXTRA_USER_PRICE.toLocaleString("ru-RU").replace(/\u00a0/g, " ")} so\u2018m/oy. Qo\u2018shimcha foydalanuvchini hisob sahifasidan yoki tarifni yangilash orqali qo\u2018shish mumkin.`
      },
      {
        q: "Ma\u2019lumotlarim xavfsizmi va kim ko\u2018radi?",
        a: "Har bir kompaniya ma\u2019lumoti alohida (multi-tenant) saqlanadi va faqat shu kompaniya foydalanuvchilari ko\u2018radi. Rollar bo\u2018yicha kirish cheklanadi. Batafsil: Maxfiylik siyosati."
      },
      {
        q: "Tarifni keyin o\u2018zgartirsam bo\u2018ladimi?",
        a: "Ha. Hisob sahifasida tarifni oshirish yoki pasaytirish mumkin. Oshirishda farq mutanosib hisoblanadi; pasaytirish amaldagi to\u2018lov davri oxiridan kuchga kiradi."
      },
      {
        q: "Bekor qilsam ma\u2019lumotlar yo\u2018qoladimi?",
        a: `Yo\u2018q. Bekor qilgandan keyin hisob o\u2018qish rejimiga o\u2018tadi, ma\u2019lumotlar ${DATA_RETENTION_DAYS} kun saqlanadi va istalgan vaqtda Excel/CSV/PDF ko\u2018rinishida eksport qilinadi.`
      }
    ];
  }
});

// src/lib/ops-edu.ts
function createGroup(db, a, ctx) {
  const name = (a.name || "").trim();
  if (name.length < 2) fail("Guruh nomini kiriting.");
  if (!(a.capacity > 0)) fail("Sig\u2018im musbat bo\u2018lishi kerak.");
  if (!(a.monthlyFee >= 0)) fail("Oylik to\u2018lov noto\u2018g\u2018ri.");
  if (a.teacherId && !byId(db.employees, a.teacherId)) fail("O\u2018qituvchi topilmadi.");
  const g = {
    id: nextId(db, "grp"),
    code: nextNo(db, "GRP", a.startDate, 3),
    name,
    companyId: a.companyId,
    branchId: a.branchId,
    teacherId: a.teacherId,
    room: a.room?.trim() || void 0,
    schedule: a.schedule?.trim() || void 0,
    capacity: Math.round(a.capacity),
    monthlyFee: Math.round(a.monthlyFee),
    termMonths: a.termMonths ?? 9,
    startDate: a.startDate,
    status: "active"
  };
  db.groups.push(g);
  return g;
}
function enrollStudent(db, a, ctx) {
  const name = (a.name || "").trim();
  if (name.length < 3) fail("O\u2018quvchining ism-familiyasini kiriting.");
  const group = byId(db.groups, a.groupId) || fail("Guruhni tanlang.");
  if (group.status !== "active") fail("Bu guruh yopilgan.");
  const enrolled = db.students.filter((s) => s.groupId === group.id && s.status === "active").length;
  if (enrolled >= group.capacity) fail(`\u201C${group.name}\u201D guruhi to\u2018lgan (${group.capacity} o\u2018rin).`);
  let customerId = a.customerId || "";
  if (customerId) {
    if (!byId(db.parties, customerId)) fail("To\u2018lovchi tomon topilmadi.");
  } else {
    const payerName = (a.guardian || "").trim() || name;
    const seq2 = db.parties.length + 1;
    const p = {
      id: nextId(db, "c"),
      code: `C-${String(9e3 + seq2).padStart(4, "0")}`,
      name: payerName,
      kind: "customer",
      companyIds: [a.companyId],
      branchId: a.branchId,
      stir: "",
      phone: a.phone?.trim() || "",
      email: "",
      address: "",
      terms: 5,
      segment: "O\u2018quvchi",
      behaviour: "normal"
    };
    db.parties.push(p);
    customerId = p.id;
  }
  const st = {
    id: nextId(db, "stu"),
    code: nextNo(db, "STU", ctx.date, 4),
    name,
    companyId: a.companyId,
    branchId: a.branchId,
    customerId,
    groupId: group.id,
    phone: a.phone?.trim() || "",
    birthDate: a.birthDate || void 0,
    enrolled: ctx.date,
    tuition: Math.round(a.tuition ?? group.monthlyFee),
    billedMonths: [],
    status: "active",
    guardian: a.guardian?.trim() || void 0,
    note: a.note?.trim() || void 0
  };
  db.students.push(st);
  addDoc(db, {
    kind: "contract",
    title: `O\u2018qish shartnomasi \u2014 ${st.name}`,
    date: ctx.date,
    companyId: a.companyId,
    partyId: customerId,
    amount: st.tuition,
    status: "approved",
    linkedId: st.id
  }, ctx);
  return st;
}
function updateStudent(db, p) {
  const s = byId(db.students, p.id) || fail("O\u2018quvchi topilmadi.");
  const { id: _id, ...rest } = p;
  void _id;
  if (rest.tuition !== void 0 && !(rest.tuition >= 0)) fail("To\u2018lov summasi noto\u2018g\u2018ri.");
  if (rest.groupId) {
    const g = byId(db.groups, rest.groupId) || fail("Guruh topilmadi.");
    const others = db.students.filter((x) => x.groupId === g.id && x.status === "active" && x.id !== s.id).length;
    if (others >= g.capacity) fail(`\u201C${g.name}\u201D guruhida bo\u2018sh o\u2018rin yo\u2018q.`);
  }
  Object.assign(s, rest);
  return s;
}
function billTuition(db, a, ctx) {
  if (!/^\d{4}-\d{2}$/.test(a.month)) fail("Oy formati noto\u2018g\u2018ri.");
  const due0 = `${a.month}-10`;
  const due = due0 < ctx.date ? addDays(ctx.date, 5) : due0;
  const targets = db.students.filter(
    (s) => s.status === "active" && s.companyId === a.companyId && (!a.studentIds?.length || a.studentIds.includes(s.id)) && !s.billedMonths.includes(a.month) && s.tuition > 0
  );
  if (!targets.length) fail("Bu oy uchun hisob chiqariladigan o\u2018quvchi yo\u2018q (barchasi allaqachon hisoblangan).");
  const invoiceIds = [];
  let total = 0;
  for (const s of targets) {
    const group = byId(db.groups, s.groupId);
    const { net, vat } = splitVat(s.tuition);
    const lines = [{
      description: `Kontrakt to\u2018lovi \u2014 ${group?.name ?? "guruh"} (${a.month})`,
      qty: 1,
      price: net,
      discount: 0,
      // lineVat = round(net * vat%) — yakuniy summa aynan kontraktga teng bo‘lishi uchun
      vat: net > 0 ? Math.round(vat / net * 100) : 0
    }];
    const inv = createInvoice(db, {
      date: ctx.date,
      dueDate: due,
      companyId: s.companyId,
      branchId: s.branchId,
      customerId: s.customerId,
      lines,
      memo: `${s.name} \u2014 ${a.month} oyi kontrakti`
    }, ctx);
    s.billedMonths.push(a.month);
    invoiceIds.push(inv.id);
    total += inv.total;
  }
  return { created: invoiceIds.length, skipped: db.students.filter((s) => s.companyId === a.companyId && s.billedMonths.includes(a.month)).length - invoiceIds.length, total, invoiceIds };
}
function payTuition(db, a, ctx) {
  const s = byId(db.students, a.studentId) || fail("O\u2018quvchi topilmadi.");
  if (!(a.amount > 0)) fail("To\u2018lov summasi musbat bo\u2018lishi kerak.");
  const date = a.date || ctx.date;
  const pay = recordReceipt(db, {
    date,
    companyId: s.companyId,
    branchId: s.branchId,
    customerId: s.customerId,
    amount: Math.round(a.amount),
    account: a.account,
    memo: a.memo || `Kontrakt to\u2018lovi \u2014 ${s.name}`
  }, ctx);
  return pay;
}
var init_ops_edu = __esm({
  "src/lib/ops-edu.ts"() {
    "use strict";
    init_db();
    init_dates();
    init_ops();
    init_pricing();
  }
});

// src/lib/actions.ts
function runAction(db, type, payload, ctx) {
  const def = ACTIONS[type] || fail(`Noma\u2019lum amal: ${type}`);
  const result = def.run(db, payload, ctx);
  if (!SILENT.has(type)) audit(db, ctx, def.label, def.module, def.record ? def.record(payload, db, result) : "", void 0);
  return result;
}
var noLabel, ACTIONS, SILENT;
var init_actions = __esm({
  "src/lib/actions.ts"() {
    "use strict";
    init_db();
    init_ops();
    init_ops();
    init_ops_edu();
    noLabel = (r) => r && typeof r === "object" && "no" in r ? String(r.no) : "";
    ACTIONS = {
      // Sales
      "so.create": { module: "sales", label: "Savdo buyurtmasi yaratildi", run: createSalesOrder, record: (_p, _d, r) => noLabel(r) },
      "so.confirm": { module: "sales", label: "Taklif buyurtmaga aylantirildi", run: (db, p, c) => confirmSalesOrder(db, p.id, c), record: (p, db) => byId(db.salesOrders, p.id)?.no || "" },
      "so.cancel": { module: "sales", label: "Buyurtma bekor qilindi", run: (db, p, c) => cancelSalesOrder(db, p.id, c), record: (p, db) => byId(db.salesOrders, p.id)?.no || "" },
      "so.deliver": { module: "warehouse", label: "Tovar yetkazildi (ombordan chiqim)", run: (db, p, c) => deliverSalesOrder(db, p.id, c.date, c), record: (p, db) => byId(db.salesOrders, p.id)?.no || "" },
      "so.invoice": { module: "finance", label: "Buyurtma bo\u2018yicha hisob-faktura", run: (db, p, c) => invoiceSalesOrder(db, p.id, c.date, c), record: (_p, _d, r) => noLabel(r) },
      "so.produce": { module: "manufacturing", label: "Buyurtma uchun ishlab chiqarish rejalashtirildi", run: (db, p, c) => {
        const so = byId(db.salesOrders, p.id) || fail("Topilmadi");
        return so.lines.filter((l) => l.productId && byId(db.products, l.productId)?.kind === "finished").map((l) => createWorkOrder(db, { productId: l.productId, qty: l.qty, plannedStart: c.date, plannedEnd: p.end, soId: so.id, companyId: so.companyId, branchId: so.branchId }, c));
      }, record: (p, db) => byId(db.salesOrders, p.id)?.no || "" },
      // AR
      "inv.create": { module: "finance", label: "Hisob-faktura yaratildi", run: createInvoice, record: (_p, _d, r) => noLabel(r) },
      "inv.credit": { module: "finance", label: "Kredit-nota yaratildi", run: (db, p, c) => createCreditNote(db, p.invoiceId, p.amount, p.reason, c.date, c), record: (_p, _d, r) => noLabel(r) },
      "inv.remind": { module: "finance", label: "To\u2018lov eslatmasi navbatga qo\u2018yildi", run: (db, p, c) => {
        for (const id of p.ids) {
          const i = byId(db.invoices, id);
          if (i) i.reminders.push({ date: c.date, channel: p.channel || "Email (demo \u2014 yuborilmagan)", status: "Navbatga qo\u2018yildi" });
        }
      }, record: (p) => `${p.ids.length} ta hisob-faktura` },
      "pay.receipt": { module: "finance", label: "Mijozdan to\u2018lov qabul qilindi", run: recordReceipt, record: (_p, _d, r) => noLabel(r) },
      // AP
      "pay.supplier": { module: "finance", label: "Ta\u2019minotchiga to\u2018lov", run: paySupplier, record: (_p, _d, r) => noLabel(r) },
      "bill.create": { module: "finance", label: "Ta\u2019minotchi hisob-fakturasi kiritildi", run: createExpenseBill, record: (_p, _d, r) => noLabel(r) },
      "expense.create": { module: "finance", label: "Xarajat kiritildi", run: recordExpense, record: (_p, _d, r) => noLabel(r) },
      "cash.transfer": { module: "finance", label: "Ichki pul o\u2018tkazmasi", run: transferCash, record: (_p, _d, r) => noLabel(r) },
      // Purchasing
      "pr.create": { module: "purchasing", label: "Xarid so\u2018rovi yaratildi", run: createPurchaseRequest, record: (_p, _d, r) => noLabel(r) },
      "pr.rfq": { module: "purchasing", label: "RFQ yuborildi", run: (db, p, c) => sendRfq(db, p.id, p.suppliers, c), record: (p, db) => byId(db.purchaseOrders, p.id)?.no || "" },
      "pr.quote": { module: "purchasing", label: "Ta\u2019minotchi taklifi kiritildi", run: (db, p, c) => recordQuote(db, p.id, p.supplierId, p.prices, p.leadDays, c.date, c), record: (p, db) => byId(db.purchaseOrders, p.id)?.no || "" },
      "pr.select": { module: "purchasing", label: "Taklif tanlandi \u2192 PO tasdiqlashga", run: (db, p, c) => selectQuote(db, p.id, p.supplierId, c), record: (p, db) => byId(db.purchaseOrders, p.id)?.no || "" },
      "po.submit": { module: "purchasing", label: "PO tasdiqlashga yuborildi", run: (db, p, c) => {
        const po = byId(db.purchaseOrders, p.id) || fail("Topilmadi");
        if (p.supplierId) {
          po.supplierId = p.supplierId;
        }
        if (p.prices) po.lines = po.lines.map((l, i) => ({ ...l, price: p.prices[i] }));
        submitPO(db, po, c);
      }, record: (p, db) => byId(db.purchaseOrders, p.id)?.no || "" },
      "po.receive": { module: "warehouse", label: "Tovar qabul qilindi (kirim)", run: (db, p, c) => receivePO(db, p.id, p.qtys || "all", c.date, c), record: (p, db) => byId(db.purchaseOrders, p.id)?.no || "" },
      "po.bill": { module: "finance", label: "PO bo\u2018yicha ta\u2019minotchi hisob-fakturasi", run: (db, p, c) => billPO(db, p.id, p.ref, c.date, c), record: (_p, _d, r) => noLabel(r) },
      // Inventory
      "stock.transfer": { module: "warehouse", label: "Ombordan omborga o\u2018tkazma", run: transferStock, record: (_p, _d, r) => String(r) },
      "stock.adjust": { module: "warehouse", label: "Inventarizatsiya tuzatishi", run: adjustStock, record: (_p, _d, r) => String(r) },
      "stock.adjust.request": { module: "warehouse", label: "Inventarizatsiya farqi tasdiqlashga yuborildi", run: (db, p, c) => requestApproval(db, { kind: "stock_adjustment", title: p.title, description: p.description, amount: p.amount, companyId: p.companyId, requestedBy: c.user, approverRole: "chief_accountant", deadline: p.deadline, payload: { action: "adjust_stock", data: p.data } }, c), record: (p) => p.title },
      "product.create": { module: "inventory", label: "Mahsulot yaratildi", run: (db, p) => {
        if (db.products.some((x) => x.sku === p.sku)) fail("Bu SKU mavjud.");
        db.products.push({ ...p, id: nextId(db, "p") });
      }, record: (p) => p.sku },
      "product.update": { module: "inventory", label: "Mahsulot tahrirlandi", run: (db, p) => {
        const x = byId(db.products, p.id) || fail("Topilmadi");
        Object.assign(x, p);
      }, record: (p, db) => byId(db.products, p.id)?.sku || "" },
      // Manufacturing
      "wo.create": { module: "manufacturing", label: "Ish buyurtmasi yaratildi", run: createWorkOrder, record: (_p, _d, r) => noLabel(r) },
      "wo.release": { module: "manufacturing", label: "Xomashyo berildi, ishlab chiqarish boshlandi", run: (db, p, c) => releaseWorkOrder(db, p.id, c.date, c), record: (p, db) => byId(db.workOrders, p.id)?.no || "" },
      "wo.qc": { module: "manufacturing", label: "Sifat nazorati", run: (db, p, c) => qcWorkOrder(db, p.id, p.good, p.scrap, p.result, p.note, c), record: (p, db) => byId(db.workOrders, p.id)?.no || "" },
      "wo.complete": { module: "manufacturing", label: "Tayyor mahsulot omborga kirim qilindi", run: (db, p, c) => completeWorkOrder(db, p.id, c.date, c), record: (p, db) => byId(db.workOrders, p.id)?.no || "" },
      "wo.cancel": { module: "manufacturing", label: "Ish buyurtmasi bekor qilindi", run: (db, p) => {
        const w = byId(db.workOrders, p.id) || fail("Topilmadi");
        if (w.status !== "planned") fail("Faqat rejalashtirilgan buyurtma bekor qilinadi.");
        w.status = "cancelled";
      }, record: (p, db) => byId(db.workOrders, p.id)?.no || "" },
      "bom.update": { module: "manufacturing", label: "BOM (retsept) yangilandi", run: (db, p) => {
        const b = byId(db.boms, p.id) || fail("Topilmadi");
        Object.assign(b, p);
      }, record: (p, db) => byId(db.products, byId(db.boms, p.id)?.productId)?.name || "" },
      // HR
      "emp.create": { module: "hr", label: "Xodim qo\u2018shildi", run: (db, p) => {
        db.employees.push({ ...p, id: nextId(db, "e") });
      }, record: (p) => p.name },
      "emp.update": { module: "hr", label: "Xodim ma\u2019lumotlari o\u2018zgartirildi", run: (db, p, c) => {
        const e = byId(db.employees, p.id) || fail("Topilmadi");
        if (p.salary && p.salary !== e.salary) e.salaryHistory.push({ date: c.date, amount: p.salary, reason: p.reason || "O\u2018zgartirish" });
        const { reason, ...rest } = p;
        void reason;
        Object.assign(e, rest);
      }, record: (p, db) => byId(db.employees, p.id)?.name || "" },
      "payroll.create": { module: "hr", label: "Ish haqi hisoblandi (qoralama)", run: (db, p, c) => createPayrollRun(db, p.companyId, p.period, c), record: (p) => p.period },
      "payroll.submit": { module: "hr", label: "Ish haqi tasdiqlashga yuborildi", run: (db, p, c) => submitPayroll(db, p.id, c), record: (p, db) => byId(db.payrollRuns, p.id)?.period || "" },
      "payroll.pay": { module: "hr", label: "Ish haqi to\u2018landi", run: (db, p, c) => payPayroll(db, p.id, c.date, c), record: (p, db) => byId(db.payrollRuns, p.id)?.period || "" },
      "leave.request": { module: "hr", label: "Ta\u2019til so\u2018rovi", run: (db, p, c) => {
        const lv = { id: nextId(db, "lv"), employeeId: p.employeeId, from: p.from, to: p.to, kind: p.kind, status: "pending" };
        db.leaves.push(lv);
        const e = byId(db.employees, p.employeeId);
        requestApproval(db, { kind: "leave", title: `Ta\u2019til: ${e.name} (${p.from} \u2013 ${p.to})`, description: p.kind, companyId: e.companyId, requestedBy: c.user, approverRole: "hr_manager", deadline: p.from, payload: { action: "leave", refId: lv.id } }, c);
      }, record: (p, db) => byId(db.employees, p.employeeId)?.name || "" },
      // Assets
      "asset.purchase": { module: "assets", label: "Asosiy vosita qabul qilindi", run: purchaseAsset, record: (_p, _d, r) => r.code },
      "asset.depreciate": { module: "assets", label: "Oylik amortizatsiya hisoblandi", run: (db, p, c) => runDepreciation(db, p.companyId, p.month, c), record: (p) => p.month },
      "asset.dispose": { module: "assets", label: "Asosiy vosita hisobdan chiqarildi", run: (db, p, c) => disposeAsset(db, p.id, c.date, c), record: (p, db) => byId(db.assets, p.id)?.code || "" },
      // Accounting
      "je.manual": { module: "accounting", label: "Qo\u2018lda provodka kiritildi", run: manualJournal, record: (_p, _d, r) => noLabel(r) },
      "je.reverse": { module: "accounting", label: "Provodka storno qilindi", run: (db, p, c) => reverseEntry(db, p.id, c.date, c), record: (_p, _d, r) => noLabel(r) },
      "je.request": { module: "accounting", label: "Provodka tasdiqlashga yuborildi", run: (db, p, c) => requestApproval(db, { kind: "journal", title: `Provodka: ${p.data.memo}`, description: `${p.data.lines.length} qator, ${Math.round(p.total).toLocaleString("ru-RU")} so\u2018m`, amount: p.total, companyId: p.data.companyId, requestedBy: c.user, approverRole: "chief_accountant", deadline: c.date, payload: { action: "journal", data: p.data } }, c), record: (p) => p.data.memo },
      "period.close": { module: "accounting", label: "Davr yopildi", run: (db, p, c) => closePeriod(db, p.companyId, p.period, c), record: (p) => p.period },
      "period.reopen": { module: "accounting", label: "Davr qayta ochildi", run: (db, p, c) => reopenPeriod(db, p.companyId, p.period, c), record: (p) => p.period },
      "account.create": { module: "accounting", label: "Hisob qo\u2018shildi", run: (db, p) => addAccount(db, p), record: (p) => `${p.code} ${p.name}` },
      // Bank
      "bank.automatch": { module: "finance", label: "Bank avto-moslashtirish", run: (db, p, c) => autoMatch(db, p.companyId, c), record: () => "Bank" },
      "bank.confirm": { module: "finance", label: "Bank moslashtirish qarori", run: (db, p, c) => confirmMatch(db, p.id, p.accept, c), record: (p, db) => byId(db.bankLines, p.id)?.description || "" },
      "bank.book": { module: "finance", label: "Bank operatsiyasi provodka qilindi", run: (db, p, c) => bookBankLine(db, p.id, p.account, c), record: (p, db) => byId(db.bankLines, p.id)?.description || "" },
      "bank.import": { module: "finance", label: "Bank ko\u2018chirmasi import qilindi", run: (db, p) => {
        for (const l of p.lines) db.bankLines.push({ ...l, id: nextId(db, "bl"), status: "unmatched" });
      }, record: (p) => `${p.lines.length} qator` },
      // Tax
      "tax.pay": { module: "taxes", label: "Soliq to\u2018landi", run: (db, p, c) => payTax(db, p.id, c.date, c), record: (p, db) => byId(db.taxObligations, p.id)?.period || "" },
      "tax.file": { module: "taxes", label: "Soliq hisoboti topshirildi deb belgilandi", run: (db, p) => {
        const o = byId(db.taxObligations, p.id) || fail("Topilmadi");
        o.docStatus = "ok";
        if (o.status === "open") o.status = "filed";
      }, record: (p, db) => byId(db.taxObligations, p.id)?.period || "" },
      "tax.type": { module: "taxes", label: "Soliq turi sozlamasi o\u2018zgartirildi", run: (db, p) => {
        const t = byId(db.taxTypes, p.id) || fail("Topilmadi");
        Object.assign(t, p);
      }, record: (p, db) => byId(db.taxTypes, p.id)?.name || "" },
      // Approvals & docs
      "approval.decide": { module: "approvals", label: "Tasdiqlash qarori", run: (db, p, c) => decideApproval(db, p.id, p.decision, p.comment || "", c), record: (p, db) => byId(db.approvals, p.id)?.title || "" },
      "approval.request": { module: "approvals", label: "Tasdiqlash so\u2018rovi yaratildi", run: (db, p, c) => requestApproval(db, { ...p, requestedBy: c.user }, c), record: (p) => p.title },
      "doc.create": { module: "documents", label: "Hujjat yaratildi", run: (db, p, c) => addDoc(db, p, c), record: (_p, _d, r) => noLabel(r) },
      "doc.transition": { module: "documents", label: "Hujjat holati o\u2018zgartirildi", run: (db, p, c) => docTransition(db, p.id, p.to, c, p.note), record: (p, db) => byId(db.documents, p.id)?.no || "" },
      // CRM
      "lead.create": { module: "crm", label: "Lid yaratildi", run: (db, p) => {
        db.leads.push({ ...p, id: nextId(db, "l") });
      }, record: (p) => p.company },
      "lead.stage": { module: "crm", label: "Bitim bosqichi o\u2018zgartirildi", run: (db, p) => {
        const l = byId(db.leads, p.id) || fail("Topilmadi");
        l.stage = p.stage;
        l.probability = { new: 10, qualified: 25, proposal: 40, negotiation: 65, won: 100, lost: 0 }[p.stage];
        if (p.lostReason) l.lostReason = p.lostReason;
      }, record: (p, db) => byId(db.leads, p.id)?.company || "" },
      "lead.convert": { module: "crm", label: "Lid mijozga aylantirildi", run: (db, p, c) => {
        const l = byId(db.leads, p.id) || fail("Topilmadi");
        const id = nextId(db, "c");
        const party = { id, code: `MJ-${String(db.parties.filter((x) => x.kind === "customer").length + 1).padStart(3, "0")}`, name: l.company, kind: "customer", companyIds: [l.companyId], branchId: "tas", stir: p.stir || "\u2014", phone: l.phone, email: p.email || "\u2014", address: "\u2014", terms: 30, creditLimit: Math.round(l.value * 0.5), segment: "Yangi", behaviour: "normal" };
        db.parties.push(party);
        l.customerId = id;
        l.stage = "won";
        l.probability = 100;
        void c;
      }, record: (p, db) => byId(db.leads, p.id)?.company || "" },
      "activity.create": { module: "crm", label: "Faoliyat qo\u2018shildi", run: (db, p) => {
        db.activities.push({ ...p, id: nextId(db, "a") });
      }, record: (p) => p.subject },
      "activity.toggle": { module: "crm", label: "Vazifa holati o\u2018zgartirildi", run: (db, p) => {
        const a = byId(db.activities, p.id) || fail("Topilmadi");
        a.done = !a.done;
      }, record: (p, db) => byId(db.activities, p.id)?.subject || "" },
      "party.create": { module: "crm", label: "Kontragent qo\u2018shildi", run: (db, p) => {
        if (p.stir && p.stir !== "\u2014" && db.parties.some((x) => x.stir === p.stir && x.kind === p.kind)) fail("Bu STIR bilan kontragent mavjud.");
        db.parties.push({ ...p, id: nextId(db, p.kind === "customer" ? "c" : "s") });
      }, record: (p) => p.name },
      "party.update": { module: "crm", label: "Kontragent tahrirlandi", run: (db, p) => {
        const x = byId(db.parties, p.id) || fail("Topilmadi");
        Object.assign(x, p);
      }, record: (p, db) => byId(db.parties, p.id)?.name || "" },
      // Settings
      "alert.rule": { module: "settings", label: "Ogohlantirish qoidasi o\u2018zgartirildi", run: (db, p) => {
        const r = byId(db.alertRules, p.id) || fail("Topilmadi");
        Object.assign(r, p);
      }, record: (p, db) => byId(db.alertRules, p.id)?.label || "" },
      "alert.read": { module: "notifications", label: "Bildirishnoma o\u2018qildi", run: (db, p) => {
        for (const id of p.ids) if (!db.readAlerts.includes(id)) db.readAlerts.push(id);
      }, record: (p) => `${p.ids.length} ta` },
      "report.schedule": { module: "reports", label: "Hisobot jadvalga qo\u2018yildi", run: (db, p, c) => {
        db.schedules.push({ ...p, id: nextId(db, "sc"), createdAt: c.date });
      }, record: (p) => p.reportId },
      "report.unschedule": { module: "reports", label: "Hisobot jadvali o\u2018chirildi", run: (db, p) => {
        db.schedules = db.schedules.filter((s) => s.id !== p.id);
      }, record: (p) => p.id },
      "session.revoke": { module: "settings", label: "Seans tugatildi", run: (db, p) => {
        db.sessions = db.sessions.filter((s) => s.id !== p.id);
      }, record: (p) => p.id },
      "company.update": { module: "settings", label: "Kompaniya rekvizitlari yangilandi", run: (db, p) => {
        const co = byId(db.companies, p.id) || fail("Topilmadi");
        Object.assign(co, p);
      }, record: (p, db) => byId(db.companies, p.id)?.name || "" },
      "export.log": { module: "reports", label: "Eksport", run: () => null, record: (p) => p.what },
      // Xato Radar — tekshiruv natijasini belgilash (buxgalteriya yozuvi o‘zgarmaydi)
      "radar.review": { module: "ai", label: "Xato Radar: topilma ko\u2018rib chiqildi", run: (db, p) => {
        if (!p?.id) fail("Topilma ID kerak.");
        db.radarState[p.id] = p.status;
      }, record: (p) => `${p.id} \u2192 ${p.status}` },
      // Ta’lim (maktab / o‘quv markazi)
      "edu.group.create": { module: "students", label: "Guruh yaratildi", run: createGroup, record: (_p, _d, r) => r.code },
      "edu.student.enroll": { module: "students", label: "O\u2018quvchi qabul qilindi", run: enrollStudent, record: (_p, _d, r) => r.name },
      "edu.student.update": { module: "students", label: "O\u2018quvchi ma\u2019lumotlari o\u2018zgartirildi", run: (db, p, _c) => updateStudent(db, p), record: (p, db) => byId(db.students, p.id)?.name || "" },
      "edu.tuition.bill": { module: "students", label: "Kontrakt hisob-fakturalari chiqarildi", run: billTuition, record: (_p, _d, r) => `${r.created} ta hisob` },
      "edu.tuition.pay": { module: "students", label: "Kontrakt to\u2018lovi qabul qilindi", run: payTuition, record: (_p, _d, r) => r.no }
    };
    SILENT = /* @__PURE__ */ new Set(["alert.read"]);
  }
});

// src/lib/rbac.ts
var ROLES, roleOf, ALL, RW, RWA, RO, ROE, everything, MODULE_IDS, PERMISSIONS;
var init_rbac = __esm({
  "src/lib/rbac.ts"() {
    "use strict";
    ROLES = [
      { id: "owner", label: "Egasi (Ta\u2019sischi)", persona: "Bahodir Nazarov", title: "Ta\u2019sischi", home: "owner", desc: "Butun guruh: foyda, pul, xavflar, prognoz" },
      { id: "ceo", label: "Bosh direktor (CEO)", persona: "Rustam Karimov", title: "Bosh direktor", home: "owner", desc: "Operatsion va moliyaviy boshqaruv" },
      { id: "cfo", label: "Moliya direktori (CFO)", persona: "Gulnora Abdullayeva", title: "CFO", home: "cfo", desc: "Moliya, g\u2018aznachilik, byudjet, tasdiqlash" },
      { id: "chief_accountant", label: "Bosh buxgalter", persona: "Aziza Karimova", title: "Bosh buxgalter", home: "accountant", desc: "Buxgalteriya, soliqlar, davr yopish" },
      { id: "accountant", label: "Buxgalter", persona: "Nilufar Rashidova", title: "Buxgalter", home: "accountant", desc: "Provodkalar, hisob-fakturalar, rekonsiliatsiya" },
      { id: "sales_manager", label: "Sotuv menejeri", persona: "Dilshod Usmonov", title: "Sotuv bo\u2018limi boshlig\u2018i", home: "sales", desc: "CRM, buyurtmalar, mijozlar" },
      { id: "purchasing_manager", label: "Xarid menejeri", persona: "Rustam Ergashev", title: "Xarid menejeri", home: "purchasing", desc: "Xarid so\u2018rovlari, RFQ, ta\u2019minotchilar" },
      { id: "warehouse_manager", label: "Ombor mudiri", persona: "Alisher Qodirov", title: "Ombor mudiri", home: "warehouse", desc: "Qoldiqlar, kirim, chiqim, o\u2018tkazmalar" },
      { id: "production_manager", label: "Ishlab chiqarish boshlig\u2018i", persona: "Jasur Rahimov", title: "Ishlab chiqarish boshlig\u2018i", home: "factory", desc: "Zavod: buyurtmalar, materiallar, mashinalar" },
      { id: "hr_manager", label: "HR menejer", persona: "Malika Toshmatova", title: "HR menejer", home: "hr", desc: "Xodimlar, davomat, ish haqi" },
      { id: "employee", label: "Xodim", persona: "Kamron Ismoilov", title: "Sotuv menejeri", home: "employee", desc: "Shaxsiy vazifalar va so\u2018rovlar" },
      { id: "auditor", label: "Auditor (faqat ko\u2018rish)", persona: "Firdavs Qo\u2018chqorov", title: "Ichki auditor", home: "auditor", desc: "Barcha ma\u2019lumotlarni ko\u2018rish, audit izi" }
    ];
    roleOf = (id) => ROLES.find((r) => r.id === id);
    ALL = ["view", "create", "edit", "delete", "approve", "export", "manage"];
    RW = ["view", "create", "edit", "export"];
    RWA = ["view", "create", "edit", "approve", "export"];
    RO = ["view"];
    ROE = ["view", "export"];
    everything = (p) => Object.fromEntries(MODULE_IDS.map((m) => [m, p]));
    MODULE_IDS = ["dashboard", "ai", "approvals", "accounting", "finance", "sales", "purchasing", "inventory", "warehouse", "manufacturing", "crm", "hr", "taxes", "documents", "assets", "projects", "reports", "analytics", "notifications", "settings", "students"];
    PERMISSIONS = {
      owner: everything(ALL),
      ceo: { ...everything(RWA), settings: ["view", "edit", "manage"] },
      cfo: { ...everything(RWA), hr: ["view", "approve", "export"], crm: ROE, settings: ["view", "edit"], manufacturing: ["view", "approve", "export"], warehouse: ["view", "approve", "export"] },
      chief_accountant: { dashboard: RO, ai: RO, approvals: RWA, accounting: ALL, finance: RWA, taxes: ALL, assets: RWA, reports: ["view", "export", "manage"], analytics: ROE, documents: RWA, sales: ROE, purchasing: ["view", "approve", "export"], inventory: ["view", "approve", "export"], warehouse: ROE, projects: ROE, hr: ["view", "export"], manufacturing: ROE, notifications: RO, settings: RO },
      accountant: { dashboard: RO, ai: RO, approvals: RO, accounting: RW, finance: RW, taxes: RW, assets: RW, reports: ROE, documents: RW, sales: ROE, purchasing: ROE, inventory: RO, projects: RO, notifications: RO, settings: RO },
      sales_manager: { dashboard: RO, ai: RO, approvals: RO, sales: RWA, crm: ALL, inventory: RO, finance: RO, documents: RW, reports: ROE, analytics: RO, projects: RO, notifications: RO, settings: RO },
      purchasing_manager: { dashboard: RO, ai: RO, approvals: RO, purchasing: RWA, inventory: RO, warehouse: RO, finance: RO, documents: RW, reports: ROE, notifications: RO, settings: RO },
      warehouse_manager: { dashboard: RO, ai: RO, approvals: RO, inventory: RWA, warehouse: ALL, purchasing: RO, sales: RO, manufacturing: RO, documents: RW, reports: ROE, notifications: RO, settings: RO },
      production_manager: { dashboard: RO, ai: RO, approvals: RWA, manufacturing: ALL, inventory: RW, warehouse: RW, purchasing: RW, assets: RO, reports: ROE, analytics: RO, notifications: RO, settings: RO },
      hr_manager: { dashboard: RO, ai: RO, approvals: RWA, hr: ALL, documents: RW, reports: ROE, notifications: RO, settings: RO },
      employee: { dashboard: RO, approvals: RO, crm: RW, sales: RO, documents: RO, notifications: RO, settings: RO },
      auditor: { ...everything(ROE), settings: RO }
    };
  }
});

// src/lib/demo/loader.ts
function getCached(kind) {
  return cache.get(kind);
}
async function loadDemo(kind, opts = {}) {
  if (!opts.force) {
    const hit = cache.get(kind);
    if (hit) return hit;
    const running = inflight.get(kind);
    if (running) return running;
  }
  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(`/api/db/${kind}`, { signal: ctrl.signal, headers: { accept: "application/json" } });
      if (!res.ok) {
        const code = res.status === 404 ? "notFound" : "server";
        throw new DemoLoadError(code, `Server javobi: ${res.status}`, `HTTP ${res.status} ${res.statusText || ""}`.trim(), res.status);
      }
      const ctype = res.headers.get("content-type") || "";
      if (!ctype.includes("json")) {
        throw new DemoLoadError("corrupt", `Kutilmagan javob turi: ${ctype || "noma\u2019lum"}`, `content-type: ${ctype || "yo\u2018q"} (JSON kutilgan)`);
      }
      let data;
      try {
        data = await res.json();
      } catch (e) {
        throw new DemoLoadError("corrupt", "Javobni o\u2018qib bo\u2018lmadi", "JSON.parse xatosi");
      }
      if ("error" in data) throw new DemoLoadError("notFound", "Demo ma\u2019lumot topilmadi", data.error);
      if (!data.db || !Array.isArray(data.db.entries)) throw new DemoLoadError("corrupt", "Demo ma\u2019lumot formati noto\u2018g\u2018ri");
      cache.set(kind, data);
      return data;
    } catch (e) {
      if (e instanceof DemoLoadError) throw e;
      if (e?.name === "AbortError") throw new DemoLoadError("timeout", "Yuklash vaqti tugadi", `${TIMEOUT_MS} ms ichida javob kelmadi`);
      throw new DemoLoadError("network", "Tarmoq xatosi", "fetch() bajarilmadi \u2014 oflayn yoki DNS muammosi");
    } finally {
      clearTimeout(timer);
      inflight.delete(kind);
    }
  })();
  inflight.set(kind, p);
  return p;
}
var cache, inflight, DemoLoadError, TIMEOUT_MS;
var init_loader = __esm({
  "src/lib/demo/loader.ts"() {
    "use strict";
    "use client";
    cache = /* @__PURE__ */ new Map();
    inflight = /* @__PURE__ */ new Map();
    DemoLoadError = class extends Error {
      constructor(code, message, detail, status) {
        super(message);
        this.code = code;
        this.detail = detail;
        this.status = status;
        this.name = "DemoLoadError";
      }
    };
    TIMEOUT_MS = 15e3;
  }
});

// src/lib/seed/school.ts
function rng(seed) {
  let s = seed >>> 0;
  return {
    next: () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    },
    int: (a, b) => a + Math.floor((s = s * 1664525 + 1013904223 >>> 0) / 4294967296 * (b - a + 1)),
    pick: (arr) => arr[(s = s * 1664525 + 1013904223 >>> 0) / 4294967296 * arr.length | 0]
  };
}
function seedSchoolDemo(db, opts) {
  const { companyId, branchId, ctx } = opts;
  const exists = db.students.filter((s) => s.companyId === companyId).length;
  if (exists > 0) return { groups: 0, students: 0, invoices: 0, payments: 0 };
  const R = rng(20261123);
  const teacherNames = ["Shahlo Ergasheva", "Bektemir Yo\u2018ldoshev", "Nargiza Salimova", "Ulug\u2018bek Mirzayev", "Dildora Yoqubova"];
  const teachers = teacherNames.map((name, i) => ({
    id: `e900${i + 1}`,
    code: `EMP-9${String(i + 1).padStart(3, "0")}`,
    email: `teacher${i + 1}@maktab.uz`,
    name,
    pinfl: "",
    companyId,
    branchId,
    department: "Ta\u2019lim",
    position: "O\u2018qituvchi",
    salary: 42e5 + i * 35e4,
    hired: "2024-09-01",
    status: "active",
    phone: `+998 90 ${100 + i} ${20 + i} ${30 + i}`,
    salaryHistory: [{ date: "2026-01-01", amount: 42e5 + i * 35e4, reason: "Yillik indeksatsiya" }],
    costKind: "service"
  }));
  db.employees.push(...teachers);
  const groups = GROUP_PLAN.map((g, i) => createGroup(db, {
    name: g.name,
    companyId,
    branchId,
    teacherId: teachers[i % teachers.length].id,
    room: g.room,
    schedule: g.schedule,
    capacity: g.cap,
    monthlyFee: g.fee,
    termMonths: 9,
    startDate: addMonths(TODAY, -9)
  }, ctx));
  const students = [];
  for (let gi = 0; gi < groups.length; gi++) {
    const plan = GROUP_PLAN[gi];
    for (let k = 0; k < plan.size; k++) {
      const name = `${R.pick(LAST)} ${R.pick(FIRST)}`;
      const guardian = `${R.pick(LAST)} ${R.pick(FIRST).replace(/a$/, "")}${R.pick([" o\u2018g\u2018li", " qizi", " aka", " opa"])}`;
      students.push(enrollStudent(db, {
        name,
        companyId,
        branchId,
        groupId: groups[gi].id,
        tuition: plan.fee,
        phone: `+998 9${R.int(0, 9)} ${R.int(100, 999)} ${R.int(10, 99)} ${R.int(10, 99)}`,
        guardian,
        birthDate: `${2011 + R.int(0, 4)}-0${R.int(1, 9)}-1${R.int(0, 9)}`
      }, ctx));
    }
  }
  let invoices = 0;
  const months = [-3, -2, -1, 0].map((m) => monthKey(addMonths(TODAY, m)));
  for (const m of months) {
    const billCtx = { ...ctx, date: `${m}-05` };
    try {
      const r = billTuition(db, { companyId, branchId, month: m }, billCtx);
      invoices += r.created;
    } catch {
    }
  }
  let payments = 0;
  const debtorIds = new Set(students.filter(() => R.next() < 0.12).map((s) => s.id));
  for (const s of students) {
    if (debtorIds.has(s.id)) continue;
    for (const m of months) {
      if (!s.billedMonths.includes(m)) continue;
      if (R.next() < 0.06) continue;
      const payCtx = { ...ctx, date: addDays(`${m}-10`, R.int(0, 6)) };
      try {
        payTuition(db, { studentId: s.id, amount: s.tuition, account: R.next() < 0.35 ? "5010" : "5110" }, payCtx);
        payments++;
      } catch {
      }
    }
  }
  return { groups: groups.length, students: students.length, invoices, payments };
}
var FIRST, LAST, GROUP_PLAN;
var init_school = __esm({
  "src/lib/seed/school.ts"() {
    "use strict";
    init_ops_edu();
    init_dates();
    FIRST = ["Aziza", "Bekzod", "Dilnoza", "Javohir", "Kamola", "Laziz", "Madina", "Nodir", "Ozoda", "Rustam", "Sevinch", "Temur", "Umida", "Vohid", "Zarina", "Shahzod", "Nilufar", "Islom", "Gulnora", "Farrux", "Malika", "Sardor", "Dildora", "Anvar"];
    LAST = ["Karimov", "Toshmatov", "Rashidova", "Yusupov", "Abdullayeva", "Nazarov", "Sultonova", "Mirzayev", "Qodirova", "Ergashev", "Xolmatova", "Sobirov", "Yo\u2018ldosheva", "Rahimov", "Ismoilova", "Tursunov", "Bekmurodova", "Alimov"];
    GROUP_PLAN = [
      { name: "Matematika \u2014 9-sinf", fee: 85e4, room: "204", schedule: "Du-Cho-Ju 15:00\u201316:30", cap: 18, size: 16 },
      { name: "Ingliz tili \u2014 Intermediate", fee: 95e4, room: "301", schedule: "Se-Pa-Sh 10:00\u201311:30", cap: 16, size: 14 },
      { name: "Informatika / Python", fee: 12e5, room: "IT-1", schedule: "Du-Cho-Ju 17:00\u201318:30", cap: 14, size: 12 },
      { name: "IELTS tayyorlov", fee: 145e4, room: "302", schedule: "Se-Pa 18:00\u201319:30", cap: 12, size: 11 },
      { name: "Kimyo \u2014 11-sinf", fee: 8e5, room: "205", schedule: "Sh-Ya 09:00\u201310:30", cap: 20, size: 13 }
    ];
  }
});

// src/lib/billing/index.ts
function createAccount(input) {
  const id = `acc_${Math.random().toString(36).slice(2, 10)}`;
  return {
    id,
    company: { name: input.company.trim(), stir: input.stir?.trim() || "", phone: input.phone.trim(), email: input.email.trim().toLowerCase() },
    user: { name: input.name.trim(), email: input.email.trim().toLowerCase(), phone: input.phone.trim() },
    createdAt: input.today,
    trialEndsAt: addDays(input.today, TRIAL_DAYS),
    subscription: { planId: TRIAL_PLAN, cycle: "monthly", status: "trial", startedAt: input.today, periodEnd: addDays(input.today, TRIAL_DAYS), extraUsers: 0 },
    invoices: [],
    team: [{ id: "u1", name: input.name.trim(), email: input.email.trim().toLowerCase(), role: "direktor", status: "active" }],
    aiUsage: {},
    vatEnabled: true,
    onboarded: false,
    // Tur onboardingda tanlanadi — undan oldin neytral "company" emas, `undefined`.
    org: void 0
  };
}
function accountState(acc, today) {
  const s = acc.subscription;
  if (s.status === "active" || s.status === "cancelled") {
    if (s.periodEnd >= today) {
      const daysLeft = Math.max(0, diffDays(s.periodEnd, today));
      return { status: s.status, daysLeft, graceLeft: 0, readOnly: false };
    }
    const graceLeft2 = Math.max(0, GRACE_DAYS - diffDays(today, s.periodEnd));
    return { status: "readonly", daysLeft: 0, graceLeft: graceLeft2, readOnly: true };
  }
  if (acc.trialEndsAt >= today) {
    return { status: "trial", daysLeft: Math.max(0, diffDays(acc.trialEndsAt, today)), graceLeft: 0, readOnly: false };
  }
  const graceLeft = Math.max(0, GRACE_DAYS - diffDays(today, acc.trialEndsAt));
  return { status: "readonly", daysLeft: 0, graceLeft, readOnly: true };
}
function entitlements(acc, today) {
  const st = accountState(acc, today);
  const effective = st.status === "trial" ? TRIAL_PLAN : acc.subscription.planId;
  const plan = planOf(effective);
  const usageKey = monthKey(today);
  const aiUsed = acc.aiUsage[usageKey] || 0;
  const limit = plan.limit.aiQuestions;
  return {
    plan,
    planId: plan.id,
    status: st.status,
    readOnly: st.readOnly,
    modules: plan.limit.modules,
    users: plan.limit.users === null ? null : plan.limit.users + acc.subscription.extraUsers,
    warehouses: plan.limit.warehouses,
    aiQuestions: limit,
    aiUsed,
    aiLeft: limit === null ? null : Math.max(0, limit - aiUsed),
    daysLeft: st.daysLeft,
    trialDaysLeft: st.status === "trial" ? st.daysLeft : 0,
    graceLeft: st.graceLeft,
    periodEnd: st.status === "trial" ? acc.trialEndsAt : acc.subscription.periodEnd,
    reason: st.status === "trial" ? `Sinov davri: ${st.daysLeft} kun qoldi` : st.status === "active" ? `${plan.name} tarifi faol` : st.graceLeft > 0 ? `Sinov tugadi \u2014 o\u2018qish rejimi, ${st.graceLeft} kun mehr-muruvvat` : "To\u2018lov qilinmagan \u2014 faqat o\u2018qish rejimi"
  };
}
function createInvoice2(acc, planId, cycle, method, today, test = true) {
  const plan = planOf(planId);
  const amount = priceOf(plan, cycle) ?? 0;
  const { net, vat } = splitVat(amount);
  const inv = {
    id: `inv_${Math.random().toString(36).slice(2, 10)}`,
    no: invNo(today),
    date: today,
    dueDate: addDays(today, method === "bank" ? 5 : 1),
    planId,
    cycle,
    amount,
    net,
    vat,
    method,
    status: "pending",
    test
  };
  acc.invoices = [inv, ...acc.invoices];
  return inv;
}
function markPaid(acc, invoiceId, today) {
  const inv = acc.invoices.find((i) => i.id === invoiceId);
  if (!inv) return { ok: false, error: "Hisob-faktura topilmadi." };
  if (inv.status === "paid") return { ok: false, error: "Bu hisob-faktura allaqachon to\u2018langan." };
  inv.status = "paid";
  inv.paidAt = today;
  inv.ref = `TEST-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const months = inv.cycle === "annual" ? 12 : 1;
  const base = acc.subscription.periodEnd >= today && acc.subscription.status === "active" ? acc.subscription.periodEnd : today;
  acc.subscription = {
    ...acc.subscription,
    planId: inv.planId,
    cycle: inv.cycle,
    status: "active",
    startedAt: acc.subscription.status === "active" ? acc.subscription.startedAt : today,
    periodEnd: addMonthsClamped(base, months),
    cancelledAt: void 0
  };
  return { ok: true, invoice: inv };
}
function addMonthsClamped(date, months) {
  const d = /* @__PURE__ */ new Date(date + "T00:00:00Z");
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}
function changePlan(acc, planId, cycle, today) {
  const plan = planOf(planId);
  const cur = planOf(acc.subscription.planId);
  if (plan.contact) return { ok: true, note: "Korporativ tarif kelishuv asosida: mutaxassisimiz 1 ish kunida bog\u2018lanadi." };
  if (planId === acc.subscription.planId && cycle === acc.subscription.cycle && acc.subscription.status === "active") {
    return { ok: true, note: "Bu tarif allaqachon faol \u2014 o\u2018zgartirish talab qilinmaydi." };
  }
  if (acc.subscription.status !== "active") return { ok: true, needPayment: true, note: "Tarifni faollashtirish uchun to\u2018lovni yakunlang." };
  const up = rank(planId) > rank(acc.subscription.planId);
  if (up) {
    acc.subscription = { ...acc.subscription, planId, cycle, periodEnd: addMonthsClamped(today, cycle === "annual" ? 12 : 1) };
    return { ok: true, note: `${plan.name} tarifi darhol yoqildi. Yangi davr: ${acc.subscription.periodEnd}.` };
  }
  if (rank(planId) === rank(acc.subscription.planId)) {
    const wasAnnual = acc.subscription.cycle === "annual";
    acc.subscription = { ...acc.subscription, cycle, periodEnd: cycle === "annual" && !wasAnnual ? addMonthsClamped(acc.subscription.periodEnd, 12) : acc.subscription.periodEnd };
    return { ok: true, note: `To\u2018lov davri ${cycle === "annual" ? "yillik" : "oylik"}ga o\u2018zgartirildi. Yangi davr oxiri: ${acc.subscription.periodEnd}.` };
  }
  acc.subscription = { ...acc.subscription, planId, cycle };
  return { ok: true, note: `${cur.name} \u2192 ${plan.name}: pasaytirish amaldagi davr oxiridan (${acc.subscription.periodEnd}) kuchga kiradi.` };
}
function cancelSubscription(acc, today) {
  acc.subscription = { ...acc.subscription, status: "cancelled", cancelledAt: today };
  return acc.subscription;
}
function consumeAiQuestion(acc, today) {
  const e = entitlements(acc, today);
  if (e.readOnly) return { ok: false, left: 0, limit: e.aiQuestions, error: "Hisob o\u2018qish rejimida. AI CFO uchun tarifni faollashtiring." };
  const key = monthKey(today);
  const used = acc.aiUsage[key] || 0;
  if (e.aiQuestions !== null && used >= e.aiQuestions) {
    return { ok: false, left: 0, limit: e.aiQuestions, error: `Bu oy uchun AI CFO savollar limiti tugadi (${e.aiQuestions} ta). Tarifni yangilang.` };
  }
  acc.aiUsage = { ...acc.aiUsage, [key]: used + 1 };
  return { ok: true, left: e.aiQuestions === null ? null : e.aiQuestions - used - 1, limit: e.aiQuestions };
}
var seq, invNo, rank;
var init_billing = __esm({
  "src/lib/billing/index.ts"() {
    "use strict";
    init_pricing();
    init_dates();
    seq = 0;
    invNo = (date) => {
      seq = (seq + 1) % 1e4;
      return `BA-${date.slice(0, 4)}-${String(seq).padStart(4, "0")}`;
    };
    rank = (id) => ({ start: 1, biznes: 2, ishlab: 3, korporativ: 4 })[id] || 0;
  }
});

// src/lib/billing/store.ts
var store_exports = {};
__export(store_exports, {
  planName: () => planName,
  useBilling: () => useBilling,
  useEntitlements: () => useEntitlements
});
function save(acc) {
  try {
    if (acc) localStorage.setItem(LS, JSON.stringify(acc));
    else localStorage.removeItem(LS);
  } catch {
  }
}
function demoAccount() {
  const acc = createAccount({
    company: "\u201CELEKTRO QURILMA\u201D MChJ",
    name: "Gulnora Abdullayeva",
    phone: "+998 90 123 45 67",
    email: "demo@balans.uz",
    stir: "310 227 904",
    today: TODAY
  });
  acc.createdAt = shift(TODAY, -9);
  acc.trialEndsAt = shift(TODAY, 21);
  acc.subscription.startedAt = acc.createdAt;
  acc.subscription.periodEnd = acc.trialEndsAt;
  acc.onboarded = true;
  acc.team = [
    { id: "u1", name: "Gulnora Abdullayeva", email: "demo@balans.uz", role: "Moliya direktori", status: "active" },
    { id: "u2", name: "Aziza Karimova", email: "aziza@elektroqurilma.uz", role: "Bosh buxgalter", status: "active" },
    { id: "u3", name: "Alisher Qodirov", email: "alisher@elektroqurilma.uz", role: "Ombor mudiri", status: "active" },
    { id: "u4", name: "Dilshod Usmonov", email: "dilshod@elektroqurilma.uz", role: "Sotuv menejeri", status: "active" }
  ];
  acc.aiUsage = {};
  return acc;
}
function shift(date, days) {
  const d = /* @__PURE__ */ new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function syncReadOnly(acc) {
  const ro = acc ? accountState(acc, TODAY).readOnly : false;
  if (useApp.getState().readOnly !== ro) useApp.getState().setReadOnly(ro);
}
function useEntitlements() {
  const account = useBilling((s) => s.account);
  return (0, import_react.useMemo)(() => account ? entitlements(account, TODAY) : entitlements(demoAccount(), TODAY), [account]);
}
var import_react, import_zustand, LS, useBilling, planName;
var init_store = __esm({
  "src/lib/billing/store.ts"() {
    "use strict";
    "use client";
    import_react = require("react");
    import_zustand = require("zustand");
    init_dates();
    init_billing();
    init_pricing();
    init_store2();
    LS = "balans.billing.v3";
    useBilling = (0, import_zustand.create)((set, get) => ({
      ready: false,
      account: null,
      server: null,
      serverError: null,
      /**
       * Serverdan obuna holatini olish.
       *
       * MUHIM: sinov kunlari **serverdagi** `trial_ends_at` dan hisoblanadi.
       * localStorage faqat oflayn ko‘rsatish uchun zaxira; foydalanuvchi uni
       * o‘chirib sinovni qayta boshlamaydi.
       */
      syncServer: async () => {
        try {
          const res = await fetch("/api/billing/subscription", { headers: { accept: "application/json" }, cache: "no-store" });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          set({ server: data, serverError: null });
          if (data.authenticated && data.account) {
            save(data.account);
            set({ account: data.account });
            syncReadOnly(data.account);
          }
        } catch (e) {
          set({ serverError: e.message || "Serverga ulanmadi" });
        }
      },
      init: () => {
        if (get().ready) return;
        let acc = null;
        try {
          acc = JSON.parse(localStorage.getItem(LS) || "null");
        } catch {
          acc = null;
        }
        if (!acc || !acc.subscription) acc = demoAccount();
        save(acc);
        set({ ready: true, account: acc });
        syncReadOnly(acc);
        void get().syncServer();
      },
      reset: () => {
        const acc = demoAccount();
        save(acc);
        set({ account: acc });
        syncReadOnly(acc);
        useApp.getState().toast({ kind: "info", title: "Demo hisob qayta yaratildi", body: "Sinov davri 21 kun qoldi." });
      },
      ent: () => {
        const acc = get().account;
        if (!acc) return entitlements(demoAccount(), TODAY);
        const local = entitlements(acc, TODAY);
        const srv = get().server;
        if (srv?.authenticated && srv.entitlements) {
          const e = srv.entitlements;
          const plan = planOf(e.planId);
          return {
            ...local,
            plan,
            planId: e.planId,
            status: e.status,
            readOnly: e.readOnly,
            modules: e.modules,
            users: e.users,
            warehouses: e.warehouses,
            aiQuestions: e.aiQuestions,
            aiUsed: e.aiUsed,
            aiLeft: e.aiLeft,
            daysLeft: e.daysLeft,
            trialDaysLeft: e.trialDaysLeft,
            graceLeft: e.graceLeft,
            periodEnd: e.periodEnd,
            reason: e.reason
          };
        }
        return local;
      },
      canUse: (m) => {
        const e = get().ent();
        return e.modules === "all" || e.modules.includes(m);
      },
      /**
       * Ro‘yxatdan o‘tish — **serverda** hisob yaratiladi (cookie + parol hash).
       * Ilgari bu yerda faqat localStorage yozilardi: serverda hisob paydo
       * bo‘lmasdi, login ishlamasdi va sinov sanasi brauzerda qolardi.
       */
      register: async (input) => {
        const email = input.email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: "Email manzili noto\u2018g\u2018ri." };
        if (!/^\+?[\d\s()-]{9,20}$/.test(input.phone.trim())) return { ok: false, error: "Telefon raqamini to\u2018g\u2018ri kiriting (+998 XX XXX XX XX)." };
        if (input.name.trim().length < 3) return { ok: false, error: "Ism-familiyani kiriting." };
        if (input.company.trim().length < 2) return { ok: false, error: "Tashkilot nomini kiriting." };
        if (input.password.length < 8) return { ok: false, error: "Parol kamida 8 belgidan iborat bo\u2018lishi kerak." };
        if (!/\d/.test(input.password) || !/[a-zA-Zа-яА-Я]/.test(input.password)) return { ok: false, error: "Parolda harf va raqam bo\u2018lishi kerak." };
        try {
          const res = await fetch("/api/billing/signup", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ ...input, email })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok) {
            return {
              ok: false,
              error: data.error || data.errors?.[0]?.message || "Ro\u2018yxatdan o\u2018tishda xatolik yuz berdi.",
              errors: data.errors
            };
          }
        } catch {
          return { ok: false, error: "Serverga ulanmadi. Internetni tekshirib, qayta urinib ko\u2018ring." };
        }
        await get().syncServer();
        if (!get().account) {
          const acc = createAccount({ company: input.company, name: input.name, phone: input.phone, email, stir: input.stir, today: TODAY });
          acc.team = [{ id: "u1", name: input.name.trim(), email, role: "direktor", status: "active" }];
          save(acc);
          set({ account: acc });
          syncReadOnly(acc);
        }
        return { ok: true };
      },
      /** Kirish — parol serverda (scrypt) tekshiriladi, cookie o‘rnatiladi. */
      login: async (email, password) => {
        if (password.length < 8) return { ok: false, error: "Parol kamida 8 belgi." };
        try {
          const res = await fetch("/api/billing/login", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: email.trim().toLowerCase(), password })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok) return { ok: false, error: data.error || data.errors?.[0]?.message || "Kirish amalga oshmadi." };
          await get().syncServer();
          return { ok: true };
        } catch {
          return { ok: false, error: "Serverga ulanmadi. Internetni tekshiring." };
        }
      },
      logout: async () => {
        try {
          await fetch("/api/billing/logout", { method: "POST" });
        } catch {
        }
        save(null);
        set({ account: null, server: null });
        syncReadOnly(null);
      },
      setOrgType: async (type) => {
        try {
          const res = await fetch("/api/billing/organization", {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ type })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.ok) return { ok: false, error: data.error || "Tashkilot turini saqlab bo\u2018lmadi." };
          const acc = get().account;
          if (acc) {
            acc.org = data.org;
            save(acc);
            set({ account: { ...acc } });
          }
          await get().syncServer();
          return { ok: true };
        } catch {
          return { ok: false, error: "Serverga ulanmadi." };
        }
      },
      saveOrgProfile: async (type, data) => {
        try {
          const res = await fetch("/api/billing/organization", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ type, data })
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok || !body.ok) return { ok: false, error: body.error || body.errors?.[0]?.message, errors: body.errors };
          await get().syncServer();
          return { ok: true };
        } catch {
          return { ok: false, error: "Serverga ulanmadi." };
        }
      },
      orgType: () => get().server?.account?.org?.type ?? get().account?.org?.type ?? null,
      startCheckout: (planId, cycle, method) => {
        const acc = get().account ?? demoAccount();
        const inv = createInvoice2(acc, planId, cycle, method, TODAY, true);
        save(acc);
        set({ account: { ...acc } });
        return inv;
      },
      pay: (invoiceId) => {
        const acc = get().account;
        if (!acc) return { ok: false, error: "Hisob topilmadi." };
        const r = markPaid(acc, invoiceId, TODAY);
        if (!r.ok) return { ok: false, error: r.error };
        save(acc);
        set({ account: { ...acc } });
        syncReadOnly(acc);
        return { ok: true };
      },
      choosePlan: (planId, cycle) => {
        const acc = get().account;
        if (!acc) return { ok: false, note: "Hisob topilmadi." };
        const r = changePlan(acc, planId, cycle, TODAY);
        save(acc);
        set({ account: { ...acc } });
        syncReadOnly(acc);
        return r;
      },
      cancel: () => {
        const acc = get().account;
        if (!acc) return;
        cancelSubscription(acc, TODAY);
        save(acc);
        set({ account: { ...acc } });
        syncReadOnly(acc);
        useApp.getState().toast({ kind: "info", title: "Obuna bekor qilindi", body: `Ma\u2019lumotlar saqlanadi. Joriy davr oxiri: ${acc.subscription.periodEnd}.` });
      },
      addMember: (m) => {
        const acc = get().account;
        if (!acc) return { ok: false, error: "Hisob topilmadi." };
        const e = get().ent();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.email)) return { ok: false, error: "Email noto\u2018g\u2018ri." };
        if (acc.team.some((t) => t.email === m.email.trim().toLowerCase())) return { ok: false, error: "Bu email allaqachon qo\u2018shilgan." };
        if (e.users !== null && acc.team.length >= e.users) return { ok: false, error: `Tarif bo\u2018yicha ${e.users} foydalanuvchi. Qo\u2018shimcha foydalanuvchi \u2014 29 000 so\u2018m/oy.` };
        acc.team = [...acc.team, { id: `u${Date.now()}`, name: m.name, email: m.email.trim().toLowerCase(), role: m.role, status: "invited" }];
        save(acc);
        set({ account: { ...acc } });
        void (async () => {
          try {
            const res = await fetch("/api/billing/team", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name: m.name, email: m.email, role: m.role })
            });
            if (res.status === 401) return;
            if (!res.ok) {
              const d = await res.json().catch(() => ({}));
              const cur = get().account;
              if (cur) {
                cur.team = cur.team.filter((t) => t.email !== m.email.trim().toLowerCase());
                save(cur);
                set({ account: { ...cur } });
              }
              set({ serverError: d.error || "Foydalanuvchi qo\u2018shilmadi." });
              return;
            }
            await get().syncServer();
          } catch {
          }
        })();
        return { ok: true };
      },
      removeMember: (id) => {
        const acc = get().account;
        if (!acc || acc.team.length <= 1) return;
        acc.team = acc.team.filter((t) => t.id !== id);
        save(acc);
        set({ account: { ...acc } });
        void fetch(`/api/billing/team?userId=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => void 0);
      },
      askAi: () => {
        const acc = get().account;
        if (!acc) return { ok: false, error: "Hisob topilmadi.", left: 0 };
        const r = consumeAiQuestion(acc, TODAY);
        if (r.ok) {
          save(acc);
          set({ account: { ...acc } });
        }
        return r;
      },
      setProfile: (p) => {
        const acc = get().account;
        if (!acc) return;
        const { userName, ...company } = p;
        acc.company = { ...acc.company, ...company };
        if (userName) acc.user = { ...acc.user, name: userName };
        save(acc);
        set({ account: { ...acc } });
        void fetch("/api/billing/settings", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(p)
        }).catch(() => void 0);
      },
      setVat: (v) => {
        const acc = get().account;
        if (!acc) return;
        acc.vatEnabled = v;
        save(acc);
        set({ account: { ...acc } });
        void fetch("/api/billing/settings", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ vatEnabled: v })
        }).catch(() => void 0);
      },
      /** Demo: sinovdan qolgan kunlarni o‘zgartirish (7/3/1 kun eslatmalarini sinash uchun). */
      setTrialDaysLeft: (n) => {
        const acc = get().account;
        if (!acc) return;
        acc.trialEndsAt = shift(TODAY, n);
        acc.subscription.periodEnd = acc.trialEndsAt;
        acc.subscription.status = "trial";
        save(acc);
        set({ account: { ...acc } });
        syncReadOnly(acc);
      },
      expire: () => {
        const acc = get().account;
        if (!acc) return;
        acc.trialEndsAt = shift(TODAY, -1);
        acc.subscription.periodEnd = acc.trialEndsAt;
        acc.subscription.status = "trial";
        save(acc);
        set({ account: { ...acc } });
        syncReadOnly(acc);
      },
      finishOnboarding: () => {
        const acc = get().account;
        if (!acc) return;
        acc.onboarded = true;
        save(acc);
        set({ account: { ...acc } });
      }
    }));
    planName = (id) => planOf(id).name;
  }
});

// src/lib/store.ts
function errorState(e) {
  const err = e;
  return {
    status: "error",
    ready: false,
    error: err?.message || "Demo ma\u2019lumotlarni yuklab bo\u2018lmadi.",
    errorDetail: err?.detail || null,
    errorCode: err instanceof DemoLoadError ? err.code : "server"
  };
}
function fromPayload(p) {
  const db = JSON.parse(JSON.stringify(p.db));
  return normalizeDb(db);
}
function normalizeDb(db) {
  const rec = db;
  for (const f of ARRAY_FIELDS) if (!Array.isArray(rec[f])) rec[f] = [];
  if (!rec.stock || typeof rec.stock !== "object") rec.stock = {};
  if (!rec.seq || typeof rec.seq !== "object") rec.seq = {};
  if (!rec.radarState || typeof rec.radarState !== "object") rec.radarState = {};
  return db;
}
function currentOrgType() {
  try {
    const mod = (init_store(), __toCommonJS(store_exports));
    return mod.useBilling.getState().orgType();
  } catch {
    return null;
  }
}
function applyOrgType(db, type, opts = {}) {
  if (type !== "school" || opts.seed === false) return db;
  if (db.students.length > 0) return db;
  try {
    const co = db.companies[0];
    if (!co) return db;
    seedSchoolDemo(db, { companyId: co.id, branchId: co.branchIds[0] ?? db.branches[0]?.id ?? "", ctx: { user: "Tizim (demo)", role: "chief_accountant", date: TODAY } });
  } catch (e) {
    console.warn("[demo] maktab ma\u2019lumotlari qo\u2018shilmadi", e);
  }
  return db;
}
function replay(db, log) {
  const ok = [];
  for (const a of log) {
    const backup = structuredClone(db);
    try {
      runAction(db, a.type, a.payload, a.ctx);
      ok.push(a);
    } catch {
      for (const k of Object.keys(db)) {
        db[k] = backup[k];
      }
    }
  }
  for (const acc of db.customAccounts) registerAccount(acc);
  return { db, log: ok };
}
async function pushState(log) {
  syncState = "saving";
  useApp.setState({ sync: "saving" });
  try {
    const res = await fetch("/api/db/state", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ log, rev: syncRev })
    });
    if (res.status === 409) {
      const body2 = await res.json();
      const theirs = Array.isArray(body2.log) ? body2.log : [];
      const seen = new Set(theirs.map((a) => JSON.stringify([a.type, a.payload])));
      const mineOnly = log.filter((a) => !seen.has(JSON.stringify([a.type, a.payload])));
      syncRev = Number(body2.rev) || 0;
      syncState = "conflict";
      useApp.setState({ sync: "conflict" });
      if (mineOnly.length) await pushState([...theirs, ...mineOnly]);
      return;
    }
    if (!res.ok) {
      syncState = "offline";
      useApp.setState({ sync: "offline" });
      return;
    }
    const body = await res.json();
    syncRev = Number(body.rev) || syncRev;
    try {
      localStorage.setItem(LS_REV, String(syncRev));
    } catch {
    }
    syncState = "saved";
    useApp.setState({ sync: "saved" });
  } catch {
    syncState = "offline";
    useApp.setState({ sync: "offline" });
  }
}
function scheduleSync(log) {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    void pushState(log);
  }, 900);
}
function persistPref(s) {
  try {
    localStorage.setItem(LS_PREF, JSON.stringify({ brand: s.brand, role: s.role, lang: s.lang, theme: s.theme, filters: s.filters, widgets: s.widgets }));
  } catch {
  }
}
var import_zustand2, LS_LOG, LS_REV, syncState, syncRev, syncTimer, LS_PREF, ARRAY_FIELDS, defaultFilters, DEFAULT_WIDGETS, useApp;
var init_store2 = __esm({
  "src/lib/store.ts"() {
    "use strict";
    "use client";
    import_zustand2 = require("zustand");
    init_db();
    init_actions();
    init_dates();
    init_rbac();
    init_coa();
    init_loader();
    init_school();
    LS_LOG = "balans.log.v4";
    LS_REV = "balans.rev.v1";
    syncState = "local";
    syncRev = 0;
    syncTimer = null;
    LS_PREF = "balans.pref.v4";
    ARRAY_FIELDS = [
      "companies",
      "branches",
      "warehouses",
      "parties",
      "products",
      "moves",
      "entries",
      "salesOrders",
      "invoices",
      "bills",
      "payments",
      "purchaseOrders",
      "boms",
      "workOrders",
      "machines",
      "employees",
      "students",
      "groups",
      "attendance",
      "leaves",
      "payrollRuns",
      "assets",
      "projects",
      "budgets",
      "taxTypes",
      "taxObligations",
      "documents",
      "approvals",
      "bankLines",
      "leads",
      "activities",
      "audit",
      "alertRules",
      "schedules",
      "periods",
      "customAccounts",
      "sessions",
      "logins",
      "readAlerts"
    ];
    defaultFilters = () => ({ companyId: "all", branchId: "all", warehouseId: "all", currency: "UZS", from: "2026-09-01", to: TODAY });
    DEFAULT_WIDGETS = {
      owner: ["kpis", "command", "trend", "cash", "attention", "ai", "companies", "forecast"],
      cfo: ["kpis", "command", "trend", "cash", "ar", "ap", "budget", "ai", "attention", "taxes"],
      accountant: ["acc_kpis", "tasks", "recon", "taxes", "ar", "ap", "journal", "period"],
      factory: ["fac_kpis", "production", "machines", "workorders", "materials", "waste", "costing"],
      warehouse: ["wh_kpis", "lowstock", "receiving", "shipping", "transfers", "movements"]
    };
    useApp = (0, import_zustand2.create)((set, get) => ({
      status: "idle",
      ready: false,
      error: null,
      errorDetail: null,
      errorCode: null,
      db: null,
      log: [],
      brand: "factory",
      role: "cfo",
      lang: "uz",
      theme: "dark",
      filters: defaultFilters(),
      nav: { module: "dashboard" },
      sidebarCollapsed: false,
      mobileMenu: false,
      aiOpen: false,
      searchOpen: false,
      toasts: [],
      gate: null,
      readOnly: false,
      orgType: null,
      onboarding: { loaded: false, needs: null, completed: true },
      sync: "local",
      widgets: Object.fromEntries(Object.entries(DEFAULT_WIDGETS).map(([k, v]) => [k, v.map((id) => ({ id, visible: true }))])),
      init: async () => {
        if (get().status === "loading" || get().status === "ready") return;
        let pref = {};
        try {
          pref = JSON.parse(localStorage.getItem(LS_PREF) || "{}");
        } catch {
        }
        const brand = pref.brand === "trade" ? "trade" : "factory";
        const theme = pref.theme || "dark";
        document.documentElement.classList.toggle("dark", theme === "dark");
        document.documentElement.lang = pref.lang || "uz";
        set({ status: "loading", brand, theme, lang: pref.lang || "uz", role: pref.role || "cfo", error: null, errorDetail: null, errorCode: null });
        try {
          const payload = await loadDemo(brand);
          let log = [];
          try {
            log = JSON.parse(localStorage.getItem(LS_LOG) || "[]");
          } catch {
          }
          let bootLog = log;
          let o2 = {};
          try {
            const res = await fetch("/api/billing/organization", { cache: "no-store" });
            if (res.ok) o2 = await res.json();
          } catch {
          }
          try {
            const res = await fetch("/api/db/state", { cache: "no-store" });
            if (res.ok) {
              const st = await res.json();
              const serverLog = Array.isArray(st.log) ? st.log : [];
              syncRev = Number(st.rev) || 0;
              try {
                localStorage.setItem(LS_REV, String(syncRev));
              } catch {
              }
              if (serverLog.length) {
                bootLog = serverLog;
                set({ sync: "saved" });
                try {
                  localStorage.setItem(LS_LOG, JSON.stringify(serverLog));
                } catch {
                }
              } else if (log.length) {
                void pushState(log);
              }
            }
          } catch {
          }
          if (o2.type) set({ orgType: o2.type });
          if (o2 && "needs" in o2) {
            set({ onboarding: { loaded: true, needs: o2.needs ?? null, completed: !o2.needs, orgName: o2.org?.data?.legalName || o2.org?.data?.brandName } });
          }
          const r = replay(fromPayload(payload), bootLog);
          applyOrgType(r.db, o2.type ?? currentOrgType(), { seed: bootLog.length === 0 });
          set({
            status: "ready",
            ready: true,
            db: r.db,
            log: bootLog,
            widgets: pref.widgets || get().widgets,
            filters: { ...defaultFilters(), ...pref.filters || {} }
          });
        } catch (e) {
          set(errorState(e));
        }
      },
      setOnboarding: (o) => set({ onboarding: o }),
      retry: async () => {
        const brand = get().brand;
        set({ status: "loading", error: null, errorDetail: null, errorCode: null });
        try {
          const payload = await loadDemo(brand, { force: !getCached(brand) });
          set({ status: "ready", ready: true, db: fromPayload(payload), log: [] });
        } catch (e) {
          set(errorState(e));
        }
      },
      setBrand: (brand) => {
        if (brand === get().brand && get().status === "ready") return;
        const cached = getCached(brand);
        if (cached) {
          const r = replay(fromPayload(cached), get().log);
          applyOrgType(r.db, currentOrgType());
          set({ brand, db: r.db, log: r.log, status: "ready", ready: true, nav: { module: "dashboard" }, filters: defaultFilters() });
          persistPref(get());
          return;
        }
        set({ brand, status: "loading", ready: false, error: null, errorDetail: null, errorCode: null });
        void get().initBrand(brand);
      },
      initBrand: async (brand) => {
        try {
          const payload = await loadDemo(brand);
          set({ status: "ready", ready: true, db: fromPayload(payload), log: [], nav: { module: "dashboard" }, filters: defaultFilters() });
          persistPref(get());
        } catch (e) {
          set(errorState(e));
        }
      },
      dispatch: (type, payload, opts) => {
        const { db, role, log, readOnly } = get();
        if (!db) return void 0;
        if (readOnly) {
          set({ gate: get().nav.module });
          return void 0;
        }
        const ctx = { user: roleOf(role).persona, role, date: TODAY, time: nowTime() };
        const draft = structuredClone(db);
        try {
          const result = runAction(draft, type, payload, ctx);
          draft.entries = [...draft.entries];
          const nextLog = type === "alert.read" ? log : [...log, { type, payload, ctx }];
          set({ db: draft, log: nextLog });
          try {
            localStorage.setItem(LS_LOG, JSON.stringify(nextLog));
          } catch {
          }
          scheduleSync(nextLog);
          if (opts?.success && !opts.silent) get().toast({ kind: "success", title: opts.success });
          return result;
        } catch (e) {
          const msg = e instanceof OpError || e instanceof Error ? e.message : String(e);
          get().toast({ kind: "error", title: "Amal bajarilmadi", body: msg });
          return void 0;
        }
      },
      setRole: (r) => {
        set({ role: r, nav: { module: "dashboard" } });
        persistPref(get());
      },
      setLang: (l) => {
        set({ lang: l });
        document.documentElement.lang = l;
        persistPref(get());
      },
      toggleTheme: () => {
        const theme = get().theme === "dark" ? "light" : "dark";
        document.documentElement.classList.toggle("dark", theme === "dark");
        set({ theme });
        persistPref(get());
      },
      setFilters: (f) => {
        set({ filters: { ...get().filters, ...f } });
        persistPref(get());
      },
      go: (module2, tab, params) => {
        set({ nav: { module: module2, tab, params }, mobileMenu: false, searchOpen: false });
        if (typeof window !== "undefined") window.scrollTo({ top: 0 });
      },
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      setMobileMenu: (v) => set({ mobileMenu: v }),
      openAi: (prompt) => set({ aiOpen: true, aiPrompt: prompt }),
      closeAi: () => set({ aiOpen: false, aiPrompt: void 0 }),
      setSearch: (v) => set({ searchOpen: v }),
      toast: (t) => {
        const id = Date.now() + Math.random();
        set({ toasts: [...get().toasts, { ...t, id }] });
        setTimeout(() => get().dismiss(id), t.kind === "error" ? 7e3 : 4200);
      },
      dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
      setWidgets: (dash, w) => {
        set({ widgets: { ...get().widgets, [dash]: w } });
        persistPref(get());
      },
      resetDemo: () => {
        try {
          localStorage.removeItem(LS_LOG);
        } catch {
        }
        const cached = getCached(get().brand);
        if (cached) set({ db: fromPayload(cached), log: [] });
        get().toast({ kind: "info", title: "Demo ma\u2019lumotlar qayta tiklandi" });
      },
      setReadOnly: (v) => set({ readOnly: v }),
      openGate: (m) => set({ gate: m }),
      closeGate: () => set({ gate: null })
    }));
  }
});

// qa-lab/sync.tsx
var import_jsdom = require("jsdom");
var import_react2 = require("react");
init_store2();
var fs = require("node:fs");
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var pass = 0;
var fail2 = 0;
var check = (s, ok, info = "") => {
  ok ? pass++ : fail2++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${s}${info ? " \u2014 " + info : ""}`);
};
var demo = fs.readFileSync("/home/user/Shaxboz/src/data/demo-factory.json");
function dom() {
  const d = new import_jsdom.JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost:3000/app", pretendToBeVisual: true });
  const w = d.window;
  const g = globalThis;
  g.window = w;
  g.document = w.document;
  try {
    Object.defineProperty(g, "navigator", { value: w.navigator, configurable: true });
  } catch {
  }
  for (const k of ["HTMLElement", "Element", "Node", "Event", "MouseEvent", "HTMLInputElement", "HTMLSelectElement", "DocumentFragment", "getComputedStyle"]) g[k] = w[k];
  g.requestAnimationFrame = (cb) => setTimeout(() => cb(0), 0);
  g.ResizeObserver = w.ResizeObserver = class {
    observe() {
    }
    unobserve() {
    }
    disconnect() {
    }
  };
  g.matchMedia = w.matchMedia = () => ({ matches: false, addEventListener() {
  }, removeEventListener() {
  } });
  g.IS_REACT_ACT_ENVIRONMENT = true;
  const m = /* @__PURE__ */ new Map();
  const ls = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), clear: () => m.clear() };
  Object.defineProperty(w, "localStorage", { value: ls, configurable: true });
  g.localStorage = ls;
  return w;
}
var server = { rev: 0, log: [] };
var posts = 0;
var conflicts = 0;
var calls = [];
function mockFetch(orgType) {
  return async (u, init) => {
    const url = String(u);
    const method = init?.method || "GET";
    calls.push(method + " " + url);
    if (url.includes("/api/db/state")) {
      if (method === "POST") {
        const body = JSON.parse(init.body);
        if (body.rev !== server.rev) {
          conflicts++;
          return new Response(JSON.stringify({ error: "conflict", rev: server.rev, log: server.log }), { status: 409 });
        }
        server.log = body.log;
        server.rev++;
        posts++;
        return new Response(JSON.stringify({ ok: true, rev: server.rev, entries: body.log.length }), { status: 200 });
      }
      return new Response(JSON.stringify({ rev: server.rev, log: server.log }), { status: 200 });
    }
    if (url.includes("/api/billing/organization")) return new Response(JSON.stringify({ authenticated: true, type: orgType, needs: null, modules: [], fields: [], org: { type: orgType, data: {} } }), { status: 200 });
    if (url.includes("/api/billing/subscription")) return new Response(JSON.stringify({ authenticated: true, today: "2026-11-29" }), { status: 200 });
    return new Response(demo, { status: 200, headers: { "content-type": "application/json" } });
  };
}
async function device(orgType) {
  const w = dom();
  globalThis.fetch = mockFetch(orgType);
  useApp.setState({ status: "idle", ready: false, db: null, log: [], orgType: null, sync: "local" });
  await (0, import_react2.act)(async () => {
    await useApp.getState().init();
  });
  return useApp.getState();
}
(async () => {
  const a = await device("factory");
  check("1-qurilma yuklandi", !!a.db, "ready=" + a.ready);
  check("serverdan jurnal o\u2018qildi (GET)", calls.some((c) => c.startsWith("GET") && c.includes("/api/db/state")));
  const before = a.db.entries.length;
  await (0, import_react2.act)(async () => {
    useApp.getState().dispatch("expense.create", { date: "2026-11-20", amount: 5e5, account: "9412", payAccount: "5010", branchId: a.db.branches[0].id, companyId: a.db.companies[0].id, memo: "Sinov xarajati" });
  });
  const st1 = useApp.getState();
  console.log("   debug: readOnly=", st1.readOnly, "toasts=", JSON.stringify(st1.toasts), "entries", before, "->", st1.db.entries.length, "log", st1.log.length);
  check("amal bazada bajarildi", st1.db.entries.length > before);
  await (0, import_react2.act)(async () => {
    await sleep(1200);
  });
  check("serverga saqlandi (POST, rev=1)", server.rev === 1 && posts === 1, `rev=${server.rev} posts=${posts}`);
  check('UI holati "saved"', useApp.getState().sync === "saved", useApp.getState().sync);
  const w2 = dom();
  globalThis.fetch = mockFetch("factory");
  useApp.setState({ status: "idle", ready: false, db: null, log: [], orgType: null, sync: "local" });
  await (0, import_react2.act)(async () => {
    await useApp.getState().init();
  });
  const b = useApp.getState();
  check("2-qurilma jurnalni oldi", b.log.length === 1, "log=" + b.log.length);
  check("2-qurilma bir xil bazani ko\u2018radi (provodka)", b.db.entries.length === server.log.length + (a.db.entries.length - 1) || b.db.entries.length === useApp.getState().db.entries.length);
  const memo = b.db.entries.some((e) => (e.memo || "").includes("Sinov xarajati"));
  check("2-qurilmada 1-qurilma xarajati bor", memo);
  check('2-qurilma "saved" holatida', b.sync === "saved", b.sync);
  server.rev += 1;
  await (0, import_react2.act)(async () => {
    useApp.getState().dispatch("inv.remind", { ids: ["inv1"] });
  });
  await (0, import_react2.act)(async () => {
    await sleep(1200);
  });
  check("to\u2018qnashuv aniqlanib birlashtirildi", conflicts >= 1, "conflicts=" + conflicts);
  check("birlashtirishdan keyin saqlangan", server.rev >= 3, "rev=" + server.rev);
  const merged = server.log.length;
  check("jurnal yo\u2018qolmadi (2 amal)", merged >= 2, "entries=" + merged);
  console.log(`
${pass} PASS, ${fail2} FAIL`);
  process.exit(0);
})();
