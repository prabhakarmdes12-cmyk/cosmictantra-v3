import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { addApplicationDocument } from '@/server/practitioners/repo';
import type { VerificationDocumentType } from '@/server/practitioners/types';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_FORM', error: 'Multipart form data required.' },
      { status: 400 }
    );
  }

  const docTypeRaw = formData.get('docType');
  const file = formData.get('file');

  if (typeof docTypeRaw !== 'string' || !(file instanceof File)) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'Both docType and file are required.' },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const result = await addApplicationDocument({
    accountId: auth.session.accountId,
    phone: auth.session.phone || '',
    docType: docTypeRaw as VerificationDocumentType,
    originalFileName: file.name || 'document',
    mimeType: file.type || 'application/octet-stream',
    buffer,
  });

  if (!result.ok) {
    const status = result.code === 'APPLICATION_LOCKED' ? 409 : 400;
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status }
    );
  }

  return NextResponse.json({ ok: true, document: result.document }, { status: 201 });
}
