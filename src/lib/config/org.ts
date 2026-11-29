/**
 * ─────────────────────────────────────────────────────────────
 * TASHKILOT TURI — butun mahsulotning o‘qı
 *
 * Tashkilot turi (maktab / kompaniya / zavod / korxona / savdo / xizmat)
 * quyidagilarni **aniqlaydi**:
 *   • onboardingda so‘raladigan savollar (har turga — o‘z savollari),
 *   • yon menyudagi modullar va ularning tartibi,
 *   • standart boshqaruv paneli (KPI to‘plami),
 *   • demo ma’lumot manbai,
 *   • AI tavsiyalari va Xato Radar qoidalari.
 *
 * Bu fayl — yagona manba. Server (`/api/billing/signup`, `settings`) va
 * brauzer bir xil ro‘yxatdan foydalanadi, shuning uchun tur hech qachon
 * "faqat UI'da" qolmaydi.
 * ─────────────────────────────────────────────────────────────
 */
import type { ModuleId } from '@/lib/types';

export type OrgType = 'school' | 'company' | 'factory' | 'enterprise' | 'trading' | 'service';

export interface OrgFieldDef {
  key: string;
  label: string;
  /** `select` uchun variantlar; `number`/`text` uchun bo‘sh. */
  options?: string[];
  kind: 'text' | 'number' | 'select' | 'textarea';
  required?: boolean;
  placeholder?: string;
  hint?: string;
  /** Faqat ba’zi turlarga xos savollar. */
  only?: OrgType[];
}

export interface OrgTypeDef {
  id: OrgType;
  name: string;
  short: string;
  desc: string;
  icon: string;
  /** Demo ma’lumot manbai. */
  demo: 'factory' | 'trade';
  /** Bu tur uchun ochiladigan modullar (tartib muhim — menyu shu tartibda). */
  modules: ModuleId[];
  /** Boshqaruv panelidagi KPI to‘plami. */
  kpis: string[];
  /** Turga xos maydonlar (onboarding 2-qadam). */
  fields: OrgFieldDef[];
  /** AI CFO birinchi navbatda nimaga qaraydi. */
  aiFocus: string[];
  /** Ushbu tur uchun ma’lumot bazasidagi kompaniya turi. */
  companyKind: 'trading' | 'manufacturing' | 'services';
}

const COMMON_FIELDS: OrgFieldDef[] = [
  { key: 'legalName', label: 'Yuridik nomi (shartnomadagi kabi)', kind: 'text', required: true, placeholder: '“Registon Tekstil” MChJ' },
  { key: 'brandName', label: 'Brend nomi', kind: 'text', placeholder: 'Registon' },
  { key: 'stir', label: 'STIR / INN', kind: 'text', placeholder: '301234567', hint: '9 xonali raqam' },
  { key: 'region', label: 'Viloyat / shahar', kind: 'select', options: ['Toshkent sh.', 'Toshkent vil.', 'Samarqand', 'Buxoro', 'Andijon', 'Farg‘ona', 'Namangan', 'Qashqadaryo', 'Surxondaryo', 'Jizzax', 'Sirdaryo', 'Navoiy', 'Xorazm', 'Qoraqalpog‘iston'] },
  { key: 'address', label: 'Manzil', kind: 'text', placeholder: 'Yunusobod tumani, 12-uy' },
  { key: 'phone', label: 'Telefon', kind: 'text', placeholder: '+998 90 123 45 67' },
  { key: 'size', label: 'Tashkilot hajmi', kind: 'select', options: ['1–10 xodim', '11–50 xodim', '51–200 xodim', '201–1000 xodim', '1000+ xodim'] },
  { key: 'employees', label: 'Xodimlar soni', kind: 'number', placeholder: '48' },
  { key: 'branches', label: 'Filiallar soni', kind: 'number', placeholder: '1' },
  { key: 'currency', label: 'Asosiy valyuta', kind: 'select', options: ['UZS', 'USD', 'EUR'] },
  { key: 'fiscalYear', label: 'Moliyaviy yil boshlanishi', kind: 'select', options: ['Yanvar', 'Aprel', 'Iyul', 'Oktyabr'] },
  { key: 'accountingMethod', label: 'Buxgalteriya usuli', kind: 'select', options: ['Hisoblash (akkrual)', 'Kassa (naqd)'] },
  { key: 'taxRegime', label: 'Soliq rejimi', kind: 'select', options: ['Umumiy (QQS to‘lovchi)', 'Soddalashtirilgan', 'Aylanma solig‘i', 'Ro‘yxatdan o‘tmoqda'] },
];

export const ORG_TYPES: OrgTypeDef[] = [
  {
    id: 'school',
    name: 'Maktab / o‘quv markazi',
    short: 'Ta’lim',
    desc: 'O‘quvchilar, guruhlar, o‘qituvchilar, kontrakt to‘lovlari va qarzdorlik nazorati.',
    icon: 'GraduationCap',
    demo: 'trade',
    companyKind: 'services',
    aiFocus: ['Kontrakt to‘lovlari qarzdorligi', 'Guruhlar rentabelligi', 'O‘qituvchilar ish haqi yuki'],
    modules: ['dashboard', 'students', 'finance', 'hr', 'accounting', 'taxes', 'reports', 'ai', 'documents', 'notifications', 'settings'],
    kpis: ['students', 'tuition', 'overdue', 'attendance', 'payroll'],
    fields: [
      { key: 'centerKind', label: 'Ta’lim turi', kind: 'select', options: ['Maktab', 'O‘quv markazi', 'Litsey / kollej', 'Bolalar bog‘chasi', 'Universitet'], required: true },
      { key: 'studentCount', label: 'O‘quvchilar soni', kind: 'number', placeholder: '420', required: true },
      { key: 'groups', label: 'Guruhlar / sinflar soni', kind: 'number', placeholder: '18' },
      { key: 'tuitionMonthly', label: 'Oylik kontrakt (o‘rtacha, so‘m)', kind: 'number', placeholder: '850000', required: true },
      { key: 'termMonths', label: 'O‘quv davri (oy)', kind: 'select', options: ['9 oy', '10 oy', '11 oy', '12 oy'] },
      { key: 'teachers', label: 'O‘qituvchilar soni', kind: 'number', placeholder: '26' },
    ],
  },
  {
    id: 'company',
    name: 'Kompaniya / biznes',
    short: 'Biznes',
    desc: 'To‘liq ERP: buxgalteriya, sotuv, xarid, ombor, ish haqi, soliqlar va moliyaviy hisobotlar.',
    icon: 'Building2',
    demo: 'trade',
    companyKind: 'trading',
    modules: ['dashboard', 'ai', 'approvals', 'accounting', 'finance', 'sales', 'purchasing', 'inventory', 'crm', 'hr', 'taxes', 'assets', 'documents', 'projects', 'reports', 'analytics', 'notifications', 'settings'],
    kpis: ['revenue', 'expenses', 'net', 'cash', 'ar', 'ap'],
    aiFocus: ['Foyda marjasi va xarajat dinamikasi', 'Debitorlik/kreditorlik muddatlari', 'Soliq majburiyatlari'],
    fields: [
      { key: 'activity', label: 'Faoliyat sohasi', kind: 'select', options: ['Savdo', 'Xizmat ko‘rsatish', 'Ishlab chiqarish', 'Qurilish', 'IT / dasturiy ta’minot', 'Logistika', 'Boshqa'], required: true },
      { key: 'revenueMonthly', label: 'Oylik aylanma (so‘m)', kind: 'number', placeholder: '1800000000' },
      { key: 'warehouses', label: 'Omborlar soni', kind: 'number', placeholder: '2' },
      { key: 'vatPayer', label: 'QQS to‘lovchimi?', kind: 'select', options: ['Ha', 'Yo‘q'] },
    ],
  },
  {
    id: 'factory',
    name: 'Zavod / ishlab chiqarish',
    short: 'Ishlab chiqarish',
    desc: 'Ishlab chiqarish buyurtmalari, BOM, xomashyo sarfi, tannarx va smena hisobi.',
    icon: 'Factory',
    demo: 'factory',
    companyKind: 'manufacturing',
    modules: ['dashboard', 'ai', 'manufacturing', 'inventory', 'warehouse', 'purchasing', 'sales', 'accounting', 'finance', 'taxes', 'hr', 'assets', 'documents', 'reports', 'notifications', 'settings'],
    kpis: ['output', 'materialCost', 'unitCost', 'waste', 'capacity'],
    aiFocus: ['Xomashyo tanqisligi', 'Tannarx chetlanishi', 'Brak va chiqindi ulushi'],
    fields: [
      { key: 'productLine', label: 'Ishlab chiqariladigan mahsulot', kind: 'text', placeholder: 'Metall konstruksiya, mebel', required: true },
      { key: 'machines', label: 'Mashina / stanoklar soni', kind: 'number', placeholder: '24' },
      { key: 'shifts', label: 'Smenalar soni', kind: 'select', options: ['1 smena', '2 smena', '3 smena'] },
      { key: 'rawWarehouses', label: 'Xomashyo omborlari', kind: 'number', placeholder: '2' },
      { key: 'costingMethod', label: 'Tannarx usuli', kind: 'select', options: ['O‘rtacha (AVG)', 'FIFO'] },
    ],
  },
  {
    id: 'enterprise',
    name: 'Yirik korxona / guruh',
    short: 'Korporativ',
    desc: 'Bir nechta yuridik shaxs, filiallar, markazlashtirilgan buxgalteriya va konsolidatsiya.',
    icon: 'Building',
    demo: 'factory',
    companyKind: 'manufacturing',
    modules: ['dashboard', 'ai', 'approvals', 'accounting', 'finance', 'reports', 'analytics', 'taxes', 'assets', 'projects', 'sales', 'purchasing', 'inventory', 'warehouse', 'manufacturing', 'hr', 'crm', 'documents', 'notifications', 'settings'],
    kpis: ['groupRevenue', 'consolidated', 'intercompany', 'cash', 'approvals'],
    aiFocus: ['Guruh bo‘yicha konsolidatsiya', 'Ichki aylanma (intercompany)', 'Tasdiqlash zanjiri'],
    fields: [
      { key: 'entityCount', label: 'Yuridik shaxslar soni', kind: 'number', placeholder: '3', required: true },
      { key: 'departments', label: 'Bo‘limlar soni', kind: 'number', placeholder: '12' },
      { key: 'holding', label: 'Guruh / holding nomi', kind: 'text', placeholder: 'Registon Group' },
      { key: 'consolidation', label: 'Konsolidatsiya darajasi', kind: 'select', options: ['Guruh bo‘yicha', 'Yuridik shaxs bo‘yicha', 'Ikkalasi'] },
      { key: 'approvalLevels', label: 'Tasdiqlash bosqichlari', kind: 'select', options: ['1 bosqich', '2 bosqich', '3 bosqich'] },
    ],
  },
  {
    id: 'trading',
    name: 'Savdo / distribyutsiya',
    short: 'Savdo',
    desc: 'Xarid-sotuv, ombor qoldiqlari, narx tarixi, debitorlik va savdo voronkasi.',
    icon: 'Truck',
    demo: 'trade',
    companyKind: 'trading',
    modules: ['dashboard', 'ai', 'sales', 'purchasing', 'inventory', 'warehouse', 'crm', 'finance', 'accounting', 'taxes', 'hr', 'documents', 'reports', 'analytics', 'notifications', 'settings'],
    kpis: ['revenue', 'margin', 'stock', 'ar', 'turnover'],
    aiFocus: ['Ombor qoldig‘i va aylanma', 'Narx marjasi', 'Debitorlik yoshi'],
    fields: [
      { key: 'assortment', label: 'Assortiment (tovar guruhlari)', kind: 'text', placeholder: 'Qurilish materiallari, elektr', required: true },
      { key: 'skus', label: 'SKU / pozitsiyalar soni', kind: 'number', placeholder: '1200' },
      { key: 'suppliers', label: 'Asosiy ta’minotchilar soni', kind: 'number', placeholder: '35' },
      { key: 'warehouses', label: 'Omborlar soni', kind: 'number', placeholder: '3' },
      { key: 'marginPct', label: 'O‘rtacha ustama (%)', kind: 'number', placeholder: '22' },
    ],
  },
  {
    id: 'service',
    name: 'Xizmat ko‘rsatish',
    short: 'Xizmat',
    desc: 'Loyihalar, buyurtmalar, aktlar, mutaxassislar bandligi va xizmat tannarxi.',
    icon: 'Briefcase',
    demo: 'trade',
    companyKind: 'services',
    modules: ['dashboard', 'ai', 'projects', 'sales', 'crm', 'finance', 'accounting', 'taxes', 'hr', 'documents', 'reports', 'analytics', 'notifications', 'settings'],
    kpis: ['revenue', 'projects', 'utilization', 'ar', 'margin'],
    aiFocus: ['Loyiha rentabelligi', 'Mutaxassis bandligi', 'Yakunlanmagan aktlar'],
    fields: [
      { key: 'serviceKind', label: 'Xizmat turi', kind: 'select', options: ['Konsalting', 'Qurilish-montaj', 'Marketing / reklama', 'Transport', 'Ta’mirlash', 'Boshqa'], required: true },
      { key: 'projects', label: 'Faol loyihalar soni', kind: 'number', placeholder: '14' },
      { key: 'hourlyRate', label: 'O‘rtacha soatlik tarif (so‘m)', kind: 'number', placeholder: '120000' },
      { key: 'billable', label: 'Hisoblanadigan mutaxassislar', kind: 'number', placeholder: '9' },
    ],
  },
];

export const ORG_TYPE_MAP: Record<string, OrgTypeDef> = Object.fromEntries(ORG_TYPES.map((t) => [t.id, t]));

export const isOrgType = (v: unknown): v is OrgType => typeof v === 'string' && ORG_TYPES.some((t) => t.id === v);

/** Tur bo‘yicha ochiq modullar (noma’lum tur → umumiy biznes to‘plami). */
export function modulesFor(type: OrgType | null | undefined): ModuleId[] {
  return (type && ORG_TYPE_MAP[type]?.modules) || ORG_TYPE_MAP.company.modules;
}

/** Tur bo‘yicha onboarding maydonlari (umumiy + turga xos). */
export function fieldsFor(type: OrgType): OrgFieldDef[] {
  const own = ORG_TYPES.find((t) => t.id === type)?.fields ?? [];
  return [...own, ...COMMON_FIELDS];
}

/** Onboarding uchun barcha turga xos maydon kalitlari. */
export const ORG_FIELD_KEYS = [...new Set([...ORG_TYPES.flatMap((t) => t.fields.map((f) => f.key)), ...COMMON_FIELDS.map((f) => f.key)])];
