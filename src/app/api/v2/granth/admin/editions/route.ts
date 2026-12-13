import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { createEditorialDraft, listEditorialEditions } from '@/server/granth/repo';
import type { GranthRightsStatus } from '@/server/granth/validator';

export const dynamic = 'force-dynamic';

const ADMIN_ROLES = ['ADMIN', 'SUPPORT_OPERATOR'] as const;

export async function GET(req: Request) {
  const auth = await requireRole(req, ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const editions = await listEditorialEditions();
  return NextResponse.json({ ok: true, editions });
}

export async function POST(req: Request) {
  const auth = await requireRole(req, ADMIN_ROLES);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, any> | null;
  if (
    !body?.workSlug ||
    !body?.title ||
    !body?.editionSlug ||
    !body?.payloadJson
  ) {
    return NextResponse.json(
      { ok: false, error: 'workSlug, title, editionSlug, and payloadJson are required.' },
      { status: 400 }
    );
  }

  const edition = await createEditorialDraft(auth.session.accountId, {
    workSlug: String(body.workSlug),
    title: String(body.title),
    titleEn: String(body.titleEn || body.title),
    tradition: String(body.tradition || 'STOTRA'),
    contentType: String(body.contentType || 'STOTRA'),
    editionSlug: String(body.editionSlug),
    editionLabel: String(body.editionLabel || 'Editorial Draft v1'),
    completenessStatus: String(body.completenessStatus || 'FRAGMENTARY'),
    rightsStatus: (body.rightsStatus || 'RIGHTS_PENDING') as GranthRightsStatus,
    licenseSpdx: body.licenseSpdx ? String(body.licenseSpdx) : null,
    rightsHolder: body.rightsHolder ? String(body.rightsHolder) : null,
    rightsSourceUrl: body.rightsSourceUrl ? String(body.rightsSourceUrl) : null,
    attributionText: body.attributionText ? String(body.attributionText) : null,
    expectedVerseCount: Number(body.expectedVerseCount) || 0,
    payloadJson: typeof body.payloadJson === 'string' ? body.payloadJson : JSON.stringify(body.payloadJson),
  });

  return NextResponse.json({ ok: true, edition }, { status: 201 });
}
