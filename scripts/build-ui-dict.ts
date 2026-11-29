/**
 * UI LUG‘ATINI YIG‘ISH
 *
 * 1. `src/components/**` dan primitivlar orqali o‘tadigan matnlarni yig‘adi
 *    (sarlavha, tugma, yorliq, jadval ustuni, tab, bo‘sh holat).
 * 2. `scripts/ui-lexicon.json` dagi o‘zbekcha lug‘at asosida ru/en tarjima
 *    yasaydi. So‘zma-so‘z almashtirish **faqat** butun so‘z chegarasida va
 *    faqat lug‘atda bor so‘zlar uchun; mos kelmagan so‘z o‘z holicha qoladi
 *    (noto‘g‘ri tarjima o‘rniga tushunarli o‘zbekcha qoladi).
 * 3. Har bir satr qo‘lda tekshirilgan bo‘lsa `_exact` ga yoziladi; tarjima
 *    to‘liq bo‘lmagan satrlar hisobotda ko‘rsatiladi (`--report`).
 *
 * Ishga tushirish:  npx tsx scripts/build-ui-dict.ts [--report] [--write]
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.join(process.cwd(), 'src/components');
const LEXICON_PATH = path.join(process.cwd(), 'scripts/ui-lexicon.json');
const OUT_PATH = path.join(process.cwd(), 'scripts/ui-dict.generated.json');

const ATTRS = ['title', 'label', 'placeholder', 'subtitle', 'body', 'confirmLabel', 'empty', 'hint', 'searchPlaceholder', 'unit', 'name', 'desc'];

function collect(): string[] {
  const files: string[] = [];
  (function walk(d: string) {
    for (const f of readdirSync(d)) {
      const p = path.join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.tsx')) files.push(p);
    }
  })(ROOT);

  const found = new Set<string>();
  const add = (raw: string) => {
    const v = raw.replace(/\s+/g, ' ').trim();
    if (!v || v.length > 90) return;
    if (/[а-яА-ЯёЁ]/.test(v)) return;            // kirill — tarjima kerak emas
    if (!/[a-zA-Zʻ‘’]/.test(v)) return;           // faqat raqam/belgi
    if (/^(UZS|USD|EUR|PDF|CSV|XML|API|ID|SKU|BOM|RFQ|PO|QC|HR|CRM|ERI|QQS|TAX|KB|MB|MB)$/i.test(v)) return;
    found.add(v);
  };

  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    for (const a of ATTRS) {
      for (const m of src.matchAll(new RegExp(`\\b${a}="([^"{}<>$]{2,120})"`, 'g'))) add(m[1]);
    }
    for (const m of src.matchAll(/>\s*([A-ZOʻ‘’][^<>{}\n]{2,80})\s*</g)) add(m[1]);
  }
  return [...found].sort();
}

interface Lexicon {
  /** so‘z → [ru, en] */
  words: Record<string, [string, string]>;
  /** to‘liq satr → [ru, en] (so‘zma-so‘z tarjimadan ustun) */
  phrases: Record<string, [string, string]>;
  /** tarjima qilinmaydigan atamalar */
  keep: string[];
}

const lex: Lexicon = JSON.parse(readFileSync(LEXICON_PATH, 'utf8'));
const keep = new Set(lex.keep.map((k) => k.toLowerCase()));

/** O‘zbekcha so‘zni lug‘atdan topish (qo‘shimchalarni ham hisobga oladi). */
function wordOf(token: string, langIdx: 0 | 1): string | null {
  const raw = token;
  const low = raw.toLowerCase();
  if (keep.has(low)) return raw;
  const direct = lex.words[low];
  if (direct) return matchCase(raw, direct[langIdx]);

  // Qo‘shimchalar: -lar, -da, -ga, -ni, -ning, -dan, -dir, -i, -si, -lik
  const suffixes = ['laridan', 'lariga', 'larini', 'larning', 'lardan', 'larga', 'larida', 'lari', 'lar', 'ning', 'dagi', 'dan', 'ga', 'da', 'ni', 'si', 'i', 'lik', 'dir', 'ida', 'iga', 'ini'];
  for (const suf of suffixes) {
    if (!low.endsWith(suf) || low.length - suf.length < 3) continue;
    const stem = low.slice(0, -suf.length);
    const hit = lex.words[stem] ?? lex.words[stem + 'a'] ?? lex.words[stem + 'i'] ?? lex.words[stem + 'u'] ?? lex.words[stem + ''] ;
    if (hit) return matchCase(raw, hit[langIdx]);
  }
  return null;
}

function matchCase(orig: string, translated: string): string {
  if (orig === orig.toUpperCase() && orig.length > 2) return translated.toUpperCase();
  if (orig[0] === orig[0]?.toUpperCase()) return translated[0].toUpperCase() + translated.slice(1);
  return translated;
}

const APOS = "[ʻ‘’']";

function translate(s: string, langIdx: 0 | 1): { text: string; coverage: number } {
  const phrase = lex.phrases[s];
  if (phrase) return { text: phrase[langIdx], coverage: 1 };
  const tokens = s.split(/(\s+|[.,:;!?()/·—–-])/);
  let hit = 0; let total = 0;
  const out = tokens.map((t) => {
    if (!t.trim() || /^[.,:;!?()/·—–-]+$/.test(t)) return t;
    if (/^[\d.,%+×\s]+$/.test(t)) return t;   // raqamlar tarjimaga muhtoj emas
    total++;
    const w = wordOf(t.replace(new RegExp(APOS, 'g'), '‘'), langIdx);
    if (w) { hit++; return w; }
    return t;
  }).join('');
  return { text: out, coverage: total ? hit / total : 1 };
}

function main() {
  const report = process.argv.includes('--report');
  const write = process.argv.includes('--write');
  const strings = collect();
  const ru: Record<string, string> = {};
  const en: Record<string, string> = {};
  const weak: { s: string; ru: string; cov: number }[] = [];

  for (const s of strings) {
    const r = translate(s, 0); const e = translate(s, 1);
    ru[s] = r.text; en[s] = e.text;
    if (r.coverage < 0.999) weak.push({ s, ru: r.text, cov: r.coverage });
  }

  const full = strings.length ? strings.filter((s) => !weak.some((w) => w.s === s)).length : 0;
  console.log(`satrlar: ${strings.length} · to‘liq tarjima: ${full} (${Math.round((full / Math.max(1, strings.length)) * 100)}%) · qisman: ${weak.length}`);

  if (report) {
    for (const w of weak.sort((a, b) => b.cov - a.cov).slice(0, 120)) console.log(`${(w.cov * 100).toFixed(0).padStart(3)}%  ${w.s}  →  ${w.ru}`);
  }
  if (write) {
    writeFileSync(OUT_PATH, JSON.stringify({ ru, en }, null, 1));
    console.log('yozildi:', OUT_PATH);
  }
  if (existsSync(OUT_PATH) && !write) console.log('mavjud lug‘at yuklanmagan (yozish uchun --write)');
}

main();
