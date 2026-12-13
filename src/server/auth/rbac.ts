import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { CT_SESSION_COOKIE, verifySessionToken } from './session';
import type { AuthErrorPayload, SessionPrincipal, UserRole } from './types';

function extractCookieFromHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function getRawSessionToken(req?: Request): Promise<string | null> {
  if (req) {
    return extractCookieFromHeader(req.headers.get('cookie'), CT_SESSION_COOKIE);
  }
  try {
    const jar = cookies();
    return jar.get(CT_SESSION_COOKIE)?.value ?? null;
  } catch {
    return null;
  }
}

export async function getServerSession(req?: Request): Promise<SessionPrincipal | null> {
  const token = await getRawSessionToken(req);
  return verifySessionToken(token);
}

export async function requireSession(
  req?: Request
): Promise<
  | { ok: true; session: SessionPrincipal }
  | { ok: false; response: NextResponse<AuthErrorPayload> }
> {
  const session = await getServerSession(req);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHENTICATED' },
        { status: 401 }
      ),
    };
  }
  return { ok: true, session };
}

function authenticateConsoleBridge(
  req: Request | undefined,
  allowedRoles: readonly UserRole[]
): SessionPrincipal | null {
  if (!req) return null;
  if (!allowedRoles.includes('ADMIN') && !allowedRoles.includes('SUPPORT_OPERATOR')) {
    return null;
  }
  const expected = process.env.CT_CONSOLE_ADMIN_SECRET?.trim() || '';
  const provided = req.headers.get('x-chiti-console-secret')?.trim() || '';
  if (!expected || !provided) return null;

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, providedBuf)) return null;

  const actorRaw = (req.headers.get('x-chiti-console-actor') || 'operator')
    .replace(/[^a-zA-Z0-9_.@-]/g, '_')
    .slice(0, 64);

  return {
    sessionId: 'console-bridge',
    accountId: `chiti-console:${actorRaw || 'operator'}`,
    displayName: 'Chiti Console Operator',
    phone: '+910000000000',
    roles: ['ADMIN', 'SUPPORT_OPERATOR'],
    activeRole: 'ADMIN',
    expiresAt: new Date(Date.now() + 60_000),
  };
}

export async function requireRole(
  req: Request | undefined,
  allowedRoles: readonly UserRole[]
): Promise<
  | { ok: true; session: SessionPrincipal }
  | { ok: false; response: NextResponse<AuthErrorPayload> }
> {
  const bridgeSession = authenticateConsoleBridge(req, allowedRoles);
  if (bridgeSession) {
    return { ok: true, session: bridgeSession };
  }

  const auth = await requireSession(req);
  if (!auth.ok) return auth;

  const hasRole = auth.session.roles.some((role) => allowedRoles.includes(role));
  if (!hasRole) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: 'You do not have permission to perform this action',
          code: 'FORBIDDEN_ROLE',
          requiredRoles: allowedRoles,
        },
        { status: 403 }
      ),
    };
  }

  return auth;
}

export async function requireSessionOrConsoleAdmin(
  req?: Request
): Promise<
  | { ok: true; session: SessionPrincipal }
  | { ok: false; response: NextResponse<AuthErrorPayload> }
> {
  const bridgeSession = authenticateConsoleBridge(req, ['ADMIN']);
  if (bridgeSession) {
    return { ok: true, session: bridgeSession };
  }
  return requireSession(req);
}
