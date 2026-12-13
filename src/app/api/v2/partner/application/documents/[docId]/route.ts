import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { removePartnerDocument } from '@/server/partners/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(
  req: Request,
  context: { params: { docId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const res = await removePartnerDocument({
    accountId: auth.session.accountId,
    docId: context.params.docId,
  });
  if (!res.ok) {
    return NextResponse.json(
      { ok: false, code: res.code, error: res.error },
      { status: res.code === 'FORBIDDEN_OWNERSHIP' ? 403 : 409 }
    );
  }
  return NextResponse.json({ ok: true });
}
