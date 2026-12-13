import { NextResponse } from 'next/server';
import { requireRole } from '@/server/auth/rbac';
import { grantAccountRole } from '@/server/auth/session';
import { USER_ROLES, type UserRole } from '@/server/auth/types';

export async function GET(req: Request) {
  const auth = await requireRole(req, ['ADMIN']);
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    ok: true,
    actorAccountId: auth.session.accountId,
    availableRoles: USER_ROLES,
  });
}

export async function POST(req: Request) {
  const auth = await requireRole(req, ['ADMIN']);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    accountId?: unknown;
    role?: unknown;
  } | null;

  if (
    !body ||
    typeof body.accountId !== 'string' ||
    typeof body.role !== 'string' ||
    !USER_ROLES.includes(body.role as UserRole)
  ) {
    return NextResponse.json(
      { error: 'Valid accountId and role are required.', code: 'INVALID_INPUT' },
      { status: 400 }
    );
  }

  await grantAccountRole({
    accountId: body.accountId,
    role: body.role as UserRole,
    grantedBy: auth.session.accountId,
  });

  return NextResponse.json({ ok: true, accountId: body.accountId, role: body.role });
}
