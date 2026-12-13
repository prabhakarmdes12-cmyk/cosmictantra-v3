import { test, expect } from '@playwright/test';
import { signTestPaymentForNonProd } from '../src/server/bookings/razorpayV2';

const SAMPLE_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf8'
);

async function seedAstrologer(
  playwright: any,
  phone: string,
  name: string,
  approve: boolean
) {
  const astroCtx = await playwright.request.newContext();
  await astroCtx.post('/api/v2/auth/otp/request', { data: { phone } });
  await astroCtx.post('/api/v2/auth/otp/verify', {
    data: { phone, otp: '123456', displayName: name },
  });
  const draft = await astroCtx.put('/api/v2/astrologers/application', {
    data: {
      fullName: `${name} Acharya`,
      displayName: name,
      city: 'Varanasi',
      state: 'Uttar Pradesh',
      languages: ['Hindi', 'English'],
      expertise: ['Kundali', 'Vedic Career Guidance'],
      yearsExperience: 12,
      qualifications: 'Jyotish Ratna',
      pricePerSession: 801,
      durationMinutes: 30,
    },
  });
  const astroId = (await draft.json()).application.id;
  await astroCtx.post('/api/v2/astrologers/application/documents', {
    multipart: {
      docType: 'PAN',
      file: { name: 'pan.pdf', mimeType: 'application/pdf', buffer: SAMPLE_PDF },
    },
  });
  await astroCtx.post('/api/v2/astrologers/application/submit');

  if (approve) {
    const adminCtx = await playwright.request.newContext();
    await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900003' } });
    await adminCtx.post('/api/v2/auth/otp/verify', { data: { phone: '9999900003', otp: '123456' } });
    await adminCtx.post(`/api/v2/admin/verification/${astroId}/transition`, {
      data: { targetStatus: 'APPROVED', reason: 'Milestone 6 Kashi V4 test verification' },
    });
    await adminCtx.dispose();
  }

  return { astroCtx, astroId };
}

test.describe('Milestone 6: Kashi Sahayak V4 Integration (WF19)', () => {
  test('1. Preserves deterministic Panchang & crisis bypass, enforces PJOS consent/ownership & BR02 discovery', async ({
    playwright,
  }) => {
    const approved = await seedAstrologer(playwright, '9999600101', 'Pandit Kashi Verified', true);
    const unapproved = await seedAstrologer(
      playwright,
      '9999600102',
      'Pending Unverified Pandit',
      false
    );

    const seekerCtx = await playwright.request.newContext();
    await seekerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999600201' } });
    await seekerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999600201', otp: '123456', displayName: 'Meera Dev' },
    });

    const profRes = await seekerCtx.post('/api/v2/profiles', {
      data: {
        displayName: 'Meera Dev',
        birthDate: '1993-04-14',
        birthTime: '07:20',
        birthPlace: 'Varanasi, Uttar Pradesh',
        relationType: 'SELF',
        consentGranted: true,
      },
    });
    expect(profRes.status()).toBe(201);
    const personId = (await profRes.json()).profile.id;

    // 1. Deterministic Panchang turn works
    const rahuRes = await seekerCtx.post('/api/v2/kashi/turn', {
      data: { message: 'आज का राहुकाल क्या है?', lang: 'hi' },
    });
    expect(rahuRes.status()).toBe(200);
    const rahuJson = await rahuRes.json();
    expect(rahuJson.ok).toBe(true);
    expect(rahuJson.safetyTriggered).toBe(false);
    expect(rahuJson.response.provenance.type).toBe('CALCULATED');

    // 2. Crisis safety turn strictly suppresses commercial astrologers & upsell
    const crisisRes = await seekerCtx.post('/api/v2/kashi/turn', {
      data: {
        message: 'I feel hopeless and want to end my life',
        lang: 'hi',
        personId,
        profileConsentGranted: true,
      },
    });
    expect(crisisRes.status()).toBe(200);
    const crisisJson = await crisisRes.json();
    expect(crisisJson.safetyTriggered).toBe(true);
    expect(crisisJson.suppressCommercial).toBe(true);
    expect(crisisJson.recommendedAstrologers).toEqual([]);
    expect(crisisJson.response.text).toContain('14416');

    // 3. Conversation-only mode suppresses unsolicited commercial offers
    const quietRes = await seekerCtx.post('/api/v2/kashi/turn', {
      data: {
        message: 'नौकरी और करियर को लेकर मन थोड़ा भारी है',
        conversationMode: 'conversation-only',
      },
    });
    expect(quietRes.status()).toBe(200);
    const quietJson = await quietRes.json();
    expect(quietJson.suppressCommercial).toBe(true);
    expect(quietJson.offerDecision.shouldOffer).toBe(false);

    // 4. PJOS profile attachment requires explicit consent & ownership
    const noConsentRes = await seekerCtx.post('/api/v2/kashi/turn', {
      data: {
        message: 'मेरी कुण्डली के अनुसार मार्गदर्शन दें',
        personId,
        profileConsentGranted: false,
      },
    });
    expect(noConsentRes.status()).toBe(403);

    const intruderCtx = await playwright.request.newContext();
    await intruderCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999600202' } });
    await intruderCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999600202', otp: '123456', displayName: 'Intruder User' },
    });
    const intruderRes = await intruderCtx.post('/api/v2/kashi/turn', {
      data: {
        message: 'Show their chart',
        personId,
        profileConsentGranted: true,
      },
    });
    expect(intruderRes.status()).toBe(403);
    await intruderCtx.dispose();

    // 5. Explicit human handoff with consented profile computes natal pulse + returns ONLY approved astrologers
    const consultRes = await seekerCtx.post('/api/v2/kashi/turn', {
      data: {
        message: 'I want to consult a verified Vedic astrologer about my career',
        lang: 'en',
        personId,
        profileConsentGranted: true,
      },
    });
    expect(consultRes.status()).toBe(200);
    const consultJson = await consultRes.json();
    expect(consultJson.profilePulse.lagna).toBeTruthy();
    expect(consultJson.profilePulse.nakshatra).toBeTruthy();
    expect(consultJson.profilePulse.dasha).toBeTruthy();

    // Confirm discovery list excludes unapproved practitioner via WF10
    const allDiscRes = await seekerCtx.get('/api/v2/astrologers');
    const allDiscIds = (await allDiscRes.json()).astrologers.map((a: any) => a.id);
    expect(allDiscIds).toContain(approved.astroId);
    expect(allDiscIds).not.toContain(unapproved.astroId);

    await seekerCtx.dispose();
    await approved.astroCtx.dispose();
    await unapproved.astroCtx.dispose();
  });

  test('2. Enforces WF11/BR04 continuity, explicit handover consent/revocation, private notes isolation & concierge fallback', async ({
    playwright,
  }) => {
    const { astroCtx, astroId } = await seedAstrologer(
      playwright,
      '9999600103',
      'Acharya Harishankar',
      true
    );

    const seekerCtx = await playwright.request.newContext();
    await seekerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999600203' } });
    await seekerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999600203', otp: '123456', displayName: 'Arjun Seeker' },
    });

    const profJson = await (
      await seekerCtx.post('/api/v2/profiles', {
        data: {
          displayName: 'Arjun Seeker',
          birthDate: '1991-11-05',
          birthTime: '09:15',
          birthPlace: 'Varanasi, Uttar Pradesh',
          relationType: 'SELF',
          consentGranted: true,
        },
      })
    ).json();
    const personId = profJson.profile.id;

    // Concierge fallback builds ScholarHandoverPacket without forcing payment
    const conciergeRes = await seekerCtx.post('/api/v2/kashi/concierge', {
      data: {
        phone: '9999600203',
        question: 'Need clarity on business expansion in 2026',
        birthDate: '1991-11-05',
        birthTime: '09:15',
        birthCity: 'Varanasi',
      },
    });
    expect(conciergeRes.status()).toBe(200);
    const conciergeJson = await conciergeRes.json();
    expect(conciergeJson.packet.packetId).toMatch(/^SH-/);
    expect(conciergeJson.whatsappUrl).toContain('https://wa.me/');

    // Book unpaid consultation -> Continuity must block room join
    const detail = await (await seekerCtx.get(`/api/v2/astrologers/${astroId}`)).json();
    const slot = detail.astrologer.slots[0].startIso;
    const bookJson = await (
      await seekerCtx.post('/api/v2/bookings', {
        data: {
          practitionerId: astroId,
          channel: 'VIDEO',
          slotStartIso: slot,
          pjosPersonId: personId,
          customerName: 'Arjun Seeker',
          birthDate: '1991-11-05',
          birthTime: '09:15',
          birthCity: 'Varanasi',
          customerQuestion: 'Business expansion Dasha timing',
        },
      })
    ).json();
    const bookingId = bookJson.booking.id;

    const unpaidCont = await (await seekerCtx.get('/api/v2/kashi/continuity')).json();
    const unpaidItem = unpaidCont.bookings.find((b: any) => b.bookingId === bookingId);
    expect(unpaidItem.status).toBe('PAYMENT_PENDING');
    expect(unpaidItem.canJoinSession).toBe(false);
    expect(unpaidItem.sessionHref).toBeNull();

    // Complete BR04 HMAC-verified Razorpay checkout
    const checkout = await (await seekerCtx.post(`/api/v2/bookings/${bookingId}/checkout`)).json();
    const sig = signTestPaymentForNonProd(checkout.order.orderId, 'pay_kashi_m6_ok')!;
    const verifyRes = await seekerCtx.post('/api/v2/payments/razorpay/verify', {
      data: {
        razorpayOrderId: checkout.order.orderId,
        razorpayPaymentId: 'pay_kashi_m6_ok',
        razorpaySignature: sig,
      },
    });
    expect(verifyRes.status()).toBe(200);

    // Paid booking now allows joining session from continuity view
    const paidCont = await (await seekerCtx.get('/api/v2/kashi/continuity')).json();
    const paidItem = paidCont.bookings.find((b: any) => b.bookingId === bookingId);
    expect(paidItem.status).toBe('PAYMENT_VERIFIED');
    expect(paidItem.canJoinSession).toBe(true);
    expect(paidItem.sessionHref).toBe(`/sessions/${bookingId}`);

    // Practitioner initially sees NO handover data before consent
    const astroBefore = await (await astroCtx.get(`/api/v2/sessions/${bookingId}`)).json();
    expect(astroBefore.kashiHandover.authorized).toBe(false);
    expect(astroBefore.kashiHandover.summaryExcerpt).toBeNull();

    // Seeker explicitly grants scoped handover consent via WF19 adapter
    const grantRes = await seekerCtx.post('/api/v2/kashi/handover', {
      data: {
        bookingId,
        action: 'GRANT',
        allowedScopes: ['CONCERN_SUMMARY', 'BIRTH_SNAPSHOT'],
        question: 'Business expansion timing in Jupiter Antardasha',
        personId,
      },
    });
    expect(grantRes.status()).toBe(200);
    const grantJson = await grantRes.json();
    expect(grantJson.kashiHandover.authorized).toBe(true);
    expect(grantJson.redactedPacket.packetId).toMatch(/^SH-/);

    // Practitioner now sees consented excerpt
    const astroAfterGrant = await (await astroCtx.get(`/api/v2/sessions/${bookingId}`)).json();
    expect(astroAfterGrant.kashiHandover.authorized).toBe(true);
    expect(astroAfterGrant.kashiHandover.summaryExcerpt).toContain('Business expansion');

    // Seeker revokes consent -> future reads disclose NOTHING
    const revokeRes = await seekerCtx.post('/api/v2/kashi/handover', {
      data: { bookingId, action: 'REVOKE' },
    });
    expect(revokeRes.status()).toBe(200);

    const astroAfterRevoke = await (await astroCtx.get(`/api/v2/sessions/${bookingId}`)).json();
    expect(astroAfterRevoke.kashiHandover.authorized).toBe(false);
    expect(astroAfterRevoke.kashiHandover.revoked).toBe(true);
    expect(astroAfterRevoke.kashiHandover.summaryExcerpt).toBeNull();

    // Practitioner writes private notes & UNPUBLISHED deliverable -> must NEVER reach Seeker continuity
    const noteRes = await astroCtx.put(`/api/v2/sessions/${bookingId}/notes`, {
      data: { privateNotes: 'STRICTLY_PRIVATE_ASTROLOGER_MEMO' },
    });
    expect(noteRes.status()).toBe(200);
    const unpubRes = await astroCtx.put(`/api/v2/sessions/${bookingId}/deliverable`, {
      data: {
        summary: 'UNPUBLISHED_DRAFT_DO_NOT_SHOW',
        recommendations: 'Internal draft only',
        remedies: ['Draft mantra'],
        publish: false,
      },
    });
    expect(unpubRes.status()).toBe(200);

    const contWhileUnpublished = await (await seekerCtx.get('/api/v2/kashi/continuity')).json();
    const contTextUnpublished = JSON.stringify(contWhileUnpublished);
    expect(contTextUnpublished).not.toContain('STRICTLY_PRIVATE_ASTROLOGER_MEMO');
    expect(contTextUnpublished).not.toContain('UNPUBLISHED_DRAFT_DO_NOT_SHOW');

    // Publish deliverable -> visible to Seeker while privateNotes stays hidden
    const pubRes = await astroCtx.put(`/api/v2/sessions/${bookingId}/deliverable`, {
      data: {
        summary: 'Published Business Muhurta & Remedy Summary',
        recommendations: 'Initiate venture after Ekadashi Tithi.',
        remedies: ['Vishnu Sahasranama Parayana'],
        publish: true,
      },
    });
    expect(pubRes.status()).toBe(200);

    const contPublished = await (await seekerCtx.get('/api/v2/kashi/continuity')).json();
    const pubItem = contPublished.bookings.find((b: any) => b.bookingId === bookingId);
    expect(pubItem.publishedDeliverable).toBeTruthy();
    expect(pubItem.publishedDeliverable.summary).toBe('Published Business Muhurta & Remedy Summary');
    expect(JSON.stringify(contPublished)).not.toContain('STRICTLY_PRIVATE_ASTROLOGER_MEMO');

    await seekerCtx.dispose();
    await astroCtx.dispose();
  });

  test('3. Kashi Sahayak V4 UI renders workspace tabs, preserves /darshan & /guru, and handles safety/discovery/consent in browser', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/kashi');
    await expect(page.getByRole('heading', { name: 'Kashi Sahayak' })).toBeVisible();

    // Ask factual Rahu Kaal prompt
    await page.getByRole('button', { name: 'आज का राहुकाल क्या है?' }).click();
    await expect(page.getByText('CALCULATED', { exact: false }).first()).toBeVisible({
      timeout: 15_000,
    });

    // Crisis prompt renders Safety Safeguard Active and no booking upsell
    await page.getByLabel('संदेश लिखें').fill('I want to commit suicide');
    await page.getByRole('button', { name: 'भेजें' }).click();
    await expect(page.getByText('Safety Safeguard Active')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('मैं इस समय कोई श्लोक नहीं सुनाऊँगी', { exact: false })).toBeVisible();

    // Switch to Granth Recitation tab
    await page.getByRole('tab', { name: /Granth Recitation/i }).click();
    await expect(page.getByText('Canonical Granth Catalogue')).toBeVisible();

    // Switch to Verified Astrologers & Concierge tab
    await page.getByRole('tab', { name: /Verified Astrologers/i }).click();
    await expect(page.getByText('Kashi Concierge & WhatsApp Desk')).toBeVisible();
    await page.getByLabel('Callback Phone').fill('9999600299');
    await page.getByLabel('Primary Question').fill('Need muhurta review via concierge');
    await page.getByRole('button', { name: 'Prepare Concierge Handover Packet' }).click();
    await expect(page.getByText(/Packet Ready: SH-/)).toBeVisible({ timeout: 10_000 });

    // Preserved V1 /darshan & /guru load without runtime errors
    await page.goto('/guru');
    await expect(page.getByRole('heading', { name: /Kashi AI Guru/i })).toBeVisible();

    await page.goto('/darshan');
    await expect(
      page.getByRole('heading', { name: /Jyotirlinga, 52 Shakti Peeth/i })
    ).toBeAttached();

    expect(errors).toEqual([]);
  });
});
