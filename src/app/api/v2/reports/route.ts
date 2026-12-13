import { NextResponse } from 'next/server';
import { getServerSession } from '@/server/auth/rbac';
import { ensureDefaultReportCatalog, listReportOrdersForSeeker } from '@/server/reports/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const [session, catalog] = await Promise.all([
    getServerSession(req).catch(() => null),
    ensureDefaultReportCatalog(),
  ]);

  const orders = session ? await listReportOrdersForSeeker(session.accountId) : [];
  return NextResponse.json({
    ok: true,
    authenticated: Boolean(session),
    catalog,
    orders,
  });
}
