/**
 * ─────────────────────────────────────────────────────────────
 * BREND — yagona manba
 *
 * Mahsulot nomi, shiori va qisqartmalar shu yerda. Nomni o‘zgartirish
 * kerak bo‘lsa faqat shu fayl tahrirlanadi; qolgan matnlar `brand.*`
 * kalitlari orqali keladi.
 *
 * Diqqat: bu **mahsulot brendi**. Mijoz kompaniyalarining nomlari
 * (`BALANS GROUP` demo holdingi, `Balans Trading` va h.k.) — bu mijoz
 * ma’lumoti, ular almashtirilmaydi.
 * ─────────────────────────────────────────────────────────────
 */

export const BRAND = {
  /** Mahsulot nomi (lotin yozuvida, logotipda shu ishlatiladi). */
  name: 'FINEXPERT',
  /** Ba’zi joylarda kichik harf uslubi kerak bo‘ladi. */
  nameUpper: 'FINEXPERT',
  /** Shior — ingliz tilida, brend elementi sifatida tarjima qilinmaydi. */
  tagline: 'Smart Finance. Intelligent Business.',
  /** Mahsulot tavsifi (meta, footer). */
  taglineUz: 'Aqlli moliya. Intellektual biznes.',
  /** Qisqa nom (mobil, kichik joylar). */
  short: 'FINEXPERT',
  /** AI yordamchining nomi — mahsulot ichida alohida brend. */
  ai: 'AI CFO',
  /** Huquqiy egasi. */
  company: 'FINEXPERT',
  domain: 'finexpert.uz',
  email: 'hello@finexpert.uz',
  supportEmail: 'support@finexpert.uz',
} as const;

/** Yordamchi: `"FINEXPERT — ..."` kabi sarlavhalar uchun. */
export const withBrand = (text: string) => `${BRAND.name} — ${text}`;
