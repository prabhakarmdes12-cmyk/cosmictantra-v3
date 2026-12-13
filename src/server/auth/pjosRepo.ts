import { db } from '@/lib/db';
import {
  checkOwnership,
  type AccessAction,
  type AccessDecision,
  type OwnershipRepository,
  type PjosGrantRow,
  type PjosPersonRow,
  type PjosRelationshipRow,
} from '@/lib/pjos/ownershipGuard';
import type { PjosRelationshipType, PjosSensitivity } from '@/lib/jyotish/pjosTypes';
import { assertDbOrMemoryAllowed, getV2MemoryState } from './store';

export interface ProfileRecord {
  id: string;
  displayName: string;
  birthDate: string | null;
  birthTime: string | null;
  birthPlace: string | null;
  birthLat: number | null;
  birthLon: number | null;
  isMinor: boolean;
  relationType: PjosRelationshipType;
  createdAt?: string;
}

class PrismaOwnershipRepo implements OwnershipRepository {
  async getPerson(personId: string): Promise<PjosPersonRow | null> {
    const row = await db.pjosPerson.findUnique({
      where: { id: personId },
      select: { id: true, isMinor: true },
    });
    return row ?? null;
  }

  async findRelationship(personId: string, accountId: string): Promise<PjosRelationshipRow | null> {
    const row = await db.pjosPersonRelationship.findUnique({
      where: { accountId_personId: { accountId, personId } },
    });
    if (!row) return null;
    return {
      personId: row.personId,
      relationType: row.relationType,
      guardianRole: row.guardianRole ?? null,
      isActive: row.isActive,
    };
  }

  async findGrantsForPerson(personId: string): Promise<PjosGrantRow[]> {
    return db.pjosAccessGrant.findMany({ where: { personId } }) as Promise<PjosGrantRow[]>;
  }

  async countActiveConsents(personId: string, sensitivity: PjosSensitivity): Promise<number> {
    const latest = await db.pjosConsentRecord.findFirst({
      where: { personId, sensitivity },
      orderBy: { grantedAt: 'desc' },
    });
    if (!latest) return 0;
    return latest.status === 'GRANTED' && !latest.revokedAt ? 1 : 0;
  }
}

class MemoryOwnershipRepo implements OwnershipRepository {
  async getPerson(personId: string): Promise<PjosPersonRow | null> {
    const p = getV2MemoryState().identity.persons.get(personId);
    return p ? { id: p.id, isMinor: p.isMinor } : null;
  }

  async findRelationship(personId: string, accountId: string): Promise<PjosRelationshipRow | null> {
    const rel = await getV2MemoryState().identity.findRelationship(accountId, personId);
    if (!rel) return null;
    return {
      personId: rel.personId,
      relationType: rel.relationType,
      guardianRole: null,
      isActive: rel.isActive,
    };
  }

  async findGrantsForPerson(personId: string): Promise<PjosGrantRow[]> {
    return getV2MemoryState().pjosGrants.filter((g) => g.personId === personId);
  }

  async countActiveConsents(personId: string, sensitivity: PjosSensitivity): Promise<number> {
    const records = getV2MemoryState().identity.consents.filter(
      (c) => c.personId === personId && c.sensitivity === sensitivity
    );
    return records.length > 0 ? 1 : 0;
  }
}

export function getOwnershipRepository(): OwnershipRepository {
  return assertDbOrMemoryAllowed() ? new PrismaOwnershipRepo() : new MemoryOwnershipRepo();
}

export async function authorizePersonAccess(input: {
  accountId: string;
  personId: string;
  action: AccessAction;
  sensitivity?: PjosSensitivity;
}): Promise<AccessDecision> {
  return checkOwnership(
    getOwnershipRepository(),
    { accountId: input.accountId, isProfessional: false },
    {
      personId: input.personId,
      action: input.action,
      sensitivity: input.sensitivity ?? 'PERSONAL_ASTROLOGY',
    }
  );
}

export async function listAccountProfiles(accountId: string): Promise<ProfileRecord[]> {
  if (assertDbOrMemoryAllowed()) {
    const rels = await db.pjosPersonRelationship.findMany({
      where: { accountId, isActive: true },
      include: { person: true },
      orderBy: { createdAt: 'asc' },
    });
    return rels.map((r: any) => ({
      id: r.person.id,
      displayName: r.person.displayName,
      birthDate: r.person.birthDate ? new Date(r.person.birthDate).toISOString().slice(0, 10) : null,
      birthTime: r.person.birthTime ?? null,
      birthPlace: r.person.birthPlace ?? null,
      birthLat: r.person.birthLat ?? null,
      birthLon: r.person.birthLon ?? null,
      isMinor: r.person.isMinor,
      relationType: r.relationType,
    }));
  }

  const mem = getV2MemoryState();
  const rels = await mem.identity.listRelationships(accountId);
  const profiles: ProfileRecord[] = [];
  for (const rel of rels) {
    if (!rel.isActive) continue;
    const p = await mem.identity.getPerson(rel.personId);
    if (!p) continue;
    profiles.push({
      id: p.id,
      displayName: p.displayName,
      birthDate: p.birthDate ? p.birthDate.toISOString().slice(0, 10) : null,
      birthTime: p.birthTime,
      birthPlace: p.birthPlace,
      birthLat: p.birthLat,
      birthLon: p.birthLon,
      isMinor: p.isMinor,
      relationType: rel.relationType,
    });
  }
  return profiles;
}

export async function createAccountProfile(input: {
  accountId: string;
  displayName: string;
  birthDate?: string | null;
  birthTime?: string | null;
  birthPlace?: string | null;
  birthLat?: number | null;
  birthLon?: number | null;
  isMinor?: boolean;
  relationType?: PjosRelationshipType;
  consentGranted?: boolean;
}): Promise<ProfileRecord> {
  const parsedBirthDate = input.birthDate ? new Date(input.birthDate) : null;
  const relationType: PjosRelationshipType = input.relationType ?? 'SELF';
  const now = new Date();

  if (assertDbOrMemoryAllowed()) {
    const person = await db.pjosPerson.create({
      data: {
        displayName: input.displayName.trim(),
        birthDate: parsedBirthDate,
        birthTime: input.birthTime ?? null,
        birthPlace: input.birthPlace ?? null,
        birthLat: input.birthLat ?? null,
        birthLon: input.birthLon ?? null,
        isMinor: Boolean(input.isMinor),
      },
    });
    await db.pjosPersonRelationship.create({
      data: {
        accountId: input.accountId,
        personId: person.id,
        relationType,
        isActive: true,
      },
    });
    if (input.consentGranted) {
      await db.pjosConsentRecord.create({
        data: {
          personId: person.id,
          accountId: input.accountId,
          sensitivity: 'PERSONAL_ASTROLOGY',
          status: 'GRANTED',
          purpose: 'V2_PROFILE_BIRTH_CHART',
          version: '2.0',
          grantedAt: now,
        },
      });
    }
    return {
      id: person.id,
      displayName: person.displayName,
      birthDate: person.birthDate ? person.birthDate.toISOString().slice(0, 10) : null,
      birthTime: person.birthTime,
      birthPlace: person.birthPlace,
      birthLat: person.birthLat,
      birthLon: person.birthLon,
      isMinor: person.isMinor,
      relationType,
    };
  }

  const mem = getV2MemoryState();
  const person = await mem.identity.createPerson({
    displayName: input.displayName.trim(),
    birthDate: parsedBirthDate,
    birthTime: input.birthTime ?? null,
    birthPlace: input.birthPlace ?? null,
    birthLat: input.birthLat ?? null,
    birthLon: input.birthLon ?? null,
    isMinor: Boolean(input.isMinor),
  });
  await mem.identity.createRelationship({
    accountId: input.accountId,
    personId: person.id,
    relationType,
  });
  if (input.consentGranted) {
    await mem.identity.recordConsent({
      personId: person.id,
      accountId: input.accountId,
      sensitivity: 'PERSONAL_ASTROLOGY',
      purpose: 'V2_PROFILE_BIRTH_CHART',
      version: '2.0',
      now,
    });
  }

  return {
    id: person.id,
    displayName: person.displayName,
    birthDate: person.birthDate ? person.birthDate.toISOString().slice(0, 10) : null,
    birthTime: person.birthTime,
    birthPlace: person.birthPlace,
    birthLat: person.birthLat,
    birthLon: person.birthLon,
    isMinor: person.isMinor,
    relationType,
  };
}

export async function getAccountProfileById(
  accountId: string,
  personId: string
): Promise<{ decision: AccessDecision; profile?: ProfileRecord }> {
  const decision = await authorizePersonAccess({ accountId, personId, action: 'READ' });
  if (!decision.allowed) return { decision };

  if (assertDbOrMemoryAllowed()) {
    const person = await db.pjosPerson.findUnique({ where: { id: personId } });
    if (!person) return { decision: { allowed: false, reason: 'UNKNOWN_PERSON', path: 'NONE' } };
    const rel = await db.pjosPersonRelationship.findUnique({
      where: { accountId_personId: { accountId, personId } },
    });
    return {
      decision,
      profile: {
        id: person.id,
        displayName: person.displayName,
        birthDate: person.birthDate ? person.birthDate.toISOString().slice(0, 10) : null,
        birthTime: person.birthTime,
        birthPlace: person.birthPlace,
        birthLat: person.birthLat,
        birthLon: person.birthLon,
        isMinor: person.isMinor,
        relationType: rel?.relationType ?? 'SELF',
      },
    };
  }

  const mem = getV2MemoryState();
  const person = await mem.identity.getPerson(personId);
  if (!person) return { decision: { allowed: false, reason: 'UNKNOWN_PERSON', path: 'NONE' } };
  const rel = await mem.identity.findRelationship(accountId, personId);
  return {
    decision,
    profile: {
      id: person.id,
      displayName: person.displayName,
      birthDate: person.birthDate ? person.birthDate.toISOString().slice(0, 10) : null,
      birthTime: person.birthTime,
      birthPlace: person.birthPlace,
      birthLat: person.birthLat,
      birthLon: person.birthLon,
      isMinor: person.isMinor,
      relationType: rel?.relationType ?? 'SELF',
    },
  };
}

export async function updateAccountProfileById(
  accountId: string,
  personId: string,
  patch: Partial<{
    displayName: string;
    birthDate: string | null;
    birthTime: string | null;
    birthPlace: string | null;
    birthLat: number | null;
    birthLon: number | null;
    isMinor: boolean;
  }>
): Promise<{ decision: AccessDecision; profile?: ProfileRecord }> {
  const decision = await authorizePersonAccess({ accountId, personId, action: 'WRITE' });
  if (!decision.allowed) return { decision };

  const parsedBirthDate =
    patch.birthDate === undefined ? undefined : patch.birthDate ? new Date(patch.birthDate) : null;

  if (assertDbOrMemoryAllowed()) {
    const updated = await db.pjosPerson.update({
      where: { id: personId },
      data: {
        ...(patch.displayName !== undefined ? { displayName: patch.displayName.trim() } : {}),
        ...(parsedBirthDate !== undefined ? { birthDate: parsedBirthDate } : {}),
        ...(patch.birthTime !== undefined ? { birthTime: patch.birthTime } : {}),
        ...(patch.birthPlace !== undefined ? { birthPlace: patch.birthPlace } : {}),
        ...(patch.birthLat !== undefined ? { birthLat: patch.birthLat } : {}),
        ...(patch.birthLon !== undefined ? { birthLon: patch.birthLon } : {}),
        ...(patch.isMinor !== undefined ? { isMinor: patch.isMinor } : {}),
      },
    });
    const rel = await db.pjosPersonRelationship.findUnique({
      where: { accountId_personId: { accountId, personId } },
    });
    return {
      decision,
      profile: {
        id: updated.id,
        displayName: updated.displayName,
        birthDate: updated.birthDate ? updated.birthDate.toISOString().slice(0, 10) : null,
        birthTime: updated.birthTime,
        birthPlace: updated.birthPlace,
        birthLat: updated.birthLat,
        birthLon: updated.birthLon,
        isMinor: updated.isMinor,
        relationType: rel?.relationType ?? 'SELF',
      },
    };
  }

  const mem = getV2MemoryState();
  const existing = await mem.identity.getPerson(personId);
  if (!existing) return { decision: { allowed: false, reason: 'UNKNOWN_PERSON', path: 'NONE' } };
  if (patch.displayName !== undefined) existing.displayName = patch.displayName.trim();
  if (parsedBirthDate !== undefined) existing.birthDate = parsedBirthDate;
  if (patch.birthTime !== undefined) existing.birthTime = patch.birthTime;
  if (patch.birthPlace !== undefined) existing.birthPlace = patch.birthPlace;
  if (patch.birthLat !== undefined) existing.birthLat = patch.birthLat;
  if (patch.birthLon !== undefined) existing.birthLon = patch.birthLon;
  if (patch.isMinor !== undefined) existing.isMinor = patch.isMinor;

  const rel = await mem.identity.findRelationship(accountId, personId);
  return {
    decision,
    profile: {
      id: existing.id,
      displayName: existing.displayName,
      birthDate: existing.birthDate ? existing.birthDate.toISOString().slice(0, 10) : null,
      birthTime: existing.birthTime,
      birthPlace: existing.birthPlace,
      birthLat: existing.birthLat,
      birthLon: existing.birthLon,
      isMinor: existing.isMinor,
      relationType: rel?.relationType ?? 'SELF',
    },
  };
}

export async function deleteAccountProfileById(
  accountId: string,
  personId: string
): Promise<AccessDecision> {
  const decision = await authorizePersonAccess({ accountId, personId, action: 'MANAGE' });
  if (!decision.allowed) return decision;

  if (assertDbOrMemoryAllowed()) {
    await db.pjosPerson.delete({ where: { id: personId } });
    return decision;
  }

  await getV2MemoryState().identity.deletePerson(personId);
  return decision;
}
