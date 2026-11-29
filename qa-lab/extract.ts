/** UI matnlarini yig‘ish: primitivlar orqali o‘tadigan satrlar (page/card/button/field/stat/tab/modal/empty). */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = '/home/user/Shaxboz/src/components';
const files: string[] = [];
(function walk(d: string) {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx$/.test(p)) files.push(p);
  }
})(ROOT);

const ATTRS = ['title', 'label', 'placeholder', 'subtitle', 'body', 'confirmLabel', 'empty', 'hint', 'searchPlaceholder', 'unit', 'name', 'desc'];

const found = new Map<string, Set<string>>();
const add = (s: string, where: string) => {
  const v = s.replace(/\s+/g, ' ').trim();
  if (!v) return;
  const cyr = /[а-яА-ЯёЁ]/.test(v);
  const lat = /[a-zA-Zʻ‘’]/.test(v);
  const uzMark = /[ʻ‘’]|\b(va|uchun|bilan|bo‘yicha|yangi|jami|holat|summa|soni|saqlash|qo‘shish|tahrirlash)\b/i.test(v);
  if (!lat && !cyr) return;
  if (cyr) return; // kirill = foydalanuvchi/demo ma'lumoti emas, lekin tarjimaga qo‘shmaymiz
  if (!uzMark && !/^[A-ZOʻ‘’][a-zʻ‘’]+( [a-zʻ‘’]+)*$/.test(v)) return;
  if (v.length > 90) return;
  const set = found.get(v) ?? new Set<string>();
  set.add(path.relative(ROOT, where));
  found.set(v, set);
};

for (const file of files) {
  const src = readFileSync(file, 'utf8');
  // 1) oddiy atributlar: title="..." subtitle="..." label="..."
  for (const a of ATTRS) {
    const re = new RegExp(`\\b${a}="([^"{}<>$]{2,120})"`, 'g');
    for (const m of src.matchAll(re)) add(m[1], file);
  }
  // 2) title={<span ...>Matn ...} kabi inline — >Matn< orasidagi matn
  for (const m of src.matchAll(/>\s*([A-ZOʻ‘’][^<>{}\n]{2,80})\s*</g)) add(m[1], file);
  // 3) <Field label="..."> allaqachon 1-da
}

const out = [...found.entries()].sort((a, b) => b[1].size - a[1].size);
console.log('distinct:', out.length);
writeFileSync('/tmp/ui-strings.json', JSON.stringify(out.map(([s, w]) => ({ s, n: w.size })), null, 1));
for (const [s, w] of out.slice(0, 25)) console.log(w.size, JSON.stringify(s));
