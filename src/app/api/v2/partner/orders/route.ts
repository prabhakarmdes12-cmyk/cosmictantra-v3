import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { listPartnerPujaOrders } from '@/server/partners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['PARTNER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const orders = await listPartnerPujaOrders(auth.session.accountId);
  return NextResponse.json({ ok: true, orders });
}
