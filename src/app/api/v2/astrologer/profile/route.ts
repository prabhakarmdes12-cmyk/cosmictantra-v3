import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import {
  getApplicationByAccount,
  updateApprovedPractitionerProfile,
} from '@/server/practitioners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const bundle = await getApplicationByAccount(auth.session.accountId);
  if (!bundle.consultant) {
    return NextResponse.json(
      { ok: false, code: 'NOT_FOUND', error: 'Practitioner profile not found.' },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true, consultant: bundle.consultant });
}

export async function PATCH(req: Request) {
  const auth = await requireRole(req, ['ASTROLOGER', 'ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'Profile patch body is required.' },
      { status: 400 }
    );
  }

  const res = await updateApprovedPractitionerProfile({
    accountId: auth.session.accountId,
    displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
    biography: body.biography !== undefined ? (body.biography as string | null) : undefined,
    languages: Array.isArray(body.languages) ? (body.languages as string[]) : undefined,
    expertise: Array.isArray(body.expertise) ? (body.expertise as string[]) : undefined,
    pricePerSession: typeof body.pricePerSession === 'number' ? body.pricePerSession : undefined,
    durationMinutes: typeof body.durationMinutes === 'number' ? body.durationMinutes : undefined,
    fullName: typeof body.fullName === 'string' ? body.fullName : undefined,
    qualifications:
      body.qualifications !== undefined ? (body.qualifications as string | null) : undefined,
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, code: res.code, error: res.error }, { status: res.status });
  }
  return NextResponse.json(res);
}
