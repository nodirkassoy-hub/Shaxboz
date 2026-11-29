import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tashkilotni sozlash',
  description: 'Tashkilot turini tanlang va ish muhitini sozlang — menyu, hisobotlar va AI tavsiyalari shunga moslashadi.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
