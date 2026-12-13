import { NextResponse } from 'next/server';
import { requireSessionOrConsoleAdmin } from '@/server/auth/rbac';
import { getAuthorizedDocumentContent } from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: { docId: string } }
) {
  const auth = await requireSessionOrConsoleAdmin(req);
  if (!auth.ok) return auth.response;

  const content = await getAuthorizedDocumentContent({
    docId: context.params.docId,
    actorAccountId: auth.session.accountId,
    actorRoles: auth.session.roles,
  });

  if (!content) {
    // Non-enumerable uniform denial for unknown or unauthorized document IDs (BR01)
    return NextResponse.json(
      { error: 'Not authorized to access this document.', code: 'FORBIDDEN_OWNERSHIP' },
      { status: 403 }
    );
  }

  return new NextResponse(new Uint8Array(content.buffer), {
    status: 200,
    headers: {
      'Content-Type': content.doc.mimeType,
      'Content-Length': String(content.buffer.byteLength),
      'Content-Disposition': `inline; filename="${content.doc.originalFileName}"`,
      'Cache-Control': 'no-store, private',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
