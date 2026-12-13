import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { submitPujaFulfillmentProof } from '@/server/partners/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  context: { params: { orderId: string } }
) {
  const auth = await requireRole(req, ['PARTNER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ ok: false, code: 'INVALID_MULTIPART', error: 'Multipart form required.' }, { status: 400 });
  }

  const priestNote = String(form.get('priestNote') || '');
  const performedAtIst = String(form.get('performedAtIst') || '');
  const prasadTrackingCode = form.get('prasadTrackingCode') ? String(form.get('prasadTrackingCode')) : null;
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, code: 'FILE_REQUIRED', error: 'Completion proof image or PDF required.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const res = await submitPujaFulfillmentProof({
    accountId: auth.session.accountId,
    orderId: context.params.orderId,
    priestNote,
    performedAtIst,
    prasadTrackingCode,
    originalFileName: file.name || 'proof.png',
    mimeType: file.type || 'image/png',
    buffer,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true, order: res.order, proof: res.proof });
}
