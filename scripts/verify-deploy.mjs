#!/usr/bin/env node
/**
 * DEPLOY TEKSHIRUVI — bitta buyruq bilan jonli saytni tekshirish
 *
 *   node scripts/verify-deploy.mjs https://sizning-sayt.uz
 *   node scripts/verify-deploy.mjs https://sizning-sayt.uz --email a@b.uz --password Parol123
 *
 * Nima tekshiriladi:
 *   1. Sayt ochiladimi (Vercel "Protected Deployment" devori yo‘qmi)
 *   2. `/api/ai/ask?health=1` — Gemini kaliti serverda ko‘rinadimi va javob beradimi
 *   3. Saqlash rejimi — hisoblar doimiymi yoki vaqtinchalikmi
 *   4. Avtorizatsiyasiz POST → 401 (API ochiq qolmaganmi)
 *   5. (ixtiyoriy) haqiqiy savol → `engine: gemini` + `numbersVerified: true`
 *
 * `--email/--password` berilmasa, 5-qadam o‘tkazib yuboriladi — yangi hisob
 * yaratilmaydi va saytga hech qanday yozuv qo‘shilmaydi.
 */

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('-')) || '').replace(/\/+$/, '');
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const email = flag('email');
const password = flag('password');

if (!base) {
  console.error('Ishlatish: node scripts/verify-deploy.mjs https://sayt.uz [--email a@b.uz --password Parol123]');
  process.exit(2);
}

let pass = 0, fail = 0, warn = 0;
const ok = (t, extra = '') => { pass++; console.log(`✅ ${t}${extra ? ' — ' + extra : ''}`); };
const no = (t, extra = '') => { fail++; console.log(`❌ ${t}${extra ? ' — ' + extra : ''}`); };
const meh = (t, extra = '') => { warn++; console.log(`⚠️  ${t}${extra ? ' — ' + extra : ''}`); };

const jar = new Map();
const cookieHeader = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
function saveCookies(res) {
  const raw = res.headers.getSetCookie?.() || [];
  for (const c of raw) {
    const [pair] = c.split(';');
    const i = pair.indexOf('=');
    if (i > 0) jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
  }
}

async function call(pathName, init = {}) {
  const headers = { ...(init.headers || {}) };
  if (jar.size) headers.cookie = cookieHeader();
  const res = await fetch(base + pathName, { ...init, headers, redirect: 'manual' });
  saveCookies(res);
  return res;
}

const html = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

async function main() {
  console.log(`\n🔎 Tekshirilmoqda: ${base}\n`);

  // 1. Sayt ochiladimi
  let res;
  try {
    res = await call('/');
  } catch (e) {
    no('Saytga ulanib bo‘lmadi', e.message);
    console.log('\nDomen xato yoki sayt o‘chirilgan. Vercel → Domains bo‘limini tekshiring.');
    return;
  }
  const homeText = html(await res.text());
  const ssoWall = /log in to vercel|continue with github|_vercel_sso|Protected Deployment/i.test(homeText);

  if (ssoWall) {
    no('Sayt Vercel himoyasi ostida — mijozlar ham, brauzeringiz ham kirita olmaydi');
    console.log('   Aynan shu sahifa chiqadi: "Log in to Vercel".');
    console.log('   Yechim: Vercel → loyiha → Settings → Deployment Protection');
    console.log('          → Vercel Authentication → "Disabled" (yoki faqat Preview uchun) → Save');
  } else if (res.status === 200) {
    ok('Sayt ochildi', `HTTP 200, ${homeText.length} belgi`);
  } else {
    no('Sayt kutilmagan javob qaytardi', `HTTP ${res.status}`);
  }

  // 2. Ochiq holat (hisobsiz) — kalit, model, saqlash
  let status = null;
  try {
    const h = await call('/api/ai/status');
    const text = await h.text();
    if (h.status === 404) {
      no('/api/ai/status topilmadi', 'HTTP 404 — yangi kod deploy qilinmagan (main deploy bo‘lsin)');
    } else if (ssoWall || /log in to vercel/i.test(text)) {
      no('API ham himoya devori ortida — avval Deployment Protection ni o‘chiring');
    } else {
      status = JSON.parse(text);
      if (status.ai?.geminiConfigured) ok('Gemini kaliti serverda ko‘rinadi', `model: ${status.ai.model ?? '?'}`);
      else {
        no('Gemini kaliti topilmadi (GEMINI_API_KEY)');
        console.log('   Tekshirish: Vercel → Settings → Environment Variables → nomi aynan GEMINI_API_KEY');
        console.log('              va Production muhitiga ham belgilangan bo‘lsin → keyin Redeploy.');
      }
    }
  } catch (e) {
    no('Holat endpointi o‘qilmadi', e.message);
  }

  // 2b. To‘liq health — Gemini'ga haqiqiy so‘rov (hisob kerak)
  let health = null;

  // 3. Saqlash rejimi
  const st = status?.storage || health?.storage;
  if (st) {
    if (st.driver === 'postgres') ok('Hisoblar bazada (doimiy)', st.driver);
    else if (st.ephemeral) {
      meh('Hisoblar vaqtinchalik saqlanadi (serverless /tmp)');
      console.log('   Har yangilanish/instansiya almashinuvida foydalanuvchilar yo‘qoladi.');
      console.log('   Yechim: DATABASE_URL (Neon/Supabase bepul tarif) qo‘shing yoki doimiy DATA_DIR bering.');
    } else ok('Fayl saqlash doimiy papkada', st.dir);
  }

  // 4. Avtorizatsiyasiz so‘rov
  try {
    const r = await call('/api/ai/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: 'test' }),
    });
    if (r.status === 401) ok('Avtorizatsiyasiz so‘rov rad etildi (401)');
    else if (r.status === 200) no('API ochiq qolgan — avtorizatsiyasiz javob berdi', 'HTTP 200');
    else meh('Kutilmagan javob', `HTTP ${r.status}`);
  } catch (e) {
    meh('Avtorizatsiya tekshiruvi o‘tmadi', e.message);
  }

  // 5. Haqiqiy savol (ixtiyoriy)
  if (email && password) {
    try {
      const login = await call('/api/billing/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!login.ok) no('Hisobga kirish amalga oshmadi', `HTTP ${login.status}`);
      else {
            ok('Hisobga kirdi', email);
        // To'liq health: Gemini haqiqatan javob beradimi
        try {
          const hh = await call('/api/ai/ask?health=1');
          health = await hh.json();
          const g = health.gemini || {};
          if (g.reachable) ok('Gemini haqiqatan javob berdi', `${g.latencyMs ?? '?'} ms`);
          else no('Gemini bilan aloqa yo‘q', g.error || 'noma’lum sabab');
        } catch (e) {
          meh('To‘liq health o‘qilmadi', e.message);
        }
        const r = await call('/api/ai/ask', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ question: 'Bu oy foydamiz qancha?' }),
        });
        const body = await r.json();
        const g = body.gemini || {};
        if (r.status !== 200) no('Savolga javob kelmadi', `HTTP ${r.status}`);
        else {
          const blocks = body.answer?.blocks?.length ?? 0;
          if (body.engine === 'gemini' && g.numbersVerified) {
            ok('AI CFO Gemini bilan javob berdi', `javob bloklari: ${blocks}, intent: ${body.intent ?? '?'}`);
          } else if (body.engine === 'rules') {
            meh('Javob qoidalar dvigatelidan (zaxira rejim)', g.error || 'sabab ko‘rsatilmagan');
            console.log('   Sayt ishlaydi, lekin Gemini ishlatilmayapti — yuqoridagi kalit xatolarini tuzating.');
          } else ok('Javob keldi', `engine: ${body.engine}, bloklar: ${blocks}`);
        }
      }
    } catch (e) {
      no('Savol tekshiruvi o‘tmadi', e.message);
    }
  } else {
    console.log('ℹ️  Haqiqiy savol tekshiruvi o‘tkazib yuborildi (--email va --password bering).');
  }

  console.log(`\n──────── ${pass} ✅   ${warn} ⚠️   ${fail} ❌ ────────\n`);
  if (fail) console.log('Yuqoridagi ❌ bandlar tuzatilmasa, mijozlar saytdan foydalana olmaydi.\n');
  else if (warn) console.log('Sayt ishlaydi, lekin ⚠️ bandlarga e’tibor bering.\n');
  else console.log('Hammasi joyida — sayt mijozlarga tayyor.\n');
  process.exitCode = fail ? 1 : 0;
}

main();
