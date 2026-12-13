import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { downloadReportPdf } from '@/server/reports/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: { orderId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const res = await downloadReportPdf({
    orderId: context.params.orderId,
    callerAccountId: auth.session.accountId,
    callerRoles: auth.session.roles,
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }

  return new NextResponse(new Uint8Array(res.bytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Length': String(res.bytes.byteLength),
      'Content-Disposition': `attachment; filename="${res.order.fileName || 'CosmicTantra_Report.pdf'}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
