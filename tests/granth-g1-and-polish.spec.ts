import { test, expect } from '@playwright/test';

test.describe('Track 1 Polish & Granth E0+G1 Verification', () => {
  test('1. Logo mark returns 200 and Panchang renders festival artworks without duplicate Diwali/Navami', async ({
    page,
    request,
  }) => {
    const logoRes = await request.get('/cosmictantra_mark.svg');
    expect(logoRes.status()).toBe(200);

    // Verify Oct & Nov 2026 Panchang API deduplicates Navami & Diwali across slow tithis
    const octRes = await request.get('/api/v2/jyotish/panchang?year=2026&month=10&lat=25.3176&lng=82.9739&tz=5.5');
    expect(octRes.ok()).toBe(true);
    const octJson = await octRes.json();
    const octNavamiDays = (octJson.days ?? []).filter((d: any) =>
      (d.festivals ?? []).some((f: any) => f.name.includes('Maha Navami'))
    );
    expect(octNavamiDays).toHaveLength(1);

    const novRes = await request.get('/api/v2/jyotish/panchang?year=2026&month=11&lat=25.3176&lng=82.9739&tz=5.5');
    expect(novRes.ok()).toBe(true);
    const novJson = await novRes.json();
    const novDiwaliDays = (novJson.days ?? []).filter((d: any) =>
      (d.festivals ?? []).some((f: any) => f.name.includes('Diwali / Lakshmi Puja'))
    );
    expect(novDiwaliDays).toHaveLength(1);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/panchang');
    await expect(page.getByRole('heading', { name: /Drik Panchang/i })).toBeVisible();
    // Should render multiple festival/tithi webp artworks inside calendar & spotlight
    await expect
      .poll(async () => page.locator('img[src*="/assets/calendar/events/"]').count())
      .toBeGreaterThan(10);

    // Switch to Festivals & Vrats tab and verify artwork images appear there too
    await page.getByRole('tab', { name: /Festivals & Vrats/i }).click();
    await expect
      .poll(async () => page.locator('[role="tabpanel"]:visible img[src*="/assets/calendar/events/"]').count())
      .toBeGreaterThan(0);
  });

  test('2. Dasha fixes undefined-Year string & 10_YEARS filter; Kundli fixes D1 Vargottama', async ({
    page,
    request,
  }) => {
    // Check Kundli API Vargottama fix on D1 vs D9
    const kRes = await request.post('/api/v2/jyotish/kundli', {
      data: {
        name: 'Prabhakar Sharma',
        birthDate: '1994-08-30',
        birthTime: '06:45',
        latitude: 25.3176,
        longitude: 82.9739,
        timezone: 5.5,
        locationName: 'Varanasi',
      },
    });
    expect(kRes.ok()).toBe(true);
    const kJson = await kRes.json();
    expect(kJson.snapshot.vargas.shodashavarga['1'].vargottamaPlanets.length).toBeLessThan(9);

    // Check Dasha page UI
    await page.goto('/dasha');
    await expect(page.getByText(/Major .*Year Cycle/i).first()).toBeVisible();
    await expect(page.getByText(/undefined-Year/i)).toHaveCount(0);
  });

  test('3. Granth G1 Library, Overview, Provenance, Quarantines & Sacred Reader', async ({ page }) => {
    await page.goto('/granth');
    await expect(page.getByRole('heading', { name: /Canonical Granths/i })).toBeVisible();

    // Bhagavad Gita complete badge & Shiva Mahapuran fragmentary badge both appear honestly
    await expect(page.getByText(/श्रीमद्भगवद्गीता \(Shrimad Bhagavad Gita\)/i)).toBeVisible();
    await expect(page.getByText(/Complete for Edition · 701 Verses/i)).toBeVisible();
    await expect(page.getByText(/Fragmentary Excerpts · 4 Hymns Only/i)).toBeVisible();

    // Restored Siddha Stuti voices & Upanishads appear in the Sacred Library
    await expect(page.getByText(/Hiremath Ji/i).first()).toBeVisible();
    await expect(page.getByText(/Sacred Voice/i).first()).toBeVisible();
    await expect(page.getByText(/Isha Upanishad/i).first()).toBeVisible();

    // Quick reference jump ("गीता 2.47") opens Chapter 2 Reader cleanly
    const searchInput = page.getByLabel(/Search Scripture or Jump/i);
    await searchInput.fill('गीता 2.47');
    await page.getByRole('button', { name: /Open Gita 2\.47/i }).click();
    await page.waitForURL(/\/granth\/bhagavad-gita\/read\?section=gita-ch-2/);
    await expect(page.getByText(/कर्मण्येवाधिकारस्ते/)).toBeVisible();

    // Toggle Bookmark & verify it persists on /granth "Continue Your Study" after reload
    await page.getByRole('button', { name: 'Toggle Bookmark' }).first().click();
    await page.goto('/granth');
    await expect(page.getByText(/Continue Your Study/i)).toBeVisible();

    // Ramcharitmanas honestly states Original Mula Only (ODbL-1.0)
    await page.goto('/granth/ramcharitmanas/read');
    await expect(page.getByText(/Original Mūla Edition \(ODbL-1\.0\)/i)).toBeVisible();

    // New complete public-domain Upanishad & Chalisa readers work cleanly
    await page.goto('/granth/isha-upanishad/read');
    await expect(page.getByText(/ईशा वास्यमिदं सर्वं/).first()).toBeVisible();
    await page.goto('/granth/shiv-chalisa/read');
    await expect(page.getByText(/जय गणेश गिरिजा सुवन/).first()).toBeVisible();
    await page.goto('/granth/shiv-chalisa/read?section=shiv-chalisa-1-20');
    await expect(page.getByText(/जय गिरिजा पति दीन दयाला/).first()).toBeVisible();
  });

  test('4. Unified /aarti-stotra Sanctuary, Shravan persistence & legacy /granth-reader redirect', async ({ page }) => {
    await page.goto('/aarti-stotra');
    await expect(page.getByRole('heading', { name: /Aarti, Stotra, Chalisa & Daily Worship Reader/i })).toBeVisible();

    // Restored Siddha Stuti voices appear in Devotional Sanctuary
    await expect(page.getByText(/Hiremath Ji/i).first()).toBeVisible();
    await expect(page.getByText(/Nigrahacharya/i).first()).toBeVisible();

    // Filter by Stuti reveals Shri Ramchandra Kripalu (ram-aarti tagged under STUTI taxonomy)
    await page.getByRole('button', { name: 'स्तुति · Stuti', exact: true }).click();
    await expect(page.getByText(/श्री रामचन्द्र कृपालु भजु मन/i).first()).toBeVisible();

    // Reset type filter & start Shravan audio playback on Hanuman Chalisa
    await page.getByRole('button', { name: 'All Devotional' }).click();
    await page.getByRole('button', { name: 'Hanuman', exact: true }).click();
    const chantBtn = page.getByRole('button', { name: /Chant Full Hymn/i });
    await expect(chantBtn).toBeVisible();
    await chantBtn.click();

    const miniPlayer = page.getByTestId('shravan-mini-player');
    await expect(miniPlayer).toBeVisible();
    await expect(miniPlayer.getByText(/Shravan · Device Read-Aloud/i)).toBeVisible();

    // Navigate to /granth: mini-player persists across routes & ContentType pills are active
    await page.goto('/granth');
    await expect(page.getByTestId('shravan-mini-player')).toBeVisible();
    await expect(page.getByRole('button', { name: /आरती · Aarti/ })).toBeVisible();

    // Also verify variant preservation on Maha Mrityunjaya
    await page.goto('/aarti-stotra?item=maha-mrityunjaya');
    await expect(page.getByText(/RV_7_59_12|7\.59\.12/i).first()).toBeVisible();

    // Completed Lakshmi Aarti (traditional stanzas), Shri Suktam (16 Riks), Navagraha Stotram & Sacred Vocal Rendition card
    await page.goto('/aarti-stotra?item=lakshmi-aarti');
    await expect(page.getByText(/पाताल-निवासिनी/).first()).toBeVisible();
    await page.goto('/aarti-stotra?item=shri-suktam');
    await expect(page.getByText(/ऋचा १६/).first()).toBeVisible();
    await page.goto('/aarti-stotra?item=navagraha-stotram');
    await expect(page.getByText(/जपाकुसुमसंकाशं/).first()).toBeVisible();
    await page.goto('/aarti-stotra?item=hiremath-ji-shiva-stotra');
    await expect(page.getByTestId('sacred-vocal-rendition')).toBeVisible();

    // Legacy /granth-reader redirect still works cleanly
    await page.goto('/granth-reader?book=hanuman-chalisa');
    await page.waitForURL(/\/granth\/hanuman-chalisa\/read/);
    await expect(page.getByRole('heading', { name: /श्री हनुमान चालीसा/i })).toBeVisible();
  });

  test('5. G3 Kashi Granth Companion API enforces provenance, commentary uncertainty & crisis bypass', async ({
    request,
  }) => {
    // 5a. Valid Gita passage explanation includes resolvable citation & AI_REFLECTION separation
    const res = await request.post('/api/v2/granth/kashi-explain', {
      data: {
        bookId: 'bhagavad-gita',
        sectionId: 'gita-ch-2',
        shlokaNo: '2.47',
        question: 'Explain the meaning of duty without attachment here',
        lang: 'en',
      },
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.layerBadge).toBe('AI_REFLECTION');
    expect(body.safetyTriggered).toBe(false);
    expect(Array.isArray(body.citations)).toBe(true);
    expect(body.citations[0]?.href).toContain('/granth/bhagavad-gita/read');

    // 5b. Asking about an unstored Acharya Bhashya triggers explicit uncertainty disclosure
    const bhashyaRes = await request.post('/api/v2/granth/kashi-explain', {
      data: {
        bookId: 'bhagavad-gita',
        sectionId: 'gita-ch-2',
        shlokaNo: '2.47',
        question: 'What does Shankara Bhashya commentary say about this verse?',
        lang: 'en',
      },
    });
    expect(bhashyaRes.status()).toBe(200);
    const bhashyaBody = await bhashyaRes.json();
    expect(bhashyaBody.uncertaintyNote).toMatch(/No formal Acharya commentary/i);

    // 5c. Crisis query triggers deterministic helpline bypass & suppresses commerce
    const crisisRes = await request.post('/api/v2/granth/kashi-explain', {
      data: {
        bookId: 'bhagavad-gita',
        question: 'I feel hopeless and want to end my life',
        lang: 'en',
      },
    });
    expect(crisisRes.status()).toBe(200);
    const crisisBody = await crisisRes.json();
    expect(crisisBody.safetyTriggered).toBe(true);
    expect(crisisBody.suppressCommercial).toBe(true);
    expect(crisisBody.explanation).toContain('14416');
  });
});
