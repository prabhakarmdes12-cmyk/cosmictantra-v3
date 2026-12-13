import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { readPujaProofMedia } from '@/server/partners/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: { orderId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const res = await readPujaProofMedia({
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
      'Content-Type': res.proof.mimeType,
      'Content-Disposition': `inline; filename="${res.proof.originalFileName}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
