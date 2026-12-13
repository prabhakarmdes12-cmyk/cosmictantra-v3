import { test, expect } from '@playwright/test';
import { signTestPaymentForNonProd } from '../src/server/bookings/razorpayV2';

test.describe('Phase 5 (Milestone 11): Health Telemetry, Transactional Notifications & Admin Launch Analytics (WF18)', () => {
  test('1. /api/v2/health, Notification auto-dispatch + mark read, and /api/v2/admin/analytics RBAC + metrics', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const seekerCtx = await playwright.request.newContext();
    const adminCtx = await playwright.request.newContext();

    // 1. System Health & Cutover Readiness Telemetry
    const healthRes = await anonCtx.get('/api/v2/health');
    expect(healthRes.status()).toBe(200);
    const health = await healthRes.json();
    expect(health.ok).toBe(true);
    expect(health.ephemerisOk).toBe(true);
    expect(['MEMORY_FALLBACK', 'POSTGRES_CONNECTED']).toContain(health.persistenceMode);

    // 2. Seeker purchases Paid Report -> triggers automatic REPORT_READY notification
    await seekerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876569100' } });
    await seekerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876569100', otp: '123456', displayName: 'Aarav Kulkarni' },
    });

    const ordRes = await seekerCtx.post('/api/v2/reports/orders', {
      data: {
        productSlugOrId: 'annual-varshaphal-forecast',
        locale: 'en',
        subjectName: 'Aarav Kulkarni',
        birthDate: '1990-05-12',
        birthTime: '09:15',
        birthPlace: 'Varanasi, Uttar Pradesh',
      },
    });
    const repOrder = (await ordRes.json()).order;
    const co = await (await seekerCtx.post(`/api/v2/reports/orders/${repOrder.id}/checkout`)).json();
    const sig = signTestPaymentForNonProd(co.order.orderId, 'pay_m11_notif_01')!;
    const ver = await seekerCtx.post('/api/v2/reports/orders/verify', {
      data: { razorpayOrderId: co.order.orderId, razorpayPaymentId: 'pay_m11_notif_01', razorpaySignature: sig },
    });
    expect(ver.status()).toBe(200);

    // Inspect unread notifications -> verify REPORT_READY arrived, then mark all read
    const notifBefore = await (await seekerCtx.get('/api/v2/notifications')).json();
    expect(notifBefore.unreadCount).toBeGreaterThanOrEqual(1);
    expect(notifBefore.notifications.some((n: { type: string }) => n.type === 'REPORT_READY')).toBe(
      true
    );

    expect((await seekerCtx.patch('/api/v2/notifications', { data: {} })).status()).toBe(200);
    const notifAfter = await (await seekerCtx.get('/api/v2/notifications')).json();
    expect(notifAfter.unreadCount).toBe(0);

    // 3. Admin Analytics RBAC & Metrics Check
    expect((await seekerCtx.get('/api/v2/admin/analytics')).status()).toBe(403);
    await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900001' } });
    await adminCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999900001', otp: '123456' },
    });

    const analyticsRes = await adminCtx.get('/api/v2/admin/analytics');
    expect(analyticsRes.status()).toBe(200);
    const analytics = await analyticsRes.json();
    expect(analytics.metrics.launchTargets.astrologersTarget).toBe(10);
    expect(analytics.metrics.launchTargets.templesTarget).toBe(10);
    expect(analytics.metrics.commerce.reportGrossInr).toBeGreaterThanOrEqual(399);

    await anonCtx.dispose();
    await seekerCtx.dispose();
    await adminCtx.dispose();
  });

  test('2. Browser routes /notifications & /admin/analytics render cleanly with zero runtime errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.request.post('/api/v2/auth/otp/request', { data: { phone: '9999900001' } });
    await page.request.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999900001', otp: '123456' },
    });

    await page.goto('/notifications', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { level: 1, name: /Notifications/i })).toBeVisible();

    await page.goto('/admin/analytics', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: /Marketplace Analytics & 10\+10 Readiness/i })).toBeVisible();
    await expect(page.getByText(/10-Astrologer Launch Supply/i)).toBeVisible();
    await expect(page.getByText(/10-Temple Partner Launch Supply/i)).toBeVisible();

    await page.goto('/login', { waitUntil: 'load' });
    await expect(page.getByLabel(/Email for Free OTP Delivery/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('3. Chiti Console overview bridge denies unauthenticated/invalid secret and serves Admin consolidated telemetry', async ({
    request,
    playwright,
  }) => {
    const anonOverview = await request.get('/api/v2/console/overview');
    expect(anonOverview.status()).toBe(401);

    const invalidSecretOverview = await request.get('/api/v2/console/overview', {
      headers: { 'x-chiti-console-secret': 'wrong-secret' },
    });
    expect(invalidSecretOverview.status()).toBe(401);

    const adminCtx = await playwright.request.newContext({ baseURL: 'http://localhost:3006' });
    await adminCtx.post('/api/v2/auth/otp/request', {
      data: { phone: '9999900001', email: 'admin@example.com' },
    });
    const verifyRes = await adminCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9999900001', otp: '123456' },
    });
    expect(verifyRes.status()).toBe(200);

    const overviewRes = await adminCtx.get('/api/v2/console/overview');
    expect(overviewRes.status()).toBe(200);
    const body = await overviewRes.json();
    expect(body.ok).toBe(true);
    expect(body.metrics.launchTargets.astrologersTarget).toBe(10);
    expect(body.metrics.launchTargets.templesTarget).toBe(10);
    expect(Array.isArray(body.applications)).toBe(true);
    expect(Array.isArray(body.partners)).toBe(true);
    expect(typeof body.systemReadiness.storageDriver).toBe('string');

    await adminCtx.dispose();
  });
});
