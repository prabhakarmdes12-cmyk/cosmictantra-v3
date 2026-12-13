import { test, expect } from '@playwright/test';
import { signTestPaymentForNonProd } from '../src/server/bookings/razorpayV2';

const SAMPLE_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf8'
);

test.describe('Phase 2 (Milestone 8): Practitioner Supply, Availability, Express, Reviews, Payouts & Admin Commerce', () => {
  test('1. Enforces approval gate on availability, BR05 staged revisions, BR03 verified reviews, 85/15 payouts & admin refunds', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const practitionerCtx = await playwright.request.newContext();
    const seekerCtx = await playwright.request.newContext();
    const adminCtx = await playwright.request.newContext();

    // 1. Onboard practitioner (starts as DRAFT -> SUBMITTED)
    await practitionerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876588100' } });
    await practitionerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876588100', otp: '123456', displayName: 'Acharya Raghuram' },
    });

    // Unapproved practitioner blocked from availability / express toggles (403 FORBIDDEN_ROLE or APPROVAL_REQUIRED)
    const blockedAvail = await practitionerCtx.put('/api/v2/astrologer/availability', {
      data: { isAvailableNow: true, expressPriceInr: 1200 },
    });
    expect(blockedAvail.status()).toBe(403);
    expect(['FORBIDDEN_ROLE', 'APPROVAL_REQUIRED']).toContain((await blockedAvail.json()).code);

    const draft = await practitionerCtx.put('/api/v2/astrologers/application', {
      data: {
        fullName: 'Pandit Raghuram Shastri',
        displayName: 'Acharya Raghuram',
        city: 'Kashi',
        state: 'Uttar Pradesh',
        languages: ['Hindi', 'Sanskrit', 'English'],
        expertise: ['Kundali', 'Vedic Remedies'],
        yearsExperience: 14,
        qualifications: 'Jyotish Acharya',
        pricePerSession: 1000,
        durationMinutes: 30,
      },
    });
    expect(draft.status()).toBe(200);
    const practitionerId = (await draft.json()).application.id;

    await practitionerCtx.post('/api/v2/astrologers/application/documents', {
      multipart: {
        docType: 'PAN',
        file: { name: 'pan.pdf', mimeType: 'application/pdf', buffer: SAMPLE_PDF },
      },
    });
    expect((await practitionerCtx.post('/api/v2/astrologers/application/submit')).status()).toBe(
      200
    );

    // 2. Admin approves practitioner
    await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900001' } });
    expect(
      (
        await adminCtx.post('/api/v2/auth/otp/verify', {
          data: { phone: '9999900001', otp: '123456' },
        })
      ).status()
    ).toBe(200);

    const approveRes = await adminCtx.post(
      `/api/v2/admin/verification/${practitionerId}/transition`,
      { data: { targetStatus: 'APPROVED', reason: 'Verified credentials for Milestone 8' } }
    );
    expect(approveRes.status()).toBe(200);

    // 3. Approved practitioner enables Available Now express + weekly IST availability
    const weeklySlots = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      dayOfWeek,
      startTimeIst: '09:30',
      endTimeIst: '12:30',
    }));
    const availPut = await practitionerCtx.put('/api/v2/astrologer/availability', {
      data: { isAvailableNow: true, expressPriceInr: 1200, weeklySlots },
    });
    expect(availPut.status()).toBe(200);
    const availJson = await availPut.json();
    expect(availJson.isAvailableNow).toBe(true);
    expect(availJson.expressPriceInr).toBe(1200);
    expect(availJson.weeklySlots.length).toBe(7);

    // Public discovery ?availableNow=true includes Acharya Raghuram
    const availList = await (await anonCtx.get('/api/v2/astrologers?availableNow=true')).json();
    expect(availList.astrologers.some((a: { id: string }) => a.id === practitionerId)).toBe(true);

    const pubDetail = await (await anonCtx.get(`/api/v2/astrologers/${practitionerId}`)).json();
    expect(pubDetail.astrologer.isAvailableNow).toBe(true);
    expect(pubDetail.astrologer.slots.length).toBeGreaterThan(2);
    expect(pubDetail.astrologer.slots[0].label).toContain('Available Now');

    // 4. BR05: Non-credential edit live, legal/qualification edit staged in pendingRevision
    const profPatch = await practitionerCtx.patch('/api/v2/astrologer/profile', {
      data: {
        displayName: 'Acharya Raghuram (Updated)',
        biography: 'Updated specialization in Prashna and Muhurat.',
        pricePerSession: 1000,
        fullName: 'Dr. Raghuram Shastri',
        qualifications: 'PhD Jyotish, Sampurnanand University',
      },
    });
    expect(profPatch.status()).toBe(200);
    const profJson = await profPatch.json();
    expect(profJson.revisionStaged).toBe(true);
    expect(profJson.consultant.displayName).toBe('Acharya Raghuram (Updated)');

    const adminCommerceBefore = await (await adminCtx.get('/api/v2/admin/commerce')).json();
    expect(
      adminCommerceBefore.pendingRevisions.some(
        (r: { consultantId: string }) => r.consultantId === practitionerId
      )
    ).toBe(true);

    const approveRev = await adminCtx.post('/api/v2/admin/commerce', {
      data: { kind: 'REVISION', id: practitionerId, action: 'APPROVE' },
    });
    expect(approveRev.status()).toBe(200);
    const afterRevDetail = await (
      await anonCtx.get(`/api/v2/astrologers/${practitionerId}`)
    ).json();
    expect(afterRevDetail.astrologer.qualifications).toBe('PhD Jyotish, Sampurnanand University');

    // 5. Seeker creates 2 bookings (Booking A -> PAID -> COMPLETED -> Verified Review; Booking B -> PAID -> Admin Refund)
    await seekerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876588200' } });
    await seekerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876588200', otp: '123456', displayName: 'Meera Joshi' },
    });

    const regularSlots = pubDetail.astrologer.slots.filter(
      (s: { label: string }) => !s.label.includes('Available Now')
    );
    const slotA = regularSlots[0].startIso;
    const slotB = regularSlots[1].startIso;

    const bookARes = await seekerCtx.post('/api/v2/bookings', {
      data: {
        practitionerId,
        channel: 'VIDEO',
        slotStartIso: slotA,
        customerName: 'Meera Joshi',
        birthDate: '1994-05-20',
        birthTime: '06:40',
        birthCity: 'Pune',
        customerQuestion: 'Career path 2027?',
      },
    });
    expect(bookARes.status()).toBe(201);
    const bookingA = (await bookARes.json()).booking;

    const bookBRes = await seekerCtx.post('/api/v2/bookings', {
      data: {
        practitionerId,
        channel: 'AUDIO',
        slotStartIso: slotB,
        customerName: 'Meera Joshi',
        birthDate: '1994-05-20',
        birthTime: '06:40',
        birthCity: 'Pune',
        customerQuestion: 'Secondary slot to test refund',
      },
    });
    expect(bookBRes.status()).toBe(201);
    const bookingB = (await bookBRes.json()).booking;

    // BR03: Review before completion/payment must fail 409
    const earlyReview = await seekerCtx.post(`/api/v2/bookings/${bookingA.id}/review`, {
      data: { rating: 5, comment: 'Too early!' },
    });
    expect(earlyReview.status()).toBe(409);

    // Pay both bookings via Razorpay HMAC verify
    for (const [idx, bk] of [bookingA, bookingB].entries()) {
      const co = await (await seekerCtx.post(`/api/v2/bookings/${bk.id}/checkout`)).json();
      const payId = `pay_m8_${idx + 1}`;
      const sig = signTestPaymentForNonProd(co.order.orderId, payId)!;
      const ver = await seekerCtx.post('/api/v2/payments/razorpay/verify', {
        data: { razorpayOrderId: co.order.orderId, razorpayPaymentId: payId, razorpaySignature: sig },
      });
      expect(ver.status()).toBe(200);
    }

    // Complete Booking A
    expect(
      (
        await practitionerCtx.post(`/api/v2/astrologer/sessions/${bookingA.id}/transition`, {
          data: { nextStatus: 'IN_CONSULTATION' },
        })
      ).status()
    ).toBe(200);
    expect(
      (
        await practitionerCtx.post(`/api/v2/astrologer/sessions/${bookingA.id}/transition`, {
          data: { nextStatus: 'COMPLETED', practitionerNotes: 'Recommended Sun mantra.' },
        })
      ).status()
    ).toBe(200);

    // BR03: Verified Review succeeds once, updates rating/reviewCount, blocks duplicate
    const revOk = await seekerCtx.post(`/api/v2/bookings/${bookingA.id}/review`, {
      data: { rating: 5, comment: 'Deeply accurate Vimshottari insights.' },
    });
    expect(revOk.status()).toBe(201);
    expect((await revOk.json()).review.rating).toBe(5);

    const revDup = await seekerCtx.post(`/api/v2/bookings/${bookingA.id}/review`, {
      data: { rating: 4, comment: 'Duplicate attempt' },
    });
    expect(revDup.status()).toBe(409);

    const afterRevPub = await (await anonCtx.get(`/api/v2/astrologers/${practitionerId}`)).json();
    expect(afterRevPub.astrologer.rating).toBe(5);
    expect(afterRevPub.astrologer.reviewCount).toBe(1);
    expect(afterRevPub.astrologer.reviews.length).toBe(1);

    // 6. Earnings (85% net / 15% commission), Bank KYC, Payout & Admin Commerce settlement + refund
    const earnBefore = await (await practitionerCtx.get('/api/v2/astrologer/earnings')).json();
    expect(earnBefore.commissionRatePercent).toBe(15);
    expect(earnBefore.grossEarnedInr).toBeGreaterThanOrEqual(1000);
    expect(earnBefore.availableNetInr).toBeGreaterThanOrEqual(850);

    // Payout without bank KYC rejected 400 BANK_KYC_REQUIRED
    const noKycPayout = await practitionerCtx.post('/api/v2/astrologer/earnings', {
      data: { amountNetInr: 850 },
    });
    expect(noKycPayout.status()).toBe(400);
    expect((await noKycPayout.json()).code).toBe('BANK_KYC_REQUIRED');

    // Save Bank KYC
    const saveKyc = await practitionerCtx.put('/api/v2/astrologer/earnings', {
      data: {
        bankAccountHolder: 'Raghuram Shastri',
        bankIfsc: 'SBIN0001234',
        accountNumber: '123456789012',
        upiId: 'raghuram@sbi',
      },
    });
    expect(saveKyc.status()).toBe(200);

    // Request payout of Rs. 850
    const reqPayout = await practitionerCtx.post('/api/v2/astrologer/earnings', {
      data: { amountNetInr: 850 },
    });
    expect(reqPayout.status()).toBe(200);
    const payoutId = (await reqPayout.json()).payout.id;

    // Admin marks payout PAID
    const payApprove = await adminCtx.post('/api/v2/admin/commerce', {
      data: { kind: 'PAYOUT', id: payoutId, action: 'PAID', reason: 'UTR888999001' },
    });
    expect(payApprove.status()).toBe(200);
    expect((await payApprove.json()).payout.status).toBe('PAID');

    // Admin issues refund on Booking B
    const refundRes = await adminCtx.post('/api/v2/admin/commerce', {
      data: { kind: 'REFUND', id: bookingB.id, reason: 'Seeker requested rescheduling refund' },
    });
    expect(refundRes.status()).toBe(200);
    const refundJson = await refundRes.json();
    expect(refundJson.booking.paymentStatus).toBe('REFUNDED');
    expect(refundJson.booking.status).toBe('CANCELLED');

    await anonCtx.dispose();
    await practitionerCtx.dispose();
    await seekerCtx.dispose();
    await adminCtx.dispose();
  });

  test('2. Browser routes /astrologers/join, /astrologer/availability, /astrologer/profile, /astrologer/earnings & /admin/commerce render cleanly', async ({
    page,
    browser,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    // Public Astrologer Join Landing Page & Marketplace Available Now filter
    await page.goto('/astrologers/join', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByText(/Share Your Astrological Expertise with a Wider Community/i)
    ).toBeVisible();

    await page.goto('/astrologers', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Available Now/i }).click();

    // Sign in as Admin in browser context to verify portal + admin commerce pages cleanly
    await page.request.post('/api/v2/auth/otp/request', { data: { phone: '9999900001' } });
    await page.request.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999900001', otp: '123456' },
    });

    await page.goto('/admin/commerce', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Admin Commerce, Payouts/i)).toBeVisible();

    // Sign in as practitioner in a clean browser context
    const pracCtx = await browser.newContext();
    const pracPage = await pracCtx.newPage();
    pracPage.on('pageerror', (e) => errors.push(e.message));

    await pracPage.request.post('/api/v2/auth/otp/request', { data: { phone: '9876588100' } });
    await pracPage.request.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876588100', otp: '123456' },
    });

    for (const route of ['/astrologer/availability', '/astrologer/profile', '/astrologer/earnings']) {
      await pracPage.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(pracPage.locator('main')).toBeVisible();
    }

    await pracCtx.close();
    expect(errors).toEqual([]);
  });
});
