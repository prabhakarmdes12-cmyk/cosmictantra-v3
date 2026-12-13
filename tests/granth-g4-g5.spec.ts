import { test, expect } from '@playwright/test';

async function signInPhone(ctx: any, phone: string, displayName: string) {
  await ctx.post('/api/v2/auth/otp/request', { data: { phone } });
  const vRes = await ctx.post('/api/v2/auth/otp/verify', {
    data: { phone, otp: '123456', displayName },
  });
  expect(vRes.status()).toBe(200);
}

test.describe('Granth G4 (Adhyayan & Cloud Study Vault) & G5 (Editorial & Rollback Pipeline)', () => {
  test('1. G4 Cloud Study Vault enforces account isolation & non-destructive guest sync', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const userACtx = await playwright.request.newContext();
    const userBCtx = await playwright.request.newContext();

    // Unauthenticated access denied cleanly
    expect((await anonCtx.get('/api/v2/granth/vault')).status()).toBe(401);
    expect(
      (
        await anonCtx.put('/api/v2/granth/vault', {
          data: { type: 'COLLECTION', title: 'Blocked' },
        })
      ).status()
    ).toBe(401);

    await signInPhone(userACtx, '9876591001', 'Reader A');
    await signInPhone(userBCtx, '9876591002', 'Reader B');

    // Reader A creates a private reflection note & collection
    const putNote = await userACtx.put('/api/v2/granth/vault', {
      data: {
        type: 'ANNOTATION',
        workSlug: 'bhagavad-gita',
        bookTitle: 'श्रीमद्भगवद्गीता (Shrimad Bhagavad Gita)',
        sectionId: 'gita-ch-2',
        passageKey: 'gita-ch-2:2.47',
        shlokaNo: '२-४७',
        excerpt: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन',
        note: 'Private study reflection for family karma yoga.',
      },
    });
    expect(putNote.status()).toBe(200);
    const annIdA = (await putNote.json()).annotation.id;

    const colRes = await userACtx.put('/api/v2/granth/vault', {
      data: { type: 'COLLECTION', title: 'Morning Sandhya Verses' },
    });
    expect(colRes.status()).toBe(201);

    // Guest local sync adds reading progress cleanly
    const syncRes = await userACtx.post('/api/v2/granth/vault', {
      data: {
        progressItems: [
          {
            workSlug: 'hanuman-chalisa',
            sectionId: 'chaupai',
            sectionTitle: 'चौपाई',
            passageKey: 'chaupai-1',
            shlokaNo: 'चौपाई १',
          },
        ],
      },
    });
    expect(syncRes.status()).toBe(200);
    const syncJson = await syncRes.json();
    expect(syncJson.synced.syncedProgress).toBe(1);

    // Reader B cannot see Reader A notes & gets 403 trying to delete Reader A annotation
    const vaultB = await (await userBCtx.get('/api/v2/granth/vault')).json();
    expect(vaultB.annotations).toHaveLength(0);
    expect(vaultB.collections).toHaveLength(0);

    const idorDelete = await userBCtx.delete(
      `/api/v2/granth/vault?annotationId=${encodeURIComponent(annIdA)}`
    );
    expect(idorDelete.status()).toBe(403);

    // Deleting own note succeeds for Reader A
    const ownDelete = await userACtx.delete(
      `/api/v2/granth/vault?annotationId=${encodeURIComponent(annIdA)}`
    );
    expect(ownDelete.status()).toBe(200);
  });

  test('2. G4 Adhyayan Journeys allow out-of-order steps, reminders opt-out & render clean UI', async ({
    page,
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const seekerCtx = await playwright.request.newContext();

    // Public GET works for journey discovery; mutations require auth
    const listRes = await anonCtx.get('/api/v2/granth/adhyayan');
    expect(listRes.status()).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.journeys.length).toBeGreaterThanOrEqual(3);

    expect(
      (
        await anonCtx.post('/api/v2/granth/adhyayan', {
          data: { journeySlug: 'karma-yoga-7', action: 'ENROLL' },
        })
      ).status()
    ).toBe(401);

    await signInPhone(seekerCtx, '9876591003', 'Adhyayan Seeker');

    // Out-of-order completion (Day 2 completed directly without forcing Day 1) & reminder opt-out
    const stepRes = await seekerCtx.post('/api/v2/granth/adhyayan', {
      data: {
        journeySlug: 'karma-yoga-7',
        action: 'COMPLETE_DAY',
        dayNumber: 2,
        reflectionNote: 'Work cleanly without attachment.',
      },
    });
    expect(stepRes.status()).toBe(200);
    const stepJson = await stepRes.json();
    expect(stepJson.enrollment.completedDays).toContain(2);

    const remOn = await seekerCtx.post('/api/v2/granth/adhyayan', {
      data: {
        journeySlug: 'karma-yoga-7',
        action: 'UPDATE_REMINDER',
        remindersEnabled: true,
        preferredTimeIst: '07:00',
        quietHoursStart: '22:00',
        quietHoursEnd: '05:30',
      },
    });
    expect((await remOn.json()).enrollment.remindersEnabled).toBe(true);

    const remOff = await seekerCtx.post('/api/v2/granth/adhyayan', {
      data: { journeySlug: 'karma-yoga-7', action: 'UPDATE_REMINDER', remindersEnabled: false },
    });
    expect((await remOff.json()).enrollment.remindersEnabled).toBe(false);

    // Browser UI routes load cleanly
    await page.goto('/granth/adhyayan');
    await expect(page.getByRole('heading', { name: /Structured Scripture & Stotra Study Journeys/i })).toBeVisible();
    await expect(page.getByText(/7-Day Karma Yoga Foundations/i).first()).toBeVisible();

    await page.goto('/granth/my-study');
    await expect(page.getByRole('heading', { name: /My Study Vault/i })).toBeVisible();
  });

  test('3. G5 Editorial Pipeline enforces Admin RBAC, rights quarantine, QA validation & rollback', async ({
    page,
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const seekerCtx = await playwright.request.newContext();
    const adminCtx = await playwright.request.newContext();

    expect((await anonCtx.get('/api/v2/granth/admin/editions')).status()).toBe(401);

    await signInPhone(seekerCtx, '9876591004', 'Plain Seeker');
    expect((await seekerCtx.get('/api/v2/granth/admin/editions')).status()).toBe(403);

    await signInPhone(adminCtx, '9999900001', 'Bootstrap Admin');
    const queueRes = await adminCtx.get('/api/v2/granth/admin/editions');
    expect(queueRes.status()).toBe(200);
    const queueJson = await queueRes.json();

    // Seeded quarantined siddha-stuti must fail QA validation & never publish
    const quarantined = queueJson.editions.find((e: any) => e.workSlug === 'siddha-stuti');
    expect(quarantined).toBeTruthy();
    const qVal = await adminCtx.post(`/api/v2/granth/admin/editions/${quarantined.id}/transition`, {
      data: { action: 'VALIDATE' },
    });
    expect(qVal.status()).toBe(422);
    expect((await qVal.json()).code).toBe('VALIDATION_FAILED');

    // Dishonest COMPLETE_FOR_EDITION count mismatch is blocked
    const trapPayload = JSON.stringify({
      sections: [
        {
          id: 'isha-s1',
          title: 'Isha Excerpt',
          passages: [{ key: 'isha-1', shlokaNo: '1', original: 'ईशा वास्यमिदं सर्वम्' }],
        },
      ],
    });
    const trapDraft = await (
      await adminCtx.post('/api/v2/granth/admin/editions', {
        data: {
          workSlug: 'isha-trap',
          title: 'Isha Trap Edition',
          editionSlug: `isha-trap-${Date.now()}`,
          completenessStatus: 'COMPLETE_FOR_EDITION',
          rightsStatus: 'PUBLIC_DOMAIN',
          licenseSpdx: 'CC0-1.0',
          attributionText: 'Shukla Yajurveda Ch. 40',
          expectedVerseCount: 18,
          payloadJson: trapPayload,
        },
      })
    ).json();
    const trapVal = await adminCtx.post(`/api/v2/granth/admin/editions/${trapDraft.edition.id}/transition`, {
      data: { action: 'VALIDATE' },
    });
    expect(trapVal.status()).toBe(422);

    // Valid FRAGMENTARY PUBLIC_DOMAIN draft passes VALIDATE -> SCHOLAR_REVIEW -> PUBLISH -> ROLLBACK
    const validDraftRes = await adminCtx.post('/api/v2/granth/admin/editions', {
      data: {
        workSlug: 'isha-upanishad',
        title: 'ईशावास्योपनिषद् (Verified Opening)',
        editionSlug: `isha-verified-${Date.now()}`,
        completenessStatus: 'FRAGMENTARY',
        rightsStatus: 'PUBLIC_DOMAIN',
        licenseSpdx: 'CC0-1.0',
        attributionText: 'Shukla Yajurveda Madhyandina Samhita Ch. 40 (Public Domain)',
        expectedVerseCount: 18,
        payloadJson: trapPayload,
      },
    });
    expect(validDraftRes.status()).toBe(201);
    const edId = (await validDraftRes.json()).edition.id;

    // Cannot skip straight to PUBLISH before validation & scholar sign-off
    expect(
      (
        await adminCtx.post(`/api/v2/granth/admin/editions/${edId}/transition`, {
          data: { action: 'PUBLISH' },
        })
      ).status()
    ).toBe(409);

    expect(
      (
        await adminCtx.post(`/api/v2/granth/admin/editions/${edId}/transition`, {
          data: { action: 'VALIDATE' },
        })
      ).status()
    ).toBe(200);
    expect(
      (
        await adminCtx.post(`/api/v2/granth/admin/editions/${edId}/transition`, {
          data: { action: 'SCHOLAR_REVIEW' },
        })
      ).status()
    ).toBe(200);
    expect(
      (
        await adminCtx.post(`/api/v2/granth/admin/editions/${edId}/transition`, {
          data: { action: 'PUBLISH' },
        })
      ).status()
    ).toBe(200);

    const rbRes = await adminCtx.post(`/api/v2/granth/admin/editions/${edId}/transition`, {
      data: { action: 'ROLLBACK' },
    });
    expect(rbRes.status()).toBe(200);
    const rbJson = await rbRes.json();
    expect(rbJson.edition.state).toBe('ROLLED_BACK');
    expect(rbJson.edition.auditLogs.length).toBeGreaterThanOrEqual(5);

    // Guest visiting /admin/granth gets honest Admin Auth prompt rather than crash
    await page.goto('/admin/granth');
    await expect(page.getByText(/Admin Authentication Required/i)).toBeVisible();
  });
});
