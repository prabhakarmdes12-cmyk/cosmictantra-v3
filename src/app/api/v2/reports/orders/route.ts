import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { createReportOrder } from '@/server/reports/repo';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.productSlugOrId !== 'string') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'productSlugOrId is required.' },
      { status: 400 }
    );
  }

  const res = await createReportOrder({
    seekerAccountId: auth.session.accountId,
    productSlugOrId: body.productSlugOrId,
    locale: typeof body.locale === 'string' ? body.locale : undefined,
    personId: typeof body.personId === 'string' ? body.personId : null,
    partnerPersonId: typeof body.partnerPersonId === 'string' ? body.partnerPersonId : null,
    subjectName: typeof body.subjectName === 'string' ? body.subjectName : undefined,
    birthDate: typeof body.birthDate === 'string' ? body.birthDate : undefined,
    birthTime: typeof body.birthTime === 'string' ? body.birthTime : undefined,
    birthPlace: typeof body.birthPlace === 'string' ? body.birthPlace : undefined,
    partnerBirthDate: typeof body.partnerBirthDate === 'string' ? body.partnerBirthDate : undefined,
    partnerBirthTime: typeof body.partnerBirthTime === 'string' ? body.partnerBirthTime : undefined,
    partnerBirthPlace: typeof body.partnerBirthPlace === 'string' ? body.partnerBirthPlace : undefined,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true, order: res.order, product: res.product }, { status: 201 });
}
