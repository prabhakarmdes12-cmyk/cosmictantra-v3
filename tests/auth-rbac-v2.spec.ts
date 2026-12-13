import { test, expect } from '@playwright/test';
import { getV2MemoryState } from '../src/server/auth/store';
import { createUserSession, grantAccountRole, revokeSessionToken } from '../src/server/auth/session';
import { requireRole } from '../src/server/auth/rbac';
import { requestOtp, verifyOtp } from '../src/server/auth/otp';

test.describe('CosmicTantra V2 Auth, DB OTP, RBAC & PJOS Profile Isolation', () => {
  test('1. OTP stores hash (not plaintext) and locks out after 5 invalid attempts', async () => {
    const phone = '+919876500001';
    const issued = await requestOtp({ phone, purpose: 'UNIT_LOCK' });
    expect(issued.otpId).toBeTruthy();

    const stored = getV2MemoryState().otps.find((o) => o.id === issued.otpId);
    expect(stored).toBeDefined();
    expect(stored!.otpHash).not.toBe('123456');
    expect(stored!.otpHash.length).toBe(64);

    for (let i = 1; i <= 4; i += 1) {
      const fail = await verifyOtp({ phone, otp: '000000', purpose: 'UNIT_LOCK' });
      expect(fail.ok).toBe(false);
      if (!fail.ok) {
        expect(fail.code).toBe('OTP_INVALID');
        expect(fail.attemptsRemaining).toBe(5 - i);
      }
    }

    const fifth = await verifyOtp({ phone, otp: '000000', purpose: 'UNIT_LOCK' });
    expect(fifth.ok).toBe(false);
    if (!fifth.ok) {
      expect(fifth.code).toBe('OTP_LOCKED');
    }

    // Even the right code cannot unlock once locked
    const afterLock = await verifyOtp({
      phone,
      otp: issued.devPreviewCode ?? '123456',
      purpose: 'UNIT_LOCK',
    });
    expect(afterLock.ok).toBe(false);
    if (!afterLock.ok) {
      expect(afterLock.code).toBe('OTP_LOCKED');
    }
  });

  test('2. Server RBAC enforces AccountRoleGrant & session revocation', async () => {
    const mem = getV2MemoryState();
    const acct = await mem.identity.createAccount({ displayName: 'Pandit Test', now: new Date() });
    await grantAccountRole({ accountId: acct.id, role: 'SEEKER', grantedBy: 'TEST' });

    const { rawToken } = await createUserSession({ accountId: acct.id });
    const reqAsSeeker = new Request('http://127.0.0.1:3002/api/v2/admin/roles', {
      headers: { cookie: `ct_session=${rawToken}` },
    });

    const denied = await requireRole(reqAsSeeker, ['ADMIN']);
    expect(denied.ok).toBe(false);
    if (!denied.ok) {
      expect(denied.response.status).toBe(403);
    }

    await grantAccountRole({ accountId: acct.id, role: 'ADMIN', grantedBy: 'ROOT' });
    const allowed = await requireRole(reqAsSeeker, ['ADMIN']);
    expect(allowed.ok).toBe(true);

    await revokeSessionToken(rawToken);
    const revoked = await requireRole(reqAsSeeker, ['SEEKER', 'ADMIN']);
    expect(revoked.ok).toBe(false);
    if (!revoked.ok) {
      expect(revoked.response.status).toBe(401);
    }
  });

  test('3. HTTP API enforces OTP lockout, HttpOnly cookie, RBAC 401/403, and PJOS cross-account isolation', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const unauthProfiles = await anonCtx.get('/api/v2/profiles');
    expect(unauthProfiles.status()).toBe(401);

    const unauthAdmin = await anonCtx.get('/api/v2/admin/roles');
    expect(unauthAdmin.status()).toBe(401);

    // User A signs in cleanly
    const userACtx = await playwright.request.newContext();
    const reqA = await userACtx.post('/api/v2/auth/otp/request', {
      data: { phone: '9876543210' },
    });
    expect(reqA.status()).toBe(200);
    const reqAJson = await reqA.json();
    const otpCodeA = reqAJson.devPreviewCode ?? '123456';

    // Try 5 wrong OTPs over HTTP -> 429 lockout
    for (let i = 0; i < 4; i += 1) {
      const bad = await userACtx.post('/api/v2/auth/otp/verify', {
        data: { phone: '9876543210', otp: '999999' },
      });
      expect(bad.status()).toBe(401);
    }
    const locked = await userACtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876543210', otp: '999999' },
    });
    expect(locked.status()).toBe(429);

    // Re-request fresh OTP and verify (also passing forged role:'ADMIN' must be ignored)
    const reqA2 = await userACtx.post('/api/v2/auth/otp/request', {
      data: { phone: '9876543210' },
    });
    expect(reqA2.status()).toBe(200);
    const verifyA = await userACtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876543210', otp: otpCodeA, role: 'ADMIN', actorRole: 'ADMIN' },
    });
    expect(verifyA.status()).toBe(200);
    const verifyAJson = await verifyA.json();
    expect(verifyAJson.session.roles).toEqual(['SEEKER']);

    const setCookieHeader = verifyA.headers()['set-cookie'] ?? '';
    expect(setCookieHeader).toContain('ct_session=');
    expect(setCookieHeader.toLowerCase()).toContain('httponly');

    // Forged escalation rejected by Admin RBAC route
    const adminRes = await userACtx.get('/api/v2/admin/roles');
    expect(adminRes.status()).toBe(403);

    // Account A creates a protected birth profile
    const createProfileA = await userACtx.post('/api/v2/profiles', {
      data: {
        displayName: 'Aarav Sharma',
        birthDate: '1994-05-12',
        birthTime: '06:45',
        birthPlace: 'Varanasi',
        relationType: 'SELF',
        consentGranted: true,
      },
    });
    expect(createProfileA.status()).toBe(201);
    const profileAId = (await createProfileA.json()).profile.id;

    // Account B signs in in a separate HTTP context
    const userBCtx = await playwright.request.newContext();
    await userBCtx.post('/api/v2/auth/otp/request', { data: { phone: '9123456780' } });
    const verifyB = await userBCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9123456780', otp: otpCodeA },
    });
    expect(verifyB.status()).toBe(200);

    // Account B cannot read/update/delete Account A's personId, and unknown IDs give identical 403 payload
    const stealRead = await userBCtx.get(`/api/v2/profiles/${profileAId}`);
    const unknownRead = await userBCtx.get('/api/v2/profiles/nonexistent-person-999');
    expect(stealRead.status()).toBe(403);
    expect(unknownRead.status()).toBe(403);
    expect(await stealRead.json()).toEqual(await unknownRead.json());

    const stealPatch = await userBCtx.patch(`/api/v2/profiles/${profileAId}`, {
      data: { displayName: 'Tampered Name' },
    });
    expect(stealPatch.status()).toBe(403);

    const stealDelete = await userBCtx.delete(`/api/v2/profiles/${profileAId}`);
    expect(stealDelete.status()).toBe(403);

    // Account A exports data
    const exportRes = await userACtx.get('/api/v2/profiles/export');
    expect(exportRes.status()).toBe(200);
    expect(exportRes.headers()['content-disposition']).toContain('cosmictantra-data-export.json');

    // Account A captures cookie header, logs out, and confirms old session token is server-revoked
    const cookieMatch = setCookieHeader.match(/ct_session=([^;]+)/);
    expect(cookieMatch).not.toBeNull();
    const capturedToken = cookieMatch![1];

    const logoutRes = await userACtx.post('/api/v2/auth/logout');
    expect(logoutRes.status()).toBe(200);

    const replayCtx = await playwright.request.newContext({
      extraHTTPHeaders: { cookie: `ct_session=${capturedToken}` },
    });
    const replayed = await replayCtx.get('/api/v2/profiles');
    expect(replayed.status()).toBe(401);

    await anonCtx.dispose();
    await userACtx.dispose();
    await userBCtx.dispose();
    await replayCtx.dispose();
  });

  test('4. Browser journey: OTP Sign-in -> Create, Edit & Delete Birth Profile using @chiti/ui', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Sign in to CosmicTantra 2.0/i })).toBeVisible();

    await page.getByLabel(/Mobile Number/i).fill('9811122233');
    await page.getByRole('button', { name: /Send 6-Digit OTP/i }).click();

    await expect(page.getByLabel(/6-Digit OTP/i)).toBeVisible();
    await page.getByLabel(/6-Digit OTP/i).fill('123456');
    await page.getByRole('button', { name: /Verify & Continue/i }).click();

    await expect(page).toHaveURL(/\/profiles/);
    await expect(page.getByRole('heading', { name: /Birth & Family Profiles/i })).toBeVisible();

    await page.getByLabel(/Full Name/i).fill('Kavya Iyer');
    await page.getByLabel(/Birth Date/i).fill('1996-08-19');
    await page.getByLabel(/Birth Time/i).fill('09:15');
    await page.getByLabel(/Birth Place/i).fill('Chennai');
    await page.getByLabel(/I consent to storing these birth details/i).check();
    await page.getByRole('button', { name: /Save Birth Profile/i }).click();

    await expect(page.getByRole('heading', { name: 'Kavya Iyer' })).toBeVisible();

    await page.getByRole('button', { name: 'Edit' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('dialog').getByLabel(/Birth Place/i).fill('Madurai');
    await page.getByRole('button', { name: /Save Changes/i }).click();

    await expect(page.getByText(/Place: Madurai/i)).toBeVisible();

    await page.getByRole('button', { name: 'Delete' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /Confirm Delete/i }).click();
    await expect(page.getByRole('heading', { name: 'Kavya Iyer' })).not.toBeVisible();
  });
});
