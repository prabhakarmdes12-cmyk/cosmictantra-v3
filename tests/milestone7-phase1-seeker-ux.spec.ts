import { test, expect } from '@playwright/test';

test.describe('Phase 1 (Milestone 7): Cosmic Dashboard, Dasha Timeline, Muhurat Finder & 5-Step Booking UX', () => {
  test('1. /api/v2/dashboard, /api/v2/jyotish/timeline & /api/v2/jyotish/muhurat enforce PJOS ownership and return deterministic Jyotish', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const anonDash = await anonCtx.get('/api/v2/dashboard');
    expect(anonDash.status()).toBe(200);
    const anonJson = await anonDash.json();
    expect(anonJson.authenticated).toBe(false);
    expect(anonJson.todayPanchang.tithi.name).toBeTruthy();
    expect(anonJson.todayPanchang.timings.rahuKaal.start).toBeTruthy();

    // Sign in Owner Seeker and create profile
    const ownerCtx = await playwright.request.newContext();
    await ownerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999700101' } });
    await ownerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999700101', otp: '123456', displayName: 'Arundhati Sen' },
    });
    const profRes = await ownerCtx.post('/api/v2/profiles', {
      data: {
        displayName: 'Arundhati Sen',
        birthDate: '1992-07-12',
        birthTime: '08:15',
        birthPlace: 'Varanasi, Uttar Pradesh',
        relationType: 'SELF',
        consentGranted: true,
      },
    });
    expect(profRes.status()).toBe(201);
    const personId = (await profRes.json()).profile.id;

    // Owner dashboard returns active profile chart snapshot + dimensions
    const ownerDash = await (await ownerCtx.get(`/api/v2/dashboard?personId=${personId}`)).json();
    expect(ownerDash.authenticated).toBe(true);
    expect(ownerDash.activeProfileSummary.snapshot.lagna).toBeTruthy();
    expect(ownerDash.activeProfileSummary.snapshot.d1Houses.length).toBe(12);
    expect(ownerDash.activeProfileSummary.snapshot.lifeDimensions.length).toBeGreaterThan(0);

    // Owner timeline computes Dasha events
    const tlRes = await ownerCtx.post('/api/v2/jyotish/timeline', {
      data: { personId, zoom: '10_YEARS' },
    });
    expect(tlRes.status()).toBe(200);
    const tlJson = await tlRes.json();
    expect(tlJson.timeline.events.length).toBeGreaterThan(0);
    expect(tlJson.lifeDimensions.length).toBeGreaterThan(0);

    // Another account cannot read owner's dashboard profile or timeline
    const intruderCtx = await playwright.request.newContext();
    await intruderCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999700102' } });
    await intruderCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999700102', otp: '123456', displayName: 'Other User' },
    });
    expect((await intruderCtx.get(`/api/v2/dashboard?personId=${personId}`)).status()).toBe(403);
    expect(
      (await intruderCtx.post('/api/v2/jyotish/timeline', { data: { personId } })).status()
    ).toBe(403);

    // Muhurat deterministic solver
    const muhRes = await anonCtx.post('/api/v2/jyotish/muhurat', {
      data: { eventType: 'business', year: 2026, month: 12, city: 'Varanasi' },
    });
    expect(muhRes.status()).toBe(200);
    const muhJson = await muhRes.json();
    expect(muhJson.windows.length).toBeGreaterThan(0);
    expect(muhJson.windows[0].bestWindow).toBeTruthy();
    expect(muhJson.windows[0].rahuKaal).toBeTruthy();

    await anonCtx.dispose();
    await ownerCtx.dispose();
    await intruderCtx.dispose();
  });

  test('2. Browser routes /, /dasha, /muhurat & /astrologers render cleanly with zero runtime errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.getByText(/Today's Panchang/i)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ask Kashi Sahayak' })).toBeVisible();

    await page.goto('/dasha');
    await expect(page.getByRole('heading', { name: /Dasha & Life Timeline/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Timeline & Periods/i })).toBeVisible({
      timeout: 15_000,
    });

    await page.goto('/muhurat');
    await expect(page.getByRole('heading', { name: /Personal & Event Muhurat Finder/i })).toBeVisible();
    await expect(page.getByText(/Avoid Rahu Kaal:/i).first()).toBeVisible({ timeout: 15_000 });

    await page.goto('/astrologers');
    await expect(page.getByRole('heading', { name: /Verified Vedic Astrologers/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Career & Finance' })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
