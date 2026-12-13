import { NextResponse } from 'next/server';
import { requireSessionOrConsoleAdmin } from '@/server/auth/rbac';
import { readPartnerDocumentFile } from '@/server/partners/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: { docId: string } }
) {
  const auth = await requireSessionOrConsoleAdmin(req);
  if (!auth.ok) return auth.response;

  const res = await readPartnerDocumentFile({
    docId: context.params.docId,
    callerAccountId: auth.session.accountId,
    callerRoles: auth.session.roles,
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }

  return new NextResponse(new Uint8Array(res.bytes), {
    status: 200,
    headers: {
      'Content-Type': res.doc.mimeType,
      'Content-Disposition': `inline; filename="${res.doc.originalFileName}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
