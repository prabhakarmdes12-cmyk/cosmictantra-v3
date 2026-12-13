import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { transitionEditorialEdition } from '@/server/granth/repo';

export const dynamic = 'force-dynamic';

const ADMIN_ROLES = ['ADMIN', 'SUPPORT_OPERATOR'] as const;

export async function POST(
  req: Request,
  context: { params: { id: string } }
) {
  const auth = await requireRole(req, ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    action?: 'VALIDATE' | 'SCHOLAR_REVIEW' | 'PUBLISH' | 'ROLLBACK';
    note?: string;
  } | null;

  const action = body?.action;
  if (!action || !['VALIDATE', 'SCHOLAR_REVIEW', 'PUBLISH', 'ROLLBACK'].includes(action)) {
    return NextResponse.json(
      { ok: false, error: 'action must be VALIDATE | SCHOLAR_REVIEW | PUBLISH | ROLLBACK' },
      { status: 400 }
    );
  }

  const result = await transitionEditorialEdition(auth.session.accountId, context.params.id, action, body?.note);
  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: result.code,
        error: result.error,
        validationReport: result.validationReport ?? null,
      },
      { status: result.status }
    );
  }

  return NextResponse.json({ ok: true, edition: result.edition });
}
