import { NextResponse } from 'next/server';
import { clearCookie, loadAccount } from '@/lib/billing/server';
import { audit } from '@/lib/billing/persist';

/** POST /api/billing/logout — sessiya cookie'sini o‘chiradi. */
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const acc = await loadAccount(req);
  if (acc) await audit({ accountId: acc.id, actor: acc.user.email, action: 'auth.logout' });
  return NextResponse.json({ ok: true }, { headers: { 'set-cookie': clearCookie(), 'cache-control': 'no-store' } });
}
