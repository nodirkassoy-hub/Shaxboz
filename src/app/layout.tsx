import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SITE_URL } from '@/lib/config/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'FINEXPERT — Biznesni boshqarish tizimi: buxgalteriya, savdo, ombor va AI CFO',
    template: '%s · FINEXPERT',
  },
  description:
    'FINEXPERT — O‘zbekiston bizneslari uchun AI bilan boshqariladigan yagona tizim: buxgalteriya, moliya, sotuv, xarid, ombor, ishlab chiqarish, HR, soliqlar va AI CFO. 30 kun bepul, bank kartasi talab qilinmaydi.',
  applicationName: 'FINEXPERT',
  keywords: ['buxgalteriya', 'ERP', 'AI CFO', 'O‘zbekiston', 'soliqlar', 'QQS', 'ombor', 'ishlab chiqarish', 'biznes boshqaruv', 'moliyaviy tahlil'],
  authors: [{ name: 'FINEXPERT' }],
  creator: 'FINEXPERT',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: '16x16 32x32 48x48' }, { url: '/favicon.svg', type: 'image/svg+xml' }],
    shortcut: '/favicon.ico',
    apple: '/apple-icon.png',
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'uz_UZ',
    siteName: 'FINEXPERT',
    title: 'FINEXPERT — butun biznes bitta tizimda',
    description:
      'Buxgalteriya, moliya, sotuv, xarid, ombor, ishlab chiqarish, HR, soliqlar va AI CFO bitta platformada. 30 kun bepul sinov.',
    url: '/',
    images: [{ url: '/og.svg', width: 1200, height: 630, alt: 'FINEXPERT — DATA → AI TAHLIL → QAROR → HARAKAT' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FINEXPERT — butun biznes bitta tizimda',
    description: 'Buxgalteriya, savdo, ombor, ishlab chiqarish va AI CFO bitta tizimda. 30 kun bepul.',
    images: ['/og.svg'],
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#070a12' },
    { media: '(prefers-color-scheme: light)', color: '#f4f6fb' },
  ],
};

/**
 * Mavzuni birinchi bo‘yashdan oldin qo‘llaydi (miltillash yo‘q).
 * Tizim shrifti ishlatiladi — tashqi font so‘rovi yo‘q, birinchi ko‘rinish tez.
 */
const THEME_BOOT = `try{var p=JSON.parse(localStorage.getItem('finexpert.pref.v5')||'{}');var d=p.theme!=='light';document.documentElement.classList.toggle('dark',d);if(p.lang)document.documentElement.lang=p.lang}catch(e){document.documentElement.classList.add('dark')}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
