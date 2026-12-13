import { NextResponse } from 'next/server';
import { getApprovedAstrologerPublicProfile } from '@/server/bookings/repo';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: { id: string } }
) {
  const profile = await getApprovedAstrologerPublicProfile(context.params.id);
  if (!profile) {
    return NextResponse.json(
      { ok: false, code: 'NOT_FOUND', error: 'Verified astrologer not found.' },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true, astrologer: profile });
}
