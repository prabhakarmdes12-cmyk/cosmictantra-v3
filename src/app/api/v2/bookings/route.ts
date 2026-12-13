import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { createConsultationBooking, listBookingsForSeeker } from '@/server/bookings/repo';
import type { ConsultationChannel } from '@/server/bookings/types';

export const dynamic = 'force-dynamic';

const CHANNELS: ReadonlySet<ConsultationChannel> = new Set(['VIDEO', 'AUDIO', 'CHAT']);

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const bookings = await listBookingsForSeeker(auth.session.accountId);
  return NextResponse.json({ ok: true, bookings });
}

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object' || typeof body.practitionerId !== 'string') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'practitionerId and slotStartIso are required.' },
      { status: 400 }
    );
  }

  const channelRaw = typeof body.channel === 'string' ? body.channel.toUpperCase() : 'VIDEO';
  const channel: ConsultationChannel = CHANNELS.has(channelRaw as ConsultationChannel)
    ? (channelRaw as ConsultationChannel)
    : 'VIDEO';

  const result = await createConsultationBooking({
    seekerAccountId: auth.session.accountId,
    seekerPhone: auth.session.phone,
    practitionerId: body.practitionerId.trim(),
    channel,
    slotStartIso: typeof body.slotStartIso === 'string' ? body.slotStartIso : '',
    pjosPersonId: typeof body.pjosPersonId === 'string' ? body.pjosPersonId : null,
    customerName: typeof body.customerName === 'string' ? body.customerName : undefined,
    customerEmail: typeof body.customerEmail === 'string' ? body.customerEmail : null,
    customerQuestion: typeof body.customerQuestion === 'string' ? body.customerQuestion : '',
    birthDate: typeof body.birthDate === 'string' ? body.birthDate : undefined,
    birthTime: typeof body.birthTime === 'string' ? body.birthTime : undefined,
    birthCity: typeof body.birthCity === 'string' ? body.birthCity : undefined,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      booking: result.booking,
      feeBreakdown: result.feeBreakdown,
    },
    { status: 201 }
  );
}
