import { NextResponse } from 'next/server';
import { getServerSession } from '@/server/auth/rbac';
import { runKashiTurn, type KashiTurnInput } from '@/server/kashi/orchestrator';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = await getServerSession(req);
  const body = (await req.json().catch(() => null)) as {
    message?: unknown;
    history?: Array<{ role: string; content: string }>;
    city?: unknown;
    panchangContext?: KashiTurnInput['panchangContext'];
    lang?: unknown;
    conversationMode?: unknown;
    offerShownInSession?: unknown;
    personId?: unknown;
    profileConsentGranted?: unknown;
    readingSession?: unknown;
  } | null;

  if (!body || typeof body.message !== 'string' || !body.message.trim()) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'message is required.' },
      { status: 400 }
    );
  }

  const modeRaw = body.conversationMode;
  const conversationMode =
    modeRaw === 'conversation-only' || modeRaw === 'silent' || modeRaw === 'verse-with-meaning'
      ? modeRaw
      : 'verse-with-meaning';

  try {
    const result = await runKashiTurn({
      message: body.message,
      history: Array.isArray(body.history) ? body.history : [],
      city: typeof body.city === 'string' ? body.city : 'Varanasi',
      panchangContext: body.panchangContext,
      lang: body.lang === 'en' ? 'en' : 'hi',
      conversationMode,
      offerShownInSession: Boolean(body.offerShownInSession),
      personId: typeof body.personId === 'string' ? body.personId : null,
      profileConsentGranted: Boolean(body.profileConsentGranted),
      readingSession: body.readingSession,
      session,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, code: result.code, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result);
  } catch (error: any) {
    const code = typeof error?.code === 'string' ? error.code : 'KASHI_CALCULATION_FAILED';
    const isCivilTimeError = code.startsWith('CIVIL_TIME_') || code === 'LOCATION_UNRESOLVED';
    return NextResponse.json(
      { ok: false, code, error: isCivilTimeError ? error.message : 'Unable to process Kashi query.' },
      { status: isCivilTimeError ? 422 : 500 }
    );
  }
}
