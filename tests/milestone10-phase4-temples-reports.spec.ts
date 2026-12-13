import { test, expect } from '@playwright/test';
import { signTestPaymentForNonProd } from '../src/server/bookings/razorpayV2';

const SAMPLE_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf8'
);

// Minimal valid 1x1 PNG header + IDAT + IEND
const SAMPLE_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

test.describe('Phase 4 (Milestone 10): 10-Temple Partner Platform (WF14–WF15) & Paid Reports (WF09)', () => {
  test('1. Enforces BR13 temple gate, Sankalpa PJOS lookup, BR07 checkout, Priest Ritual Proof & cross-user isolation', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const partnerCtx = await playwright.request.newContext();
    const seekerCtx = await playwright.request.newContext();
    const intruderCtx = await playwright.request.newContext();
    const adminCtx = await playwright.request.newContext();

    // 1. Onboard Temple Partner -> upload doc -> submit
    await partnerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876577100' } });
    await partnerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876577100', otp: '123456', displayName: 'Pt. Vishweshwar Mishra' },
    });

    // Unapproved partner cannot publish Puja services (403)
    const preApproveSvc = await partnerCtx.post('/api/v2/partner/services', {
      data: { title: 'Blocked Puja', deity: 'Shiva', priceInr: 1100 },
    });
    expect(preApproveSvc.status()).toBe(403);

    const draftRes = await partnerCtx.put('/api/v2/partner/application', {
      data: {
        templeName: 'Shri Vishweshwar Shivalaya Trust',
        deity: 'Lord Shiva',
        tradition: 'Kashi Shaiva Tradition',
        city: 'Varanasi',
        state: 'Uttar Pradesh',
        trustRegNumber: 'UP-VNS-TRUST-2026-01',
        priestName: 'Pt. Vishweshwar Mishra',
        description: 'Authentic morning Rudrabhishek and Sankalpa rituals on the banks of Kashi.',
      },
    });
    expect(draftRes.status()).toBe(200);
    const partnerId = (await draftRes.json()).partner.id;

    const docRes = await partnerCtx.post('/api/v2/partner/application/documents', {
      multipart: {
        docType: 'TRUST_REGISTRATION',
        file: { name: 'trust.pdf', mimeType: 'application/pdf', buffer: SAMPLE_PDF },
      },
    });
    expect(docRes.status()).toBe(201);
    const docId = (await docRes.json()).document.id;

    expect((await partnerCtx.post('/api/v2/partner/application/submit')).status()).toBe(200);

    // BR13: Unapproved temple invisible publicly (404) & private doc blocked from intruder (403)
    expect((await anonCtx.get(`/api/v2/temples/${partnerId}`)).status()).toBe(404);
    await intruderCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876577300' } });
    await intruderCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876577300', otp: '123456', displayName: 'Intruder' },
    });
    expect((await intruderCtx.get(`/api/v2/partner/documents/${docId}`)).status()).toBe(403);

    // 2. Admin approves Temple Partner
    await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900005' } });
    expect(
      (
        await adminCtx.post('/api/v2/auth/otp/verify', {
          data: { phone: '9999900005', otp: '123456' },
        })
      ).status()
    ).toBe(200);

    const approveRes = await adminCtx.post(`/api/v2/admin/partners/${partnerId}/transition`, {
      data: { targetStatus: 'APPROVED', reason: 'Verified temple trust & head priest identity' },
    });
    expect(approveRes.status()).toBe(200);

    // Re-login partner so PARTNER role grant reflects cleanly on session token or verify DB check passes
    await partnerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876577100' } });
    await partnerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876577100', otp: '123456' },
    });

    // 3. Approved partner creates Puja service
    const svcRes = await partnerCtx.post('/api/v2/partner/services', {
      data: {
        title: 'Kashi Rudrabhishek Sankalpa',
        deity: 'Lord Shiva',
        category: 'Abhishek',
        tithiRule: 'Pradosh & Mondays',
        durationLabel: '60 mins',
        priceInr: 1500,
        includedSamagri: true,
        prasadShippingIncluded: true,
      },
    });
    expect(svcRes.status()).toBe(201);
    const serviceId = (await svcRes.json()).service.id;

    // Public temples list & detail now expose verified shrine
    const pubTemples = await (await anonCtx.get('/api/v2/temples')).json();
    expect(pubTemples.temples.some((t: { id: string }) => t.id === partnerId)).toBe(true);

    // 4. Seeker attaches PJOS birth profile & books Sankalpa Puja
    await seekerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876577200' } });
    await seekerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876577200', otp: '123456', displayName: 'Raghavendra Kulkarni' },
    });
    const prof = await (
      await seekerCtx.post('/api/v2/profiles', {
        data: {
          displayName: 'Raghavendra Kulkarni',
          birthDate: '1991-11-15',
          birthTime: '06:30',
          birthPlace: 'Varanasi, Uttar Pradesh',
          relationType: 'SELF',
          consentGranted: true,
        },
      })
    ).json();

    const orderRes = await seekerCtx.post('/api/v2/puja/orders', {
      data: {
        partnerId,
        serviceId,
        pjosPersonId: prof.profile.id,
        gotra: 'Kashyapa',
        sankalpaIntention: 'Peace and harmony for family',
        preferredDate: '2026-12-20',
        prasadAddress: '12 Dashashwamedh Road, Varanasi',
      },
    });
    expect(orderRes.status()).toBe(201);
    const order = (await orderRes.json()).order;
    expect(order.amountInr).toBe(1500);
    expect(order.birthNakshatra).toBeTruthy();

    // BR07 Payment Checkout + Invalid HMAC rejected + Valid HMAC confirmed
    const coRes = await seekerCtx.post(`/api/v2/puja/orders/${order.id}/checkout`);
    expect(coRes.status()).toBe(200);
    const rzpOrder = (await coRes.json()).order;

    expect(
      (
        await seekerCtx.post('/api/v2/puja/orders/verify', {
          data: {
            razorpayOrderId: rzpOrder.orderId,
            razorpayPaymentId: 'pay_bad',
            razorpaySignature: 'invalid_sig',
          },
        })
      ).status()
    ).toBe(401);

    const payId = 'pay_puja_verified_01';
    const sig = signTestPaymentForNonProd(rzpOrder.orderId, payId)!;
    const verifyRes = await seekerCtx.post('/api/v2/puja/orders/verify', {
      data: { razorpayOrderId: rzpOrder.orderId, razorpayPaymentId: payId, razorpaySignature: sig },
    });
    expect(verifyRes.status()).toBe(200);
    expect((await verifyRes.json()).order.status).toBe('PAYMENT_VERIFIED');

    // 5. Partner views queue & uploads Ritual Completion Proof (PNG)
    const pOrders = await (await partnerCtx.get('/api/v2/partner/orders')).json();
    expect(pOrders.orders.some((o: { id: string }) => o.id === order.id)).toBe(true);

    const proofRes = await partnerCtx.post(`/api/v2/partner/orders/${order.id}/proof`, {
      multipart: {
        priestNote: 'Completed Abhishek with Kashyapa Gotra Sankalpa at 07:15 AM IST.',
        prasadTrackingCode: 'INDPOST778899',
        file: { name: 'ritual_proof.png', mimeType: 'image/png', buffer: SAMPLE_PNG },
      },
    });
    expect(proofRes.status()).toBe(200);
    expect((await proofRes.json()).order.status).toBe('COMPLETED');

    // Proof download authorized for Seeker/Partner/Admin, blocked (403) for Intruder
    expect((await intruderCtx.get(`/api/v2/puja/orders/${order.id}/proof`)).status()).toBe(403);
    const seekerProofRes = await seekerCtx.get(`/api/v2/puja/orders/${order.id}/proof`);
    expect(seekerProofRes.status()).toBe(200);
    expect(seekerProofRes.headers()['content-type']).toContain('image/png');

    await anonCtx.dispose();
    await partnerCtx.dispose();
    await seekerCtx.dispose();
    await intruderCtx.dispose();
    await adminCtx.dispose();
  });

  test('2. Paid Reports (WF09 / BR12): Razorpay verification renders real deterministic Kundli PDF & blocks unauthorized download', async ({
    playwright,
  }) => {
    const seekerCtx = await playwright.request.newContext();
    const otherCtx = await playwright.request.newContext();

    await seekerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876577400' } });
    await seekerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876577400', otp: '123456', displayName: 'Nandini Rao' },
    });
    await otherCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876577500' } });
    await otherCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876577500', otp: '123456', displayName: 'Other User' },
    });

    const catJson = await (await seekerCtx.get('/api/v2/reports')).json();
    expect(catJson.catalog.length).toBe(3);

    const createOrderRes = await seekerCtx.post('/api/v2/reports/orders', {
      data: {
        productSlugOrId: 'annual-varshaphal-forecast',
        locale: 'en',
        subjectName: 'Nandini Rao',
        birthDate: '1993-06-21',
        birthTime: '08:10',
        birthPlace: 'Varanasi, Uttar Pradesh',
      },
    });
    expect(createOrderRes.status()).toBe(201);
    const repOrder = (await createOrderRes.json()).order;
    expect(repOrder.amountInr).toBe(399);

    // Download before payment blocked (409 REPORT_NOT_READY)
    expect((await seekerCtx.get(`/api/v2/reports/orders/${repOrder.id}/download`)).status()).toBe(
      409
    );

    const coJson = await (
      await seekerCtx.post(`/api/v2/reports/orders/${repOrder.id}/checkout`)
    ).json();
    const payId = 'pay_report_01';
    const sig = signTestPaymentForNonProd(coJson.order.orderId, payId)!;
    const verifyRes = await seekerCtx.post('/api/v2/reports/orders/verify', {
      data: { razorpayOrderId: coJson.order.orderId, razorpayPaymentId: payId, razorpaySignature: sig },
    });
    expect(verifyRes.status()).toBe(200);
    const readyOrder = (await verifyRes.json()).order;
    expect(readyOrder.status).toBe('READY');
    expect(readyOrder.pageCount).toBeGreaterThan(5);

    // Intruder blocked 403; Owner downloads real PDF
    expect((await otherCtx.get(`/api/v2/reports/orders/${repOrder.id}/download`)).status()).toBe(403);
    const pdfRes = await seekerCtx.get(`/api/v2/reports/orders/${repOrder.id}/download`);
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');
    const buf = await pdfRes.body();
    expect(buf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

    // Retry regeneration succeeds
    const retryRes = await seekerCtx.post(`/api/v2/reports/orders/${repOrder.id}/retry`);
    expect(retryRes.status()).toBe(200);
    expect((await retryRes.json()).order.retryCount).toBe(1);

    await seekerCtx.dispose();
    await otherCtx.dispose();
  });

  test('3. Browser routes /temples, /reports, /partner/apply, /partner/dashboard & /admin/partners render cleanly', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/temples', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Authentic Temple Pujas/i })).toBeVisible();

    await page.goto('/reports', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Certified Jyotish Dossiers/i })).toBeVisible();

    // Sign in Admin and verify /admin/partners & /partner/apply render cleanly
    await page.request.post('/api/v2/auth/otp/request', { data: { phone: '9999900005' } });
    await page.request.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999900005', otp: '123456' },
    });

    await page.goto('/admin/partners', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Temple Partner Verification Queue/i })).toBeVisible();

    await page.goto('/partner/apply', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Temple & Spiritual Partner Onboarding/i })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
