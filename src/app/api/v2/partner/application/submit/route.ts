import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { submitPartnerApplication } from '@/server/partners/repo';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const res = await submitPartnerApplication(auth.session.accountId);
  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, partner: res.partner });
}
