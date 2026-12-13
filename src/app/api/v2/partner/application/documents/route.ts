import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { uploadPartnerDocument } from '@/server/partners/repo';
import type { PartnerVerificationDocType } from '@/server/partners/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ ok: false, code: 'INVALID_MULTIPART', error: 'Multipart form required.' }, { status: 400 });
  }

  const docType = String(form.get('docType') || '') as PartnerVerificationDocType;
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, code: 'FILE_REQUIRED', error: 'Document file is required.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const res = await uploadPartnerDocument({
    accountId: auth.session.accountId,
    phone: auth.session.phone || '',
    docType,
    originalFileName: file.name || 'document.pdf',
    mimeType: file.type || 'application/pdf',
    buffer,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, document: res.document }, { status: 201 });
}
