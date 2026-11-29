/**
 * UI PRIMITIVLARI UCHUN TARJIMA
 *
 * Muammo: 30 dan ortiq modulda sarlavha, tugma, jadval ustuni va yorliqlar
 * to‘g‘ridan-to‘g‘ri o‘zbekcha yozilgan (`title="Hisob-fakturalar"`). Har bir
 * joyni alohida `t()` bilan almashtirish juda katta va xatoga moyil ish.
 *
 * Yechim: tarjima **primitiv darajasida** — `PageHeader`, `CardHeader`,
 * `Button`, `Field`, `Stat`, `Tab`, `Modal`, `Empty`, `DataTable` sarlavhalari
 * matnni shu qatlamdan o‘tkazadi. Modul kodiga tegmasdan uch til ishlaydi.
 *
 * Muhim: faqat **aynan mos kelgan** satr tarjima qilinadi (`_exact`), aks
 * holda lug‘atdagi qisqa so‘z uzun jumlaning ichida almashtirilib, matn
 * buzilardi. Dinamik matn (sonlar, `mx(1_000_000)`, kompaniya nomi) lug‘atda
 * bo‘lmaydi va o‘z holicha qoladi.
 *
 * "Tizim tili" (interface language) — foydalanuvchi `lang` sozlamasi.
 * Hujjat/hisobotdagi foydalanuvchi kiritgan matn (memo, mijoz nomi) hech
 * qachon tarjima qilinmaydi.
 */
import { useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useApp } from '../store';
import { DICTS } from './index';
import type { Lang } from '../types';

type Locale = { _exact: Record<string, string> };

/**
 * Modul sarlavhalari lug‘ati (`scripts/build-ui-dict.ts` yaratadi).
 * Kalit — o‘zbekcha matn aynan o‘zi. Tarjimasi yo‘q matn o‘zbekcha qoladi.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const UI_DICT = require('@/locales/ui-dict.json') as { ru: Record<string, string>; en: Record<string, string> };

const EXACT: Record<'ru' | 'en', Record<string, string>> = {
  ru: { ...(UI_DICT.ru ?? {}), ...((DICTS.ru as unknown as Locale)._exact ?? {}) },
  en: { ...(UI_DICT.en ?? {}), ...((DICTS.en as unknown as Locale)._exact ?? {}) },
};

/** Aynan mos keladigan satr bo‘lsa — tarjima; aks holda asl matn. */
export function trExact(lang: Lang, value: string): string {
  if (lang === 'uz') return value;
  return EXACT[lang]?.[value] ?? value;
}

/** ReactNode ichidan faqat oddiy matnni tarjima qiladi (element/komponentga tegmaydi). */
export function trNode(lang: Lang, node: ReactNode): ReactNode {
  return typeof node === 'string' ? trExact(lang, node) : node;
}

/** Ro‘yxat (massiv) sarlavhalari uchun. */
export function trList(lang: Lang, list?: string[]): string[] | undefined {
  return list?.map((x) => trExact(lang, x));
}

/**
 * Reaktiv yordamchi: til o‘zgarsa komponent qayta render bo‘ladi.
 * `tr` — matn/element, `trAll` — jadval ustunlari kabi massivlar.
 */
export function useTr() {
  const lang = useApp((s) => s.lang);
  return useMemo(() => ({
    lang,
    tr: (n: ReactNode) => trNode(lang, n),
    trAll: (l?: string[]) => trList(lang, l),
    /** DataTable ustun sarlavhalari uchun (obyektni o‘zgartirmaydi). */
    col: <T,>(cols: { header: string }[] & T[]) => cols,
  }), [lang]);
}

/**
 * Standart tugmalar va umumiy matnlar — modullarda ko‘p uchraydiganlar.
 * `dict.ts` skripti bu ro‘yxatni `_exact` uchun manba sifatida ishlatadi.
 */
export const COMMON_UI = [
  'Saqlash', 'Bekor qilish', 'Yaratish', 'Tasdiqlash', 'Rad etish', 'O‘chirish', 'Tahrirlash',
  'Qo‘shish', 'Yopish', 'Yuborish', 'Qaytarish', 'Eksport', 'Import', 'Qidirish', 'Filtr',
  'Barchasi', 'Jami', 'Sana', 'Summa', 'Holat', 'Harakatlar', 'Nomi', 'Turi', 'Miqdor',
  'Narx', 'Kompaniya', 'Kontragent', 'Filial', 'Ombor', 'Xodim', 'Loyiha', 'Hisob',
  'Tafsilotlar', 'Tarix', 'Izoh', 'Yangi', 'Qoralama', 'Tasdiq kutilmoqda', 'Tasdiqlangan',
  'Rad etilgan', 'Arxiv', 'Imzolangan', 'To‘langan', 'To‘lanmagan', 'Qisman to‘langan',
  'Bugun', 'Kecha', 'Bu hafta', 'Bu oy', 'O‘tgan oy', 'Bu yil', 'Barcha kompaniyalar',
  'Barcha filiallar', 'Barcha omborlar', 'Oy', 'Chorak', 'Yil', 'Kun', 'Hafta',
  'Daromad', 'Xarajat', 'Foyda', 'Zarar', 'Balans', 'Aktiv', 'Passiv', 'Kapital',
  'Naqd pul', 'Bank', 'Debitorlik', 'Kreditorlik', 'Soliq', 'Byudjet', 'Prognoz',
] as const;
