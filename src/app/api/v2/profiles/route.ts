import { NextResponse } from 'next/server';
import type { PjosRelationshipType } from '@/lib/jyotish/pjosTypes';
import { requireSession } from '@/server/auth/rbac';
import { createAccountProfile, listAccountProfiles } from '@/server/auth/pjosRepo';

const ALLOWED_RELATIONS: ReadonlySet<PjosRelationshipType> = new Set([
  'SELF',
  'GUARDIAN_MANAGED',
  'WITH_CONSENT',
  'IMPORTED_FOR_PRIVATE_ANALYSIS',
]);

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const profiles = await listAccountProfiles(auth.session.accountId);
  return NextResponse.json({ profiles });
}

export async function POST(req: Request) {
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
    relationType?: unknown;
    consentGranted?: unknown;
  } | null;

  if (!body || typeof body.displayName !== 'string' || body.displayName.trim().length < 2) {
    return NextResponse.json(
      { error: 'Display name (minimum 2 characters) is required.', code: 'INVALID_INPUT' },
      { status: 400 }
    );
  }

  const relationType: PjosRelationshipType =
    typeof body.relationType === 'string' &&
    ALLOWED_RELATIONS.has(body.relationType as PjosRelationshipType)
      ? (body.relationType as PjosRelationshipType)
      : 'SELF';

  const profile = await createAccountProfile({
    accountId: auth.session.accountId,
    displayName: body.displayName,
    birthDate: typeof body.birthDate === 'string' && body.birthDate ? body.birthDate : null,
    birthTime: typeof body.birthTime === 'string' && body.birthTime ? body.birthTime : null,
    birthPlace: typeof body.birthPlace === 'string' && body.birthPlace ? body.birthPlace : null,
    birthLat: typeof body.birthLat === 'number' ? body.birthLat : null,
    birthLon: typeof body.birthLon === 'number' ? body.birthLon : null,
    isMinor: Boolean(body.isMinor) || relationType === 'GUARDIAN_MANAGED',
    relationType,
    consentGranted: Boolean(body.consentGranted),
  });

  return NextResponse.json({ ok: true, profile }, { status: 201 });
}
