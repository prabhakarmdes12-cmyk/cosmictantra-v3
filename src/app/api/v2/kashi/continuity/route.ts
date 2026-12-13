import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { getSeekerKashiContinuity } from '@/server/kashi/orchestrator';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const continuity = await getSeekerKashiContinuity(
    auth.session.accountId,
    auth.session.roles
  );

  return NextResponse.json({
    ok: true,
    ...continuity,
  });
}
