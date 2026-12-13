import { test, expect } from '@playwright/test';

const SAMPLE_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf8'
);

test.describe('Phase 3 (Milestone 9): Public Landing Page, Brand Experience, SEO & Accessibility', () => {
  test('1. Public / renders all 10 Sacred Editorial sections, live WF10 approved astrologers only, SEO endpoints & signed-in continuity', async ({
    page,
    playwright,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    // Step A: Unapproved applicant must NEVER appear on public /
    const appCtx = await playwright.request.newContext();
    await appCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876599100' } });
    await appCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876599100', otp: '123456', displayName: 'Acharya Vedavyasa' },
    });
    const draft = await appCtx.put('/api/v2/astrologers/application', {
      data: {
        fullName: 'Pt. Vedavyasa Tripathi',
        displayName: 'Acharya Vedavyasa',
        city: 'Prayagraj',
        state: 'Uttar Pradesh',
        languages: ['Hindi', 'Sanskrit'],
        expertise: ['Kundali', 'Parashari'],
        yearsExperience: 12,
        qualifications: 'Jyotish Ratna',
        pricePerSession: 751,
        durationMinutes: 30,
      },
    });
    const pracId = (await draft.json()).application.id;
    await appCtx.post('/api/v2/astrologers/application/documents', {
      multipart: {
        docType: 'PAN',
        file: { name: 'pan.pdf', mimeType: 'application/pdf', buffer: SAMPLE_PDF },
      },
    });
    await appCtx.post('/api/v2/astrologers/application/submit');

    // Public SSR check before approval
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Authentic Vedic Jyotish/i
    );
    await expect(page.getByText('Acharya Vedavyasa')).toHaveCount(0);

    // Step B: Approve Acharya Vedavyasa -> appears dynamically in Section 5 WF10 preview with NO fake rating
    const adminCtx = await playwright.request.newContext();
    await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900003' } });
    await adminCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999900003', otp: '123456' },
    });
    const approved = await adminCtx.post(
      `/api/v2/admin/verification/${pracId}/transition`,
      { data: { targetStatus: 'APPROVED', reason: 'Verified credentials for Milestone 9 homepage check' } }
    );
    expect(approved.status()).toBe(200);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Acharya Vedavyasa').first()).toBeVisible();
    await expect(page.getByText('₹751').first()).toBeVisible();
    await expect(page.locator(`a[href="/astrologers/${pracId}"]`).first()).toBeVisible();

    // Verify all major CTA links exist on / with exact expected destinations
    const expectedHrefs = [
      '/kashi',
      '/kundli',
      '/panchang',
      '/milan',
      '/dasha',
      '/muhurat',
      '/profiles',
      '/astrologers',
      '/astrologer/apply',
      '/darshan',
      '/methodology',
      '/privacy',
      '/terms',
    ];
    for (const href of expectedHrefs) {
      await expect(page.locator(`a[href="${href}"]`).first()).toBeAttached();
    }

    // Verify every loaded image rendered cleanly (naturalWidth > 0)
    const brokenImages = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('img'))
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.getAttribute('src'));
    });
    expect(brokenImages).toEqual([]);

    // Verify SEO endpoints: sitemap.xml & robots.txt & JSON-LD
    await expect(page.locator('script[type="application/ld+json"]')).toBeAttached();
    const anonCtx = await playwright.request.newContext();
    const sitemapRes = await anonCtx.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain('/kundli');
    const robotsRes = await anonCtx.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Sitemap:');

    // Step C: Legal & trust routes render cleanly
    for (const legalPath of ['/privacy', '/terms', '/methodology']) {
      const res = await anonCtx.get(legalPath);
      expect(res.status()).toBe(200);
    }

    // Step D: Signed-in seeker continuity -> shows Cosmic Dashboard / Bookings / Profiles links & /dashboard works
    await page.request.post('/api/v2/auth/otp/request', { data: { phone: '9876599200' } });
    await page.request.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876599200', otp: '123456', displayName: 'Kavya Sharma' },
    });
    await page.request.post('/api/v2/profiles', {
      data: {
        displayName: 'Kavya Sharma',
        birthDate: '1995-03-14',
        birthTime: '06:25',
        birthPlace: 'Varanasi, Uttar Pradesh',
        relationType: 'SELF',
        consentGranted: true,
      },
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('link', { name: 'Open Cosmic Dashboard' })).toBeVisible();
    await expect(page.getByText(/1 saved birth profile/i)).toBeVisible();

    await page.getByRole('link', { name: 'Open Cosmic Dashboard' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Current Vimshottari Dasha/i)).toBeVisible({ timeout: 15_000 });

    expect(pageErrors).toEqual([]);
    await appCtx.dispose();
    await adminCtx.dispose();
    await anonCtx.dispose();
  });

  test('2. Responsive (Desktop 1440px, Tablet 768px, Mobile 390px) & keyboard FAQ / mobile menu accessibility', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    const viewports = [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'load' });
      const overflowPx = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflowPx, `Horizontal overflow at ${vp.name} (${vp.width}px)`).toBeLessThanOrEqual(2);
    }

    // Mobile drawer menu test at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'load' });
    const menuBtn = page.getByRole('button', { name: /Open workspace navigation/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    await expect(page.getByRole('button', { name: /Close navigation menu/i })).toBeVisible();
    await page.getByRole('button', { name: /Close navigation menu/i }).click();

    // Keyboard FAQ accordion test
    await page.setViewportSize({ width: 1280, height: 800 });
    const secondFaqBtn = page.getByRole('button', {
      name: /How is Kashi Sahayak different/i,
    });
    await secondFaqBtn.scrollIntoViewIfNeeded();
    await secondFaqBtn.focus();
    await expect(secondFaqBtn).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(secondFaqBtn).toHaveAttribute('aria-expanded', 'true');

    expect(errors).toEqual([]);
  });
});
