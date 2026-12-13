import { NextResponse } from 'next/server';
import { getServerSession } from '@/server/auth/rbac';
import { runKashiTurn } from '@/server/kashi/orchestrator';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = await getServerSession(req);
  const body = (await req.json().catch(() => null)) as {
    message?: unknown;
    history?: Array<{ role: string; content: string }>;
    city?: unknown;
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

  const result = await runKashiTurn({
    message: body.message,
    history: Array.isArray(body.history) ? body.history : [],
    city: typeof body.city === 'string' ? body.city : 'Varanasi',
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
}
