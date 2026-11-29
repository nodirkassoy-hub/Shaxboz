'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SiteHeader, SiteFooter } from '@/components/marketing/SiteChrome';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { useBilling } from '@/lib/billing/store';
import type { OrgType } from '@/lib/config/org';
import { Skeleton } from '@/components/ui';

/**
 * /onboarding — ro‘yxatdan o‘tgandan keyingi qadam.
 * Sessiya yo‘q bo‘lsa — kirish sahifasiga yuboriladi (himoyalangan oqim).
 */
export default function OnboardingPage() {
  const router = useRouter();
  const syncServer = useBilling((s) => s.syncServer);
  const server = useBilling((s) => s.server);
  const account = useBilling((s) => s.account);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    void (async () => {
      if (!server) await syncServer();
      setChecked(true);
    })();
  }, [server, syncServer]);

  useEffect(() => {
    if (checked && server && !server.authenticated) router.replace('/login?next=/onboarding');
  }, [checked, server, router]);

  const type = (account?.org?.type ?? null) as OrgType | null;

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {!checked ? (
          <div className="mx-auto max-w-5xl space-y-3 px-4 py-10"><Skeleton className="h-8 w-64" /><Skeleton className="h-40" /></div>
        ) : (
          <>
            <OnboardingWizard initialType={type} mode="page" />
            <p className="mx-auto max-w-5xl px-4 pb-10 text-center text-[11.5px] text-t3">
              Yordam kerakmi? <Link href="/contact" className="text-accent hover:underline">Biz bilan bog‘laning</Link> — KORPORATIV tarifda sozlashni biz bajaramiz.
            </p>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
