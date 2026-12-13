import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { listApplicationsForAdmin } from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['ADMIN', 'SUPPORT_OPERATOR']);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const status = (searchParams.get('status') ?? '').trim() || undefined;
  const applications = await listApplicationsForAdmin(status);

  return NextResponse.json({
    ok: true,
    count: applications.length,
    applications,
  });
}
