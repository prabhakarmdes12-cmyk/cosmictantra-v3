import { NextResponse } from 'next/server';
import { ADHYAYAN_JOURNEYS } from '@/lib/granth/adhyayan';
import { getServerSession, requireSession } from '@/server/auth/rbac';
import { enrollOrUpdateAdhyayan, listAdhyayanEnrollments } from '@/server/granth/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const session = await getServerSession(req);
  const enrollments = session ? await listAdhyayanEnrollments(session.accountId) : [];
  return NextResponse.json({
    ok: true,
    signedIn: Boolean(session),
    journeys: ADHYAYAN_JOURNEYS,
    enrollments,
  });
}

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    journeySlug?: string;
    action?: 'ENROLL' | 'COMPLETE_DAY' | 'UPDATE_REMINDER';
    dayNumber?: number;
    reflectionNote?: string;
    remindersEnabled?: boolean;
    preferredTimeIst?: string | null;
    quietHoursStart?: string | null;
    quietHoursEnd?: string | null;
  } | null;

  const journeySlug = typeof body?.journeySlug === 'string' ? body.journeySlug.trim() : '';
  const action = body?.action;
  if (!journeySlug || !action) {
    return NextResponse.json({ ok: false, error: 'journeySlug and action are required' }, { status: 400 });
  }

  const enrollment = await enrollOrUpdateAdhyayan(auth.session.accountId, {
    journeySlug,
    action,
    dayNumber: body?.dayNumber,
    reflectionNote: body?.reflectionNote,
    remindersEnabled: body?.remindersEnabled,
    preferredTimeIst: body?.preferredTimeIst,
    quietHoursStart: body?.quietHoursStart,
    quietHoursEnd: body?.quietHoursEnd,
  });

  if (!enrollment) {
    return NextResponse.json({ ok: false, error: 'Unknown Adhyayan journey' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, enrollment });
}
