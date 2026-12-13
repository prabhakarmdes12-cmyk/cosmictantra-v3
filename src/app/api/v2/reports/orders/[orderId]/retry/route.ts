import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { retryReportGeneration } from '@/server/reports/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(
  req: Request,
  context: { params: { orderId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const res = await retryReportGeneration({
    orderId: context.params.orderId,
    seekerAccountId: auth.session.accountId,
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true, order: res.order });
}
