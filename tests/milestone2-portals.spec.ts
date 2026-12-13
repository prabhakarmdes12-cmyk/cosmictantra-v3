import { test, expect } from '@playwright/test';

test.describe('Milestone 2: Kundli, Panchang, Dasha, Milan & AI Guru Portals', () => {
  test('1. /api/v2/cities resolves canonical Indian city coordinates', async ({ request }) => {
    const res = await request.get('/api/v2/cities?q=Varanasi');
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.cities.length).toBeGreaterThan(0);
    expect(json.cities[0].name).toBe('Varanasi');
    expect(json.cities[0].tz).toBe(5.5);
  });

  test('2. /api/v2/jyotish/kundli computes deterministic snapshot and enforces PJOS OwnershipGuard', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();

    // Direct birth input succeeds deterministically
    const directRes = await anonCtx.post('/api/v2/jyotish/kundli', {
      data: {
        name: 'Aarav',
        birthDate: '1994-08-30',
        birthTime: '06:45',
        city: 'Dhanbad',
      },
    });
    expect(directRes.status()).toBe(200);
    const directJson = await directRes.json();
    expect(directJson.ok).toBe(true);
    expect(directJson.snapshot.planetsArray).toHaveLength(9);
    expect(directJson.snapshot.dasha.mahadashas.length).toBe(9);
    expect(directJson.snapshot.vargas.shodashavarga['9']).toBeDefined();

    // Bad birthDate fails closed
    const badRes = await anonCtx.post('/api/v2/jyotish/kundli', {
      data: { birthDate: 'not-a-date' },
    });
    expect(badRes.status()).toBe(400);

    // Sign in User A, save a PJOS profile, verify User B cannot read User A's personId via Kundli API
    const ctxA = await playwright.request.newContext();
    const otpA = await ctxA.post('/api/v2/auth/otp/request', { data: { phone: '9876500111' } });
    const codeA = (await otpA.json()).devPreviewCode ?? '123456';
    await ctxA.post('/api/v2/auth/otp/verify', { data: { phone: '9876500111', otp: codeA } });

    const created = await ctxA.post('/api/v2/profiles', {
      data: {
        displayName: 'Private Family Native',
        birthDate: '1995-03-15',
        birthTime: '10:30',
        birthPlace: 'Patna',
        relationType: 'SELF',
        consentGranted: true,
      },
    });
    expect(created.status()).toBe(201);
    const personIdA = (await created.json()).profile.id;

    // Unauthenticated personId request denied 401
    const unauthPerson = await anonCtx.post('/api/v2/jyotish/kundli', {
      data: { personId: personIdA },
    });
    expect(unauthPerson.status()).toBe(401);

    // Authenticated Owner A succeeds
    const ownerRes = await ctxA.post('/api/v2/jyotish/kundli', {
      data: { personId: personIdA },
    });
    expect(ownerRes.status()).toBe(200);
    expect((await ownerRes.json()).name).toBe('Private Family Native');

    // User B denied 403
    const ctxB = await playwright.request.newContext();
    const otpB = await ctxB.post('/api/v2/auth/otp/request', { data: { phone: '9876500222' } });
    const codeB = (await otpB.json()).devPreviewCode ?? '123456';
    await ctxB.post('/api/v2/auth/otp/verify', { data: { phone: '9876500222', otp: codeB } });

    const stolen = await ctxB.post('/api/v2/jyotish/kundli', {
      data: { personId: personIdA },
    });
    expect(stolen.status()).toBe(403);

    await anonCtx.dispose();
    await ctxA.dispose();
    await ctxB.dispose();
  });

  test('3. /api/kundli/pdf emits valid official PDF bytes', async ({ request }) => {
    const res = await request.post('/api/kundli/pdf', {
      data: {
        mode: 'CLIENT',
        locale: 'en',
        birth: {
          name: 'Test Native',
          birthDate: '1994-08-30',
          birthTime: '06:45',
          locationName: 'Varanasi',
        },
      },
    });
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/pdf');
    const body = await res.body();
    expect(body.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  test('4. /api/v2/jyotish/panchang returns monthly calendar and festival guidance', async ({
    request,
  }) => {
    const res = await request.get('/api/v2/jyotish/panchang?year=2026&month=8&city=Dhanbad');
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.vikramSamvat).toBe(2083);
    expect(json.days).toHaveLength(31);
    expect(json.summary.festivalsCount).toBeGreaterThan(0);
  });

  test('5. /api/kundli/milan computes 36-Guna Ashtakoota score and emits Milan PDF', async ({
    request,
  }) => {
    const payload = {
      mode: 'CLIENT',
      locale: 'en',
      brideBirth: {
        name: 'Ananya',
        birthDate: '1996-05-14',
        birthTime: '08:20',
        latitude: 26.8467,
        longitude: 80.9462,
        timezone: 5.5,
      },
      groomBirth: {
        name: 'Rohan',
        birthDate: '1994-11-22',
        birthTime: '14:15',
        latitude: 18.5204,
        longitude: 73.8567,
        timezone: 5.5,
      },
    };

    const inspectRes = await request.post('/api/kundli/milan', {
      data: { ...payload, inspect: true },
    });
    expect(inspectRes.status()).toBe(200);
    const inspectJson = await inspectRes.json();
    expect(inspectJson.ok).toBe(true);
    expect(inspectJson.maxTotal).toBe(36);
    expect(inspectJson.kootas).toHaveLength(8);

    const pdfRes = await request.post('/api/kundli/milan', {
      data: { ...payload, inspect: false },
    });
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');
    const pdfBuf = await pdfRes.body();
    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  test('6. /api/guru/chat responds deterministically with Panchang provenance', async ({
    request,
  }) => {
    const res = await request.post('/api/guru/chat', {
      data: {
        message: 'What is today Panchang?',
        history: [],
        context: { city: 'Varanasi', lang: 'en' },
      },
    });
    expect(res.status()).toBe(200);
    const json = await res.json();
    expect(typeof json.text).toBe('string');
    expect(json.text.length).toBeGreaterThan(20);
    expect(json.provenance).toBeDefined();
  });

  test('7. Browser journeys across /kundli, /panchang, /milan, and /guru inside @chiti/ui shell', async ({
    page,
  }) => {
    // Kundli + Dasha + Varga tabs
    await page.goto('/kundli');
    await expect(
      page.getByRole('heading', { name: /Janma Kundli, Shodashavarga & Vimshottari Dasha/i })
    ).toBeVisible();
    await expect(page.getByRole('img', { name: /Lagna Chart \(D1 Rashi\)/i })).toBeVisible();

    await page.getByRole('tab', { name: /Vimshottari Dasha/i }).click();
    await expect(page.getByText(/Active Period:/i)).toBeVisible();

    await page.getByRole('tab', { name: /Shodashavarga/i }).click();
    await expect(page.getByText(/Select Divisional Chart/i)).toBeVisible();

    await page.getByRole('tab', { name: /Yogas & Doshas/i }).click();
    await expect(page.getByText(/Manglik \(Kuja\) Dosha Analysis/i)).toBeVisible();

    // Panchang & Festivals
    await page.goto('/panchang');
    await expect(
      page.getByRole('heading', { name: /Drik Panchang & Hindu Festival Calendar/i })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Next Day' }).click();
    await page.getByRole('tab', { name: /Festivals & Vrats/i }).click();
    await expect(page.getByRole('button', { name: 'Vrat' })).toBeVisible();

    // Milan
    await page.goto('/milan');
    await expect(
      page.getByRole('heading', { name: /Kundli Milan \(Ashtakoota 36-Guna\)/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Calculate Ashtakoota Match/i }).click();
    await expect(page.getByText('Total Ashtakoota')).toBeVisible();

    // AI Guru
    await page.goto('/guru');
    await expect(
      page.getByRole('heading', { name: /Kashi AI Guru/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /What is today Panchang\?/i }).click();
    await expect(page.getByText(/You/i).first()).toBeVisible();
  });
});
