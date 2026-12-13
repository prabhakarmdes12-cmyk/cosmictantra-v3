import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import {
  deleteAccountProfileById,
  getAccountProfileById,
  updateAccountProfileById,
} from '@/server/auth/pjosRepo';

export async function GET(
  req: Request,
  context: { params: { personId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const result = await getAccountProfileById(auth.session.accountId, context.params.personId);
  if (!result.decision.allowed || !result.profile) {
    // Identical status and message for unknown IDs and non-owned IDs prevents enumeration.
    return NextResponse.json(
      { error: 'Not authorized to access this profile.', code: 'FORBIDDEN_OWNERSHIP' },
      { status: 403 }
    );
  }

  return NextResponse.json({ profile: result.profile });
}

export async function PATCH(
  req: Request,
  context: { params: { personId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    displayName?: unknown;
    birthDate?: unknown;
    birthTime?: unknown;
    birthPlace?: unknown;
    birthLat?: unknown;
    birthLon?: unknown;
    isMinor?: unknown;
  } | null;

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request payload.', code: 'INVALID_INPUT' }, { status: 400 });
  }

  const patch: Parameters<typeof updateAccountProfileById>[2] = {};
  if (typeof body.displayName === 'string' && body.displayName.trim().length >= 2) {
    patch.displayName = body.displayName;
  }
  if (typeof body.birthDate === 'string' || body.birthDate === null) {
    patch.birthDate = body.birthDate;
  }
  if (typeof body.birthTime === 'string' || body.birthTime === null) {
    patch.birthTime = body.birthTime;
  }
  if (typeof body.birthPlace === 'string' || body.birthPlace === null) {
    patch.birthPlace = body.birthPlace;
  }
  if (typeof body.birthLat === 'number' || body.birthLat === null) {
    patch.birthLat = body.birthLat;
  }
  if (typeof body.birthLon === 'number' || body.birthLon === null) {
    patch.birthLon = body.birthLon;
  }
  if (typeof body.isMinor === 'boolean') {
    patch.isMinor = body.isMinor;
  }

  const result = await updateAccountProfileById(auth.session.accountId, context.params.personId, patch);
  if (!result.decision.allowed || !result.profile) {
    return NextResponse.json(
      { error: 'Not authorized to update this profile.', code: 'FORBIDDEN_OWNERSHIP' },
      { status: 403 }
    );
  }

  return NextResponse.json({ ok: true, profile: result.profile });
}

export async function DELETE(
  req: Request,
  context: { params: { personId: string } }
) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const decision = await deleteAccountProfileById(auth.session.accountId, context.params.personId);
  if (!decision.allowed) {
    return NextResponse.json(
      { error: 'Not authorized to delete this profile.', code: 'FORBIDDEN_OWNERSHIP' },
      { status: 403 }
    );
  }

  return NextResponse.json({ ok: true, deletedPersonId: context.params.personId });
}
