import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { signTestPaymentForNonProd } from '../src/server/bookings/razorpayV2';

const SAMPLE_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf8'
);

const WEBHOOK_SECRET =
  process.env.RAZORPAY_WEBHOOK_SECRET || 'dev-only-razorpay-secret-do-not-use-in-prod';

test.describe('Milestone 4: Discovery (WF10), Booking (WF11) & Razorpay Verification (BR02/BR04)', () => {
  test('1. Enforces BR02 unapproved block, server pricing, BR04 HMAC verify/webhook idempotency & session delivery', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const applicantCtx = await playwright.request.newContext();
    const seekerACtx = await playwright.request.newContext();
    const seekerBCtx = await playwright.request.newContext();
    const adminCtx = await playwright.request.newContext();

    // Sign in applicant -> create SUBMITTED (unapproved) practitioner
    await applicantCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876544100' } });
    await applicantCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876544100', otp: '123456', displayName: 'Acharya Vikram' },
    });
    const draft = await applicantCtx.put('/api/v2/astrologers/application', {
      data: {
        fullName: 'Vikramaditya Mishra',
        displayName: 'Acharya Vikram',
        city: 'Ujjain',
        state: 'Madhya Pradesh',
        languages: ['Hindi', 'English'],
        expertise: ['Kundali', 'Career & Finance'],
        yearsExperience: 9,
        qualifications: 'Jyotish Visharad',
        pricePerSession: 851,
        durationMinutes: 30,
      },
    });
    const practitionerId = (await draft.json()).application.id;
    await applicantCtx.post('/api/v2/astrologers/application/documents', {
      multipart: {
        docType: 'PAN',
        file: { name: 'pan.pdf', mimeType: 'application/pdf', buffer: SAMPLE_PDF },
      },
    });
    await applicantCtx.post('/api/v2/astrologers/application/submit');

    // Sign in Seeker A & create a PJOS birth profile
    await seekerACtx.post('/api/v2/auth/otp/request', { data: { phone: '9876544200' } });
    await seekerACtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876544200', otp: '123456', displayName: 'Seeker A' },
    });
    const pjosA = await (
      await seekerACtx.post('/api/v2/profiles', {
        data: {
          displayName: 'Seeker A Chart',
          birthDate: '1993-04-10',
          birthTime: '07:30',
          birthPlace: 'Patna',
          relationType: 'SELF',
          consentGranted: true,
        },
      })
    ).json();

    // Sign in Seeker B
    await seekerBCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876544300' } });
    await seekerBCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876544300', otp: '123456', displayName: 'Seeker B' },
    });

    const testSlotIso = new Date(Date.now() + 86_400_000).toISOString();

    // BR02: Public profile returns 404 & booking returns 403 while unapproved
    expect((await anonCtx.get(`/api/v2/astrologers/${practitionerId}`)).status()).toBe(404);
    const bookUnapproved = await seekerACtx.post('/api/v2/bookings', {
      data: {
        practitionerId,
        channel: 'VIDEO',
        slotStartIso: testSlotIso,
        pjosPersonId: pjosA.profile.id,
        customerQuestion: 'Career outlook for next 12 months?',
      },
    });
    expect(bookUnapproved.status()).toBe(403);
    expect((await bookUnapproved.json()).code).toBe('PRACTITIONER_NOT_APPROVED');

    // Admin approves Acharya Vikram
    await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900004' } });
    const adminLoginRes = await adminCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999900004', otp: '123456' },
    });
    expect(adminLoginRes.status()).toBe(200);
    const approvedRes = await adminCtx.post(
      `/api/v2/admin/verification/${practitionerId}/transition`,
      {
        data: { targetStatus: 'APPROVED', reason: 'Verified credentials for Milestone 4 test' },
      }
    );
    expect(approvedRes.status()).toBe(200);

    // Public profile & slots now available
    const pubDetail = await (await anonCtx.get(`/api/v2/astrologers/${practitionerId}`)).json();
    expect(pubDetail.ok).toBe(true);
    expect(pubDetail.astrologer.slots.length).toBeGreaterThan(0);
    const chosenSlot = pubDetail.astrologer.slots[0].startIso;

    // Cross-account PJOS profile attachment rejected 403
    const stealProfileBook = await seekerBCtx.post('/api/v2/bookings', {
      data: {
        practitionerId,
        channel: 'VIDEO',
        slotStartIso: chosenSlot,
        pjosPersonId: pjosA.profile.id,
        customerQuestion: 'Attempted cross-account chart leak',
      },
    });
    expect(stealProfileBook.status()).toBe(403);

    // Valid booking ignores client-tampered price and stores server pricePerSession (851)
    const bookRes = await seekerACtx.post('/api/v2/bookings', {
      data: {
        practitionerId,
        channel: 'VIDEO',
        slotStartIso: chosenSlot,
        pjosPersonId: pjosA.profile.id,
        amount: 1, // Attempted fee tampering must be ignored
        customerQuestion: 'Dasha transition and career decisions in 2027',
      },
    });
    expect(bookRes.status()).toBe(201);
    const booking = (await bookRes.json()).booking;
    expect(booking.amount).toBe(851);
    expect(booking.status).toBe('PAYMENT_PENDING');
    expect(booking.paymentStatus).toBe('PENDING');

    // Double-booking same slot fails 409
    const doubleBook = await seekerBCtx.post('/api/v2/bookings', {
      data: {
        practitionerId,
        channel: 'AUDIO',
        slotStartIso: chosenSlot,
        customerName: 'Seeker B',
        birthDate: '1991-01-12',
        birthTime: '11:00',
        birthCity: 'Delhi',
        customerQuestion: 'Trying to double book the same slot',
      },
    });
    expect(doubleBook.status()).toBe(409);

    // Other seeker cannot checkout or view Seeker A's booking
    expect((await seekerBCtx.get(`/api/v2/bookings/${booking.id}`)).status()).toBe(403);
    expect((await seekerBCtx.post(`/api/v2/bookings/${booking.id}/checkout`)).status()).toBe(403);

    // Seeker A creates Razorpay checkout order
    const checkoutRes = await seekerACtx.post(`/api/v2/bookings/${booking.id}/checkout`);
    expect(checkoutRes.status()).toBe(200);
    const { order } = await checkoutRes.json();
    expect(order.amountPaise).toBe(85100);

    // BR04: Fake / invalid signature rejected 401 and booking remains PAYMENT_PENDING
    const fakeVerify = await seekerACtx.post('/api/v2/payments/razorpay/verify', {
      data: {
        razorpayOrderId: order.orderId,
        razorpayPaymentId: 'pay_fake_123',
        razorpaySignature: 'deadbeef0000',
      },
    });
    expect(fakeVerify.status()).toBe(401);
    const stillPending = await (await seekerACtx.get(`/api/v2/bookings/${booking.id}`)).json();
    expect(stillPending.booking.paymentStatus).toBe('PENDING');

    // Invalid webhook signature rejected 401
    const badWebhook = await anonCtx.post('/api/v2/payments/razorpay/webhook', {
      headers: { 'x-razorpay-signature': 'invalid_sig' },
      data: {
        event: 'payment.captured',
        payload: { payment: { entity: { id: 'pay_1', order_id: order.orderId, amount: 85100 } } },
      },
    });
    expect(badWebhook.status()).toBe(401);

    // Webhook with underpaid amount rejected 400
    const underpayBody = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_low', order_id: order.orderId, amount: 100 } } },
    });
    const underpaySig = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(underpayBody)
      .digest('hex');
    const underpayRes = await anonCtx.post('/api/v2/payments/razorpay/webhook', {
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': underpaySig },
      data: underpayBody,
    });
    expect(underpayRes.status()).toBe(400);

    // Valid client HMAC verification confirms booking & computes snapshot
    const paymentId = 'pay_verified_001';
    const validSig = signTestPaymentForNonProd(order.orderId, paymentId)!;
    const verifyOk = await seekerACtx.post('/api/v2/payments/razorpay/verify', {
      data: {
        razorpayOrderId: order.orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
      },
    });
    expect(verifyOk.status()).toBe(200);
    const verifiedJson = await verifyOk.json();
    expect(verifiedJson.booking.status).toBe('PAYMENT_VERIFIED');
    expect(verifiedJson.booking.paymentStatus).toBe('PAID');
    expect(verifiedJson.booking.calculationSnapshot?.lagna).toBeDefined();

    // Replayed webhook returns idempotent 200 without duplicating/erroring
    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: paymentId, order_id: order.orderId, amount: 85100 } } },
    });
    const webhookSig = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(webhookBody)
      .digest('hex');
    const webhookReplay = await anonCtx.post('/api/v2/payments/razorpay/webhook', {
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': webhookSig },
      data: webhookBody,
    });
    expect(webhookReplay.status()).toBe(200);
    expect((await webhookReplay.json()).idempotent).toBe(true);

    // Seeker cannot transition practitioner session (403)
    const seekerStart = await seekerACtx.post(
      `/api/v2/astrologer/sessions/${booking.id}/transition`,
      { data: { nextStatus: 'IN_CONSULTATION' } }
    );
    expect(seekerStart.status()).toBe(403);

    // Verified Astrologer views confirmed session and moves it through IN_CONSULTATION -> COMPLETED
    const sessionsList = await (await applicantCtx.get('/api/v2/astrologer/sessions')).json();
    expect(sessionsList.sessions.some((s: any) => s.id === booking.id)).toBe(true);

    const startRes = await applicantCtx.post(
      `/api/v2/astrologer/sessions/${booking.id}/transition`,
      { data: { nextStatus: 'IN_CONSULTATION' } }
    );
    expect(startRes.status()).toBe(200);
    expect((await startRes.json()).booking.status).toBe('IN_CONSULTATION');

    const completeRes = await applicantCtx.post(
      `/api/v2/astrologer/sessions/${booking.id}/transition`,
      {
        data: {
          nextStatus: 'COMPLETED',
          practitionerNotes: 'Discussed Mercury Antardasha discipline and remedies.',
        },
      }
    );
    expect(completeRes.status()).toBe(200);
    expect((await completeRes.json()).booking.status).toBe('COMPLETED');

    await anonCtx.dispose();
    await applicantCtx.dispose();
    await seekerACtx.dispose();
    await seekerBCtx.dispose();
    await adminCtx.dispose();
  });

  test('2. Browser journey: /astrologers filter -> /astrologers/[id] booking -> /bookings checkout modal', async ({
    page,
    playwright,
  }) => {
    // Seed an approved astrologer via Admin API
    const applicantCtx = await playwright.request.newContext();
    await applicantCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876544500' } });
    await applicantCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876544500', otp: '123456', displayName: 'Acharya Kavita' },
    });
    const draft = await applicantCtx.put('/api/v2/astrologers/application', {
      data: {
        fullName: 'Kavita Upadhyay',
        displayName: 'Acharya Kavita',
        city: 'Haridwar',
        state: 'Uttarakhand',
        languages: ['Hindi', 'English'],
        expertise: ['Marriage / Milan', 'Kundali'],
        yearsExperience: 7,
        qualifications: 'PhD Jyotish',
        pricePerSession: 601,
        durationMinutes: 30,
      },
    });
    const astroId = (await draft.json()).application.id;
    await applicantCtx.post('/api/v2/astrologers/application/documents', {
      multipart: {
        docType: 'AADHAAR_MASKED',
        file: { name: 'aadhaar.pdf', mimeType: 'application/pdf', buffer: SAMPLE_PDF },
      },
    });
    await applicantCtx.post('/api/v2/astrologers/application/submit');

    const adminCtx = await playwright.request.newContext();
    await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900004' } });
    await adminCtx.post('/api/v2/auth/otp/verify', { data: { phone: '9999900004', otp: '123456' } });
    await adminCtx.post(`/api/v2/admin/verification/${astroId}/transition`, {
      data: { targetStatus: 'APPROVED', reason: 'UI test astrologer verified' },
    });

    // Browser Seeker signs in
    await page.goto('/login');
    await page.getByLabel(/Mobile Number/i).fill('9876544600');
    await page.getByRole('button', { name: /Send 6-Digit OTP/i }).click();
    await page.getByLabel(/6-Digit OTP/i).fill('123456');
    await page.getByRole('button', { name: /Verify & Continue/i }).click();
    await expect(page).toHaveURL(/\/profiles/);

    // Navigate to Verified Directory, search & click Acharya Kavita
    await page.goto('/astrologers');
    await page.getByLabel(/Search Name \/ City/i).fill('Kavita');
    await expect(page.getByText('Acharya Kavita')).toBeVisible();
    await page.locator(`a[href="/astrologers/${astroId}"]`).click();

    await expect(page).toHaveURL(new RegExp(`/astrologers/${astroId}`));
    await page.getByLabel(/Subject Name/i).fill('Meera Nair');
    await page.getByLabel(/Your Consultation Question/i).fill('Marriage compatibility check please');
    await page.getByRole('button', { name: /Reserve Slot & Proceed to Payment/i }).click();

    // Redirected cleanly to /bookings with checkout order modal
    await expect(page).toHaveURL(/\/bookings\?checkout=/);
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText(/Order ID:/i)).toBeVisible();

    await applicantCtx.dispose();
    await adminCtx.dispose();
  });
});
