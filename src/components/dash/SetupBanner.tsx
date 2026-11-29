'use client';
/**
 * Onboarding tugallanmagan bo‘lsa — panel tepasida eslatma.
 * Tur tanlanmagan bo‘lsa, ish maydoni mazmuni generic bo‘lib qoladi, shuning
 * uchun foydalanuvchini uydan chiqarib yubormay, bir bosishda ustanovkaga
 * olib boramiz.
 */
import { useRouter } from 'next/navigation';
import { ArrowRight, Building2, Sparkles } from 'lucide-react';
import { useApp } from '@/lib/store';
import { ORG_TYPES } from '@/lib/config/org';
import { Button } from '@/components/ui';

export function SetupBanner() {
  const onboarding = useApp((s) => s.onboarding);
  const orgType = useApp((s) => s.orgType);
  const router = useRouter();
  if (!onboarding.loaded || onboarding.completed) return null;

  const type = ORG_TYPES.find((t) => t.id === orgType);
  const isType = onboarding.needs === 'type';
  return (
    <div className="mb-4 flex flex-col gap-2.5 rounded-2xl border border-accent/40 bg-accent-soft p-3 sm:flex-row sm:items-center">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-white">{isType ? <Building2 className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-t1">
          {isType ? 'Tashkilot turini tanlang' : `${type?.name ?? 'Tashkilot'} ma’lumotlarini to‘ldiring`}
        </p>
        <p className="text-[11.5px] leading-snug text-t2">
          {isType
            ? 'Tur tanlangach modullar, hisobotlar va AI tavsiyalari shu tashkilotga moslanadi.'
            : 'STIR, yuridik nom, faoliyat va soliq rejimi kiritilsa, hisobotlar va soliqlar to‘g‘ri hisoblanadi.'}
        </p>
      </div>
      <Button size="sm" variant="primary" icon={<ArrowRight className="h-3.5 w-3.5" />} onClick={() => router.push('/onboarding')}>
        {isType ? 'Turni tanlash' : 'Davom ettirish'}
      </Button>
    </div>
  );
}
