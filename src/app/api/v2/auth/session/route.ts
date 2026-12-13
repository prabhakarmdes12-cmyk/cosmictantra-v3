import { NextResponse } from 'next/server';
import { getServerSession } from '@/server/auth/rbac';

export async function GET(req: Request) {
  const session = await getServerSession(req);
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null }, { status: 200 });
  }
  return NextResponse.json(
    {
      authenticated: true,
      session: {
        sessionId: session.sessionId,
        accountId: session.accountId,
        displayName: session.displayName,
        phone: session.phone,
        roles: session.roles,
        activeRole: session.activeRole,
        expiresAt: session.expiresAt.toISOString(),
      },
    },
    { status: 200 }
  );
}
