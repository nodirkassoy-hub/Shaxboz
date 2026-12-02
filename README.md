# FINEXPERT — AI-powered Business Management Platform

**"BUTUN BIZNESNI BITTA TIZIMDA BOSHQARING."**

A production-shaped accounting + ERP + AI business management platform for Uzbek businesses, built with Next.js 16, React 19, Tailwind CSS 4 and Zustand.

> ⚠️ **HOLAT (status).** Demo ma'lumotlar saqlanadi, lekin quyidagilar **haqiqatan ishlaydi**: hisob yaratish/parol (server, scrypt), hisob-faktura va obuna, dalil fayllar saqlash (sha256, tenant izolyatsiyasi), hujjatdan maydon ajratish (OCR), ovoz (TTS/STT proksi) va Payme/Click webhook protokollari. Tashqi kalitlar `.env` da bo'lmasa, o'sha endpointlar **503 `notConfigured`** qaytaradi — soxta muvaffaqiyat ko'rsatilmaydi. Yuridik/soliq muvofiqligi sertifikatlanmagan; AI javoblari faqat ma'lumot uchun.

---

## Features

### 🏗️ Core Modules (20 modules)

| Module | Description |
|---|---|
| **Dashboard** | Role-based executive dashboards with KPIs, Command Center, customizable widgets |
| **AI CFO** | Natural-language business analysis engine — profit, expenses, cash flow, receivables, production costs |
| **Accounting** | Chart of Accounts, General Ledger, Journal Entries, Trial Balance, Balance Sheet, P&L, Cash Flow |
| **Finance** | Accounts Receivable, Accounts Payable, Payments, Treasury, Bank Reconciliation, Budgeting |
| **Sales** | Customer orders → delivery → invoice → payment workflow, quotes, returns |
| **Purchasing** | Purchase requests → RFQ → supplier quotes → PO → goods receipt → bill → payment |
| **Inventory** | Products, stock levels, FIFO/weighted average costing, batches, serial numbers, reorder points |
| **Warehouse** | Multi-warehouse management, bins/shelves, transfers, receiving, shipping, stock counting |
| **Manufacturing** | BOM, Work Orders, Production Planning, QC, Machine tracking, Production Costing |
| **CRM** | Leads, Pipeline (New → Qualified → Proposal → Negotiation → Won/Lost), Activities, Conversion analytics |
| **HR & Payroll** | Employees, Departments, Attendance, Leave, Payroll calculation with tax deductions |
| **Taxes** | Configurable tax types (QQS/VAT, profit tax, income tax, social tax), deadlines, payments |
| **Documents** | Contracts, Acts, Waybills, Reconciliation acts — with approval workflow |
| **Fixed Assets** | Buildings, Machines, Vehicles, Equipment — depreciation schedules, disposal |
| **Projects** | Project accounting with revenue, costs, labor, materials, profitability tracking |
| **Reports** | Financial, Management, and Operational report library with export |
| **Analytics** | Revenue analysis, Profitability, Expense analysis, Customer/Product/Branch analytics |
| **Approvals** | Centralized approval inbox for POs, expenses, payments, invoices, payroll, production |
| **Notifications** | Smart alerts — overdue invoices, low stock, tax deadlines, unusual expenses, cash flow warnings |
| **Settings** | Company info, roles, permissions, security, sessions, audit trail |

### 🤖 AI CFO

The AI CFO is a **rule-based analysis engine** that runs entirely in the browser using your ledger data. It:

- Answers natural-language business questions in Uzbek, Russian, and English
- Labels every statement as **FACT**, **ESTIMATE**, or **RECOMMENDATION**
- Never silently modifies accounting records — all proposals go to the Approval Center
- Provides insight cards: 💡 Insight, ⚠️ Risk, 📈 Opportunity, 📊 Analysis, ✅ Recommendation

Example questions:
- "Bu oy foydamiz qancha?" (What's our profit this month?)
- "Qaysi mijozlardan pul olishimiz kerak?" (Which customers owe us?)
- "Keyingi 30 kun cash flow qanday?" (What's the 30-day cash flow forecast?)
- "Zavodda ishlab chiqarish tannarxi nima uchun oshdi?" (Why did factory production costs increase?)

### 🏭 Manufacturing / Factory Support

Full factory workflow: Sales Order → Production Planning → Work Order → Raw Material Issue → Production → QC → Finished Goods → Warehouse → Delivery → Invoice.

- Bill of Materials (BOM) with raw materials, labor, machine, energy, overhead
- Machine utilization tracking (OEE)
- Production cost analysis (standard vs actual)
- Scrap/waste tracking

### 🏢 Multi-Company / Multi-Branch

- **Demo guruh** (konsolidatsiyalangan ko'rinish)
  - Balans Trading LLC (trading — Tashkent, Samarkand, Bukhara branches)
  - Balans Factory (manufacturing — Chirchiq factory)
  - Balans Services (services — Tashkent)
- Multi-currency support (UZS primary, USD, EUR)
- Filter every report by Company, Branch, Warehouse, Date, Currency

### 👥 Role-Based Access (12 roles × 20 modules × 7 permissions)

Owner, CEO, CFO, Chief Accountant, Accountant, Sales Manager, Purchasing Manager, Warehouse Manager, Production Manager, HR Manager, Employee, Auditor

Each role sees only the modules and dashboards they're authorized for.

### 📱 Responsive Design

- **Desktop**: Full ERP interface with collapsible sidebar
- **Tablet**: Compact sidebar, adaptive layout
- **Mobile**: Bottom navigation + hamburger menu, card-based tables

### 🎨 Design System

- **Dark mode** / **Light mode** with smooth transitions
- Glassmorphism + soft UI + premium fintech aesthetic
- Animated KPI counters, sparkline charts, hover states
- Skeleton loading, empty states, confirmation modals
- Inter + JetBrains Mono typography

---

## Quick Start

```bash
npm install
npm run dev          # http://localhost:3000
```

### Build & Production

```bash
npm run build
npm start            # http://localhost:3000
```

### Verification

```bash
npx tsc --noEmit          # type check (0 xato)
npx tsx scripts/test.ts   # 94 unit test (billing, ledger, shipment, validatsiya)
./qa-lab/run.sh mods.tsx  # UI harnesslari: mods(66) settings(23) final(15)
                          # banners(30) salesui(30) ship(30) evidence(9)
                          # ocr(28) payments(27)
npm run build             # production build
```

---

## Deployment (Vercel / serverless)

Ilova Next.js API route'laridan foydalanadi — **statik hosting (GitHub Pages,
Netlify static) yetarli emas**; Vercel yoki shunga o‘xshash Node muhiti kerak.

```bash
# 1) Deploydan keyin saytni tekshirish (bitta buyruq, 5 tekshiruv)
node scripts/verify-deploy.mjs https://sizning-sayt.uz

# 2) To‘liq tekshiruv: Gemini haqiqatan javob beradimi + saqlash doimiymi
node scripts/verify-deploy.mjs https://sizning-sayt.uz --email siz@hisob.uz --password Parol123
```

Skript nima uchun kerak: Vercel'da sayt "Protected Deployment" rejimida
qolsa, hamma `curl` so‘rovi login sahifasiga qaytadi va sayt **mijozlarga
ko‘rinmaydi** — bu faqat tashqi tekshiruvda bilinadi.

### Environment variables

| Nom | Majburiy | Izoh |
|---|---|---|
| `GEMINI_API_KEY` | ✅ | Google AI Studio (bepul tarif) kaliti — **faqat serverda** ishlatiladi |
| `GEMINI_MODEL` | — | Default `gemini-2.5-flash` |
| `DATABASE_URL` | ⚠️ tavsiya | Postgres (Neon/Supabase). Bo‘lmasa serverless'da hisoblar vaqtinchalik |
| `DATA_DIR` | — | Fayllar papkasi (doimiy volume bo‘lsa) |
| `SESSION_SECRET` | ⚠️ tavsiya | 16+ belgi; bo‘lmasa har deployda sessiyalar buziladi |
| `VOICE_TTS_*`, `VOICE_STT_*` | — | Ovozli robot (ixtiyoriy) |
| `PAYME_*`, `CLICK_*` | — | To‘lov protokollari |

To‘liq ro‘yxat: [`.env.example`](.env.example).

### Saqlash rejimi (muhim)

Serverless muhitda ilova papkasi **faqat o‘qish uchun**. Shuning uchun
`src/lib/storage.ts` yo‘lni muhitga qarab tanlaydi
(`DATA_DIR` → Vercel'da `/tmp` → aks holda `.data/`).

`GET /api/ai/status` (hisobsiz, kalit qiymatini ko‘rsatmaydi) shunday javob beradi:

```json
{
  "ai": { "engine": "gemini", "geminiConfigured": true, "model": "gemini-2.5-flash" },
  "storage": { "driver": "file", "ephemeral": true, "warning": "Fayl saqlash VAQTINCHALIK…" },
  "checks": { "aiReady": true, "storageDurable": false }
}
```

`storageDurable: false` bo‘lsa: `DATABASE_URL` qo‘shing (Postgres) — aks holda
har yangi instansiyada hisoblar va hujjatlar yo‘qoladi. AI sahifasida ham
shu ogohlantirish ko‘rinadi.

### Vercel bo‘yicha 3 qadam

1. **Deployment Protection → Disabled** (Settings) — aks holda sayt login devori ortida qoladi.
2. **Environment Variables** — `GEMINI_API_KEY` (Production *va* Preview), `SESSION_SECRET`, `DATABASE_URL`.
3. **Redeploy** — env var qo‘shilgandan keyin eski deploy uni ko‘rmaydi.

---

## Architecture

### Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4, Lucide Icons |
| Charts | Recharts |
| State | Zustand (client-side, localStorage-persisted) |
| Language | TypeScript 5.9 |

### Key Files

| File | Purpose |
|---|---|
| `src/lib/types.ts` | Domain model (266 lines) — all entities |
| `src/lib/db.ts` | Database interface, posting rules, document math |
| `src/lib/core/coa.ts` | Chart of Accounts (Uzbek NAS-style, configurable) |
| `src/lib/core/ledger.ts` | Double-entry engine: validation, P&L, balance sheet, cash flow, trial balance |
| `src/lib/core/inventory.ts` | FIFO and weighted-average costing |
| `src/lib/ops.ts` | All business operations (850 lines) — sales, purchasing, manufacturing, HR, taxes |
| `src/lib/actions.ts` | Action registry with audit trail |
| `src/lib/store.ts` | Zustand store with demo seed replay |
| `src/lib/analytics.ts` | KPIs, AR/AP aging, forecasts, budget, profitability, alerts |
| `src/lib/ai.ts` | AI CFO analysis engine — 384 lines of business intelligence |
| `src/lib/rbac.ts` | Role-based access control matrix |
| `src/lib/seed/simulate.ts` | Deterministic demo simulation (Jan 1 → today, 703 lines) |
| `src/lib/seed/master.ts` | Demo master data — companies, products, employees, machines, BOMs |
| `src/lib/billing/` | `index.ts` (obuna/faktura qoidalari), `server.ts` (sessiya, rate limit), `persist.ts` (postgres/file drayver, audit), `providers.ts` (to'lov adapterlari) |
| `src/lib/payments.ts` | Payme JSON-RPC + Click callback protokoli, tranzaksiya saqlash, order indeksi |
| `src/lib/ocr.ts` | Hujjatdan maydon ajratish: summa/sana/STIR/raqam/kontragent — har bir qiymat manba satri bilan |
| `src/lib/evidence.ts` | Dalil foto yuklash (server, sha256, lokal fallback) |
| `src/lib/voice.ts` | Ovoz: server TTS → brauzer fallback; mikrofon: server STT → brauzer Web Speech |

### Accounting Integrity

- Every journal entry is balanced (Debit = Credit); unbalanced entries are rejected
- No entries can be posted into a closed period
- AR sub-ledger = account 4010; AP sub-ledger = accounts 6010/6090
- Inventory sub-ledger = accounts 1010/2810/2910 (FIFO/weighted average)
- All demo numbers are generated from real, balanced journal entries

---

## Integration Points

Har bir adapter `.env` orqali ulanadi; kalit bo'lmasa UI'da holat **"ulanmagan"** deb turadi va endpoint 503 qaytaradi.

| Integration | Status |
|---|---|
| Payme (JSON-RPC) | **Protokol tayyor** — `/api/payments/payme`, `PAYME_MERCHANT_ID` + `PAYME_KEY` |
| Click (prepare/complete) | **Protokol tayyor** — `/api/payments/click`, `CLICK_SERVICE_ID` + `CLICK_SECRET_KEY` |
| Dalil fayllar (evidence) | **Ishlaydi** — `/api/evidence/upload`, `DATA_DIR/evidence/<account>/` |
| OCR (matn/PDF/rasm) | **Matn rejimi ishlaydi**; rasm uchun `OCR_URL` + `OCR_API_KEY` |
| Ovoz (TTS/STT) | **Proksi tayyor** — `VOICE_TTS_URL`, `VOICE_STT_URL`, `VOICE_API_KEY` |
| Bank API | Adapter aniqlangan, ulanmagan |
| E-invoicing (Didox, Faktura.uz) | Adapter aniqlangan, ulanmagan |
| Tax system (Soliq qo'mitasi) | Adapter aniqlangan, ulanmagan |
| Uzum Pay | `UZUM_PAY_URL` berilganda havola yaratiladi |
| Telegram / Email | Adapter aniqlangan, ulanmagan |
| LLM (GPT/Claude) | Adapter aniqlangan, ulanmagan |
| FX rates (CBU API) | Demo kurslar |
| Excel / CSV import-eksport | **Ishlaydi** (brauzerda) |

### To'lov protokoli (Payme / Click)

```bash
# Payme webhook (merchant kabinetida shu URL ko'rsatiladi)
POST /api/payments/payme
Authorization: Basic base64("Paycom:<PAYME_KEY>")
{"jsonrpc":"2.0","id":1,"method":"CheckPerformTransaction",
 "params":{"amount":420000000,"account":{"order_id":"INV-2026-0007"}}}
# Metodlar: CheckPerformTransaction, CreateTransaction, PerformTransaction,
#           CancelTransaction, CheckTransaction, GetStatement

# Click callback
POST /api/payments/click   # action=0 (prepare) / action=1 (complete), md5 imzo
```

- Summa Payme'da **tiyin**da (`so'm × 100`), Click'da so'mda.
- `order_id` / `merchant_trans_id` — hisob-faktura raqami (`INV-YYYY-NNNN`).
- `PerformTransaction` / `complete` muvaffaqiyatli bo'lsa obuna faollashadi; keyingi `CancelTransaction` obunani **to'lovdan oldingi holatga qaytaradi**.
- Takroriy so'rovlar idempotent: tranzaksiya `DATA_DIR/payments/<provider>/` da saqlanadi.
- Kalitlar o'rnatilgan bo'lsa hisob-faktura `test:false` bo'ladi va "Test to'lovni tasdiqlash" tugmasi ishlamaydi (409) — faqat webhook tasdiqlaydi.

### Dalil (evidence) API

```bash
POST /api/evidence/upload        # multipart: file + optional caption
GET  /api/evidence/<id>          # faqat shu hisob (boshqa tenant → 404)
```

Javob: `{ id, url, sha256, bytes, mime, storage: 'stored' }`. Fayl turi **magic bytes** bilan tekshiriladi (PDF-as-JPG → 415), yo'l traversali rad etiladi (400), takroriy yuklash `deduped:true` qaytaradi. Diskda: `DATA_DIR/evidence/<accountId>/<sha256>.<ext>`; `DATA_DIR` doimiy volume bo'lishi tavsiya etiladi (Vercel'da S3/R2 kerak).

### OCR — hujjatdan ma'lumot ajratish

```bash
GET  /api/ocr    # { provider, textExtraction: true, imageExtraction: false, note }
POST /api/ocr    # JSON { text } → matndan ajratish
POST /api/ocr    # multipart file → provayder kerak (aks holda 501 notConfigured)
```

Ajratiladi: `stir`, `invoiceNo`, `contractNo`, `date`, `dueDate`, `amount`, `vat`, `party`. Har bir maydon `{ value, evidence, confidence }` bilan qaytadi — **topilmasa `null`** (tizim taxmin qilmaydi). UI: Hujjatlar → yangi hujjat → "Hujjatdan ma'lumot ajratish".

### AI CFO (BUXAI) — Gemini + ovozli robot

**Ulash:** `GEMINI_API_KEY` ni `.env.local` ga yozing (bepul kalit:
https://aistudio.google.com/apikey). Kalit faqat serverda ishlatiladi.
`.env.example` da barcha o'zgaruvchilar ro'yxati bor.

```bash
GET  /api/ai/ask?health=1   # Gemini ulanganmi, model, kechikish
POST /api/ai/ask            # { question, lang, history, companyId, ... }
# → { answer, intent, engine: 'gemini'|'rules', gemini: {...}, context: { facts, charts, pick, alerts } }
```

Qanday ishlaydi:

1. Savol → **haqiqiy moliyaviy kontekst** (`buildFinanceContext`): KPI, xarajat
   kategoriyalari, mahsulot foydasi, debitorlik/kreditorlik, 30 kunlik pul
   oqimi, anomaliyalar — barchasi tizimdagi provodkalardan.
2. Gemini **faqat shu raqamlar** asosida javob yozadi (tizim ko'rsatmasi
   raqam qo'shishni taqiqlaydi).
3. Javobdagi har bir raqam `verifyNumbers` bilan faktlar ro'yxatiga
   solishtiriladi. **Begona raqam topilsa javob foydalanuvchiga chiqmaydi** —
   qoidaga asoslangan javob qaytariladi, sabab UI'da ko'rsatiladi.
4. `engine` maydoni har doim ochiq: `gemini` yoki `rules`.

Interfeys (`/app` → AI CFO):

- **BUXAI roboti** — 7 holat (idle · listening · thinking · speaking · happy ·
  warning · success), morfing ko'zlar, ovoz balandligiga mos og'iz va to'lqin.
  SVG + CSS 3D: telefonda ham silliq, WebGL talab qilinmaydi.
- **Suhbat pufakchalari yo'q**: faqat robot holati, eshitilgan savol (bitta
  satr) va javob matni (nazorat uchun, ovoz bilan birga).
- **Dinamik panellar**: savol turi o'zgarса kartalar/grafiklar/jadval ham
  o'zgaradi (foyda → tushum/xarajat/sof foyda; xarajat → top-5/ulush;
  pul oqimi → prognoz/eng past nuqta; mahsulot → marja reytingi).
- **Ovoz**: mikrofon → matn → server → javob → ovoz. Brauzer Web Speech
  bo'lmasa server STT (`VOICE_STT_URL`), ovoz uchun server TTS yoki brauzer.

Eski "Suhbat" pufakchali ko'rinish olib tashlandi; `Chat.tsx` dagi dvigatel
endi `InsightsGrid` va boshqa modullar uchun ishlatiladi.

### AI CFO — javob va ovoz (eski API shartnomasi)

```bash
GET  /api/ai/ask   # { used, left, limit, plan, status, engine }
POST /api/ai/ask   # { question, brand, companyId, branchId, from, to, currency } → { answer, intent, left }
```

- Javob **serverda** hisoblanadi; savol limiti serverdagi hisobdan olinadi
  (`consumeAiQuestion`) — brauzerdagi hisobni tozalash bilan chetlab bo'lmaydi.
- Limit tugasa **HTTP 402** va ochiq xabar; javob o'ylab topilmaydi.
- `engine: 'rules'` — qoidaga asoslangan tahlil dvigateli. Erkin matnli LLM
  (`LLM_URL`) ulanmaguncha shu ishlaydi va bu javobda ochiq ko'rsatiladi.
- Intent'lar **nutqiy gaplarga** mos: «naqd pul yetadimi?», «kim bizga qarzdor?»,
  «qanday xarajatlar eng katta?», «sotuvlar qanday ketyapti?» — bularning
  barchasi to'g'ri tahlilga bog'lanadi.
- Javob shakli serverda normallashtiriladi (`insight`, `block.kind`) — noma'lum
  qiymat butun chatni yiqitmaydi.

Ovozli zanjir: mikrofon → matn → `/api/ai/ask` → javob → TTS (`answerToSpeech`
javobni tabiiy gapga aylantiradi; jadval o'qilmaydi, «jadval ekranda» deyiladi).

### Ovoz (TTS / STT)

```bash
GET  /api/voice/status   # { tts, stt, voices[] }
POST /api/voice/tts      # { text, voice?, speed? } → audio
POST /api/voice/stt      # multipart audio → { text }
```

Env: `VOICE_TTS_URL`, `VOICE_STT_URL`, `VOICE_API_KEY`, `VOICE_TTS_VOICE(S)`, `VOICE_TTS_MODEL`, `VOICE_STT_MODEL`. Server yo'q bo'lsa brauzerning o'z ovozi ishlatiladi; mikrofon uchun server STT → brauzer Web Speech tartibida.

---

## Demo Data

> Demo kompaniyalar **uydirma**; haqiqiy hisob yaratilganda uning ma'lumotlari `DATA_DIR` da alohida saqlanadi.

The simulation generates realistic business data from January 1, 2026 to today:

- 3 companies, 4 branches, 5 warehouses
- 12 customers, 15 suppliers
- 25 products (trading goods, raw materials, finished goods, services)
- 34 employees across all companies
- Daily sales, purchasing, production, and financial transactions
- Month-end closings with payroll, depreciation, tax accruals
- CRM leads, activities, documents, audit trail

---

## Language

Primary: **Uzbek (Latin)**
Also available: Russian, English (shell + navigation)

---

## License

Private — fictional demo application.
