/**
 * AI JAVOBINI OVOZGA AYLANTIRISH
 *
 * `AiAnswer` — buxgalteriya ma’lumotlaridan hisoblangan tuzilgan javob
 * (sarlavha, ko‘rsatkichlar, FAKT/TAXMIN/TAVSIYA bloklari, jadval).
 * Uni ovozli o‘qish uchun tabiiy, ketma-ket matnga aylantiramiz:
 *
 *  • sarlavha → ko‘rsatkichlar → bloklar → jadvalning qisqa xulosasi;
 *  • jadval satrlarini ovozda o‘qish emas, "jadval ekranda" deb aytiladi
 *    (uzun raqamlar ro‘yxati quloqqa noqulay);
 *  • har bir blok turi (FAKT/TAXMIN/TAVSIYA) ovozda ham ajratiladi —
 *    foydalanuvchi raqam qayerdan kelganini eshitadi.
 */
import type { AiAnswer } from './ai';
import type { RobotMood } from '@/components/ai/RobotFace';

const KIND_UZ = { fact: 'Fakt', estimate: 'Taxminiy hisob', recommendation: 'Tavsiya' } as const;

/** Javobni ovozli matnga aylantirish. */
export function answerToSpeech(a: AiAnswer): string {
  const parts: string[] = [];
  parts.push(a.title);
  if (a.metrics?.length) {
    parts.push(a.metrics.slice(0, 4).map((m) => `${m.label}: ${m.value}`).join('. ') + '.');
  }
  for (const b of a.blocks) {
    parts.push(`${KIND_UZ[b.kind] || ''}: ${b.text}`);
  }
  if (a.table?.rows?.length) {
    parts.push(`Jadvalda ${a.table.rows.length} qator ko‘rsatilgan — ekranda ko‘rishingiz mumkin.`);
  }
  return parts.join(' ');
}

/**
 * Javob mazmuniga qarab robot emotsiyasini tanlash.
 * Bu bezak emas: xavfli topilma bo‘lsa robot xavotirli, o‘sish bo‘lsa
 * xursand ko‘rinadi — foydalanuvchi javobning "ohangini" darhol sezadi.
 */
export function moodForAnswer(a: AiAnswer): RobotMood {
  if (a.insight === 'risk') return 'concerned';
  if (a.insight === 'opportunity') return 'celebrating';
  if (a.insight === 'recommendation') return 'explaining';
  if (a.insight === 'analysis') return 'explaining';
  // Matnda aniq raqamli "kutilmagan" holat bo‘lsa — hayron
  if (/(o‘sish|osdi|rekord|\+\d{2}%)/i.test(a.title)) return 'surprised';
  return 'happy';
}
