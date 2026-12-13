import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { removeApplicationDocument } from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function DELETE(
  req: Request,
  context: { params: { docId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const result = await removeApplicationDocument({
    accountId: auth.session.accountId,
    docId: context.params.docId,
  });

  if (!result.ok) {
    const status = result.code === 'APPLICATION_LOCKED' ? 409 : 403;
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status }
    );
  }

  return NextResponse.json({ ok: true, deletedDocId: context.params.docId });
}
