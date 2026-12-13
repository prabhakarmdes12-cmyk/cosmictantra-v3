import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import {
  assertDbOrMemoryAllowed,
  getIdentityService,
  getV2MemoryState,
  hmacSha256Hex,
  sha256Hex,
} from './store';
import type { SessionPrincipal, UserRole } from './types';

export const CT_SESSION_COOKIE = 'ct_session';
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function pickPrimaryRole(roles: readonly UserRole[]): UserRole {
  const priority: UserRole[] = ['ADMIN', 'SUPPORT_OPERATOR', 'ASTROLOGER', 'PARTNER', 'SEEKER'];
  for (const r of priority) {
    if (roles.includes(r)) return r;
  }
  return 'SEEKER';
}

export async function getAccountRoles(accountId: string): Promise<UserRole[]> {
  if (assertDbOrMemoryAllowed()) {
    const rows = (await db.accountRoleGrant.findMany({
      where: { accountId, isActive: true },
    })) as Array<{ role: UserRole }>;
    const roles = rows.map((r) => r.role);
    return roles.length > 0 ? roles : ['SEEKER'];
  }

  const mem = getV2MemoryState();
  const grants = mem.roleGrants.get(accountId)?.filter((g) => g.isActive) ?? [];
  const roles = grants.map((g) => g.role);
  return roles.length > 0 ? roles : ['SEEKER'];
}

export async function grantAccountRole(input: {
  accountId: string;
  role: UserRole;
  grantedBy?: string | null;
}): Promise<void> {
  const now = new Date();
  if (assertDbOrMemoryAllowed()) {
    await db.accountRoleGrant.upsert({
      where: { accountId_role: { accountId: input.accountId, role: input.role } },
      create: {
        accountId: input.accountId,
        role: input.role,
        grantedBy: input.grantedBy ?? null,
        grantedAt: now,
        isActive: true,
      },
      update: { isActive: true, grantedBy: input.grantedBy ?? null, grantedAt: now },
    });
    return;
  }

  const mem = getV2MemoryState();
  const existing = mem.roleGrants.get(input.accountId) ?? [];
  const found = existing.find((g) => g.role === input.role);
  if (found) {
    found.isActive = true;
    found.grantedAt = now;
    found.grantedBy = input.grantedBy ?? null;
  } else {
    existing.push({
      id: `grant-${crypto.randomUUID()}`,
      accountId: input.accountId,
      role: input.role,
      grantedAt: now,
      grantedBy: input.grantedBy ?? null,
      isActive: true,
    });
    mem.roleGrants.set(input.accountId, existing);
  }
}

export async function resolveOrCreatePhoneAccount(input: {
  phone: string;
  displayName?: string | null;
  anonymousToken?: string | null;
}): Promise<{ accountId: string; displayName: string | null }> {
  const now = new Date();
  const service = getIdentityService();
  const mem = getV2MemoryState();

  // If user has an unclaimed anonymous session token, claim it through PJOS IdentityService
  if (input.anonymousToken) {
    try {
      const tokenHash = hmacSha256Hex(`anon:${input.anonymousToken}`);
      const claimed = await service.claimSession({
        tokenHash,
        channel: 'PHONE_OTP',
        subject: input.phone,
        verified: true,
        displayName: input.displayName ?? undefined,
        now,
      });
      const resolved = await service.resolveAccount(claimed.accountId);
      await ensureInitialRolesForPhone(claimed.accountId, input.phone);
      return { accountId: claimed.accountId, displayName: resolved.displayName };
    } catch {
      // Fall through to standard identity lookup/creation if anonymous token wasn't found
    }
  }

  if (assertDbOrMemoryAllowed()) {
    const existingIdentity = await db.pjosAuthIdentity.findUnique({
      where: { channel_subject: { channel: 'PHONE_OTP', subject: input.phone } },
    });
    if (existingIdentity) {
      const account = await service.resolveAccount(existingIdentity.accountId);
      await ensureInitialRolesForPhone(account.id, input.phone);
      return { accountId: account.id, displayName: account.displayName };
    }

    const account = await db.pjosAccount.create({
      data: { displayName: input.displayName ?? null, isActive: true, createdAt: now },
    });
    await db.pjosAuthIdentity.create({
      data: {
        accountId: account.id,
        channel: 'PHONE_OTP',
        subject: input.phone,
        verifiedAt: now,
        createdAt: now,
      },
    });
    await ensureInitialRolesForPhone(account.id, input.phone);
    return { accountId: account.id, displayName: account.displayName };
  }

  const existing = await mem.identity.findIdentity('PHONE_OTP', input.phone);
  if (existing) {
    const account = await service.resolveAccount(existing.accountId);
    await ensureInitialRolesForPhone(account.id, input.phone);
    return { accountId: account.id, displayName: account.displayName };
  }

  const created = await mem.identity.createAccount({
    displayName: input.displayName ?? null,
    now,
  });
  await mem.identity.createIdentity({
    accountId: created.id,
    channel: 'PHONE_OTP',
    subject: input.phone,
    verifiedAt: now,
    now,
  });
  await ensureInitialRolesForPhone(created.id, input.phone);
  return { accountId: created.id, displayName: created.displayName };
}

function isBootstrapAdminPhone(phone: string): boolean {
  const raw = process.env.CT_BOOTSTRAP_ADMIN_PHONES;
  if (!raw) return false;
  const normalizedInput = phone.replace(/\D/g, '').slice(-10);
  const allowlist = raw
    .split(',')
    .map((s) => s.trim().replace(/\D/g, '').slice(-10))
    .filter((s) => s.length === 10);
  return normalizedInput.length === 10 && allowlist.includes(normalizedInput);
}

async function ensureInitialRolesForPhone(accountId: string, phone: string): Promise<void> {
  if (assertDbOrMemoryAllowed()) {
    const existing = await db.accountRoleGrant.findFirst({ where: { accountId, isActive: true } });
    if (!existing) {
      await grantAccountRole({ accountId, role: 'SEEKER', grantedBy: 'SYSTEM' });
    }
    if (isBootstrapAdminPhone(phone)) {
      await grantAccountRole({ accountId, role: 'ADMIN', grantedBy: 'SERVER_BOOTSTRAP' });
    }
    return;
  }
  const mem = getV2MemoryState();
  const existing = mem.roleGrants.get(accountId)?.filter((g) => g.isActive) ?? [];
  if (existing.length === 0) {
    await grantAccountRole({ accountId, role: 'SEEKER', grantedBy: 'SYSTEM' });
  }
  if (isBootstrapAdminPhone(phone)) {
    await grantAccountRole({ accountId, role: 'ADMIN', grantedBy: 'SERVER_BOOTSTRAP' });
  }
}

export async function createUserSession(input: {
  accountId: string;
  userAgent?: string | null;
  ipAddress?: string | null;
}): Promise<{ rawToken: string; principal: SessionPrincipal }> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hmacSha256Hex(`session:${rawToken}`);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
  const ipHash = input.ipAddress ? sha256Hex(input.ipAddress) : null;

  let sessionId: string;
  let displayName: string | null = null;
  let phone: string | null = null;

  if (assertDbOrMemoryAllowed()) {
    const created = await db.userSession.create({
      data: {
        accountId: input.accountId,
        tokenHash,
        userAgent: input.userAgent ?? null,
        ipHash,
        expiresAt,
      },
    });
    sessionId = created.id;
    const account = await db.pjosAccount.findUnique({ where: { id: input.accountId } });
    displayName = account?.displayName ?? null;
    const phoneIdentity = await db.pjosAuthIdentity.findFirst({
      where: { accountId: input.accountId, channel: 'PHONE_OTP' },
    });
    phone = phoneIdentity?.subject ?? null;
  } else {
    const mem = getV2MemoryState();
    sessionId = `sess-${crypto.randomUUID()}`;
    mem.sessions.set(tokenHash, {
      id: sessionId,
      accountId: input.accountId,
      tokenHash,
      userAgent: input.userAgent ?? null,
      ipHash,
      expiresAt,
      revokedAt: null,
      createdAt: now,
    });
    const account = await mem.identity.getAccount(input.accountId);
    displayName = account?.displayName ?? null;
    const identities = await mem.identity.listIdentities(input.accountId);
    phone = identities.find((i) => i.channel === 'PHONE_OTP')?.subject ?? null;
  }

  const roles = await getAccountRoles(input.accountId);
  return {
    rawToken,
    principal: {
      sessionId,
      accountId: input.accountId,
      displayName,
      phone,
      roles,
      activeRole: pickPrimaryRole(roles),
      expiresAt,
    },
  };
}

export async function verifySessionToken(rawToken: string | undefined | null): Promise<SessionPrincipal | null> {
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = hmacSha256Hex(`session:${rawToken}`);
  const now = new Date();

  let sessionId: string;
  let accountId: string;
  let expiresAt: Date;
  let displayName: string | null = null;
  let phone: string | null = null;

  if (assertDbOrMemoryAllowed()) {
    const row = await db.userSession.findUnique({ where: { tokenHash } });
    if (!row || row.revokedAt || row.expiresAt.getTime() <= now.getTime()) return null;
    sessionId = row.id;
    accountId = row.accountId;
    expiresAt = row.expiresAt;
    const account = await db.pjosAccount.findUnique({ where: { id: accountId } });
    if (!account || !account.isActive) return null;
    displayName = account.displayName;
    const phoneIdentity = await db.pjosAuthIdentity.findFirst({
      where: { accountId, channel: 'PHONE_OTP' },
    });
    phone = phoneIdentity?.subject ?? null;
  } else {
    const mem = getV2MemoryState();
    const row = mem.sessions.get(tokenHash);
    if (!row || row.revokedAt || row.expiresAt.getTime() <= now.getTime()) return null;
    sessionId = row.id;
    accountId = row.accountId;
    expiresAt = row.expiresAt;
    const account = await mem.identity.getAccount(accountId);
    if (!account || !account.isActive) return null;
    displayName = account.displayName;
    const identities = await mem.identity.listIdentities(accountId);
    phone = identities.find((i) => i.channel === 'PHONE_OTP')?.subject ?? null;
  }

  const roles = await getAccountRoles(accountId);
  return {
    sessionId,
    accountId,
    displayName,
    phone,
    roles,
    activeRole: pickPrimaryRole(roles),
    expiresAt,
  };
}

export async function revokeSessionToken(rawToken: string | undefined | null): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hmacSha256Hex(`session:${rawToken}`);
  const now = new Date();

  if (assertDbOrMemoryAllowed()) {
    await db.userSession.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: now },
    });
    return;
  }

  const mem = getV2MemoryState();
  const row = mem.sessions.get(tokenHash);
  if (row && !row.revokedAt) {
    row.revokedAt = now;
  }
}

export function attachSessionCookie(res: NextResponse, rawToken: string, expiresAt: Date): void {
  res.cookies.set(CT_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.CT_ALLOW_INSECURE_HTTP !== 'true',
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(CT_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
