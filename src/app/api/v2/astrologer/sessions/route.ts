import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { listSessionsForAstrologer } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const sessions = await listSessionsForAstrologer(auth.session.accountId);
  return NextResponse.json({ ok: true, sessions });
}
