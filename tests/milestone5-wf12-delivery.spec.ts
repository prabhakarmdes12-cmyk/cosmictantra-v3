import { test, expect } from '@playwright/test';
import { signTestPaymentForNonProd } from '../src/server/bookings/razorpayV2';

const SAMPLE_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n',
  'utf8'
);

async function seedVerifiedAstrologer(playwright: any, phone: string, name: string) {
  const astroCtx = await playwright.request.newContext();
  await astroCtx.post('/api/v2/auth/otp/request', { data: { phone } });
  await astroCtx.post('/api/v2/auth/otp/verify', {
    data: { phone, otp: '123456', displayName: name },
  });
  const draft = await astroCtx.put('/api/v2/astrologers/application', {
    data: {
      fullName: `${name} Shastri`,
      displayName: name,
      city: 'Varanasi',
      state: 'Uttar Pradesh',
      languages: ['Hindi', 'English'],
      expertise: ['Kundali', 'Remedies / Upaya'],
      yearsExperience: 10,
      qualifications: 'Jyotish Acharya',
      pricePerSession: 701,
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

  const adminCtx = await playwright.request.newContext();
  await adminCtx.post('/api/v2/auth/otp/request', { data: { phone: '9999900005' } });
  await adminCtx.post('/api/v2/auth/otp/verify', { data: { phone: '9999900005', otp: '123456' } });
  await adminCtx.post(`/api/v2/admin/verification/${astroId}/transition`, {
    data: { targetStatus: 'APPROVED', reason: 'WF12 test verification' },
  });
  await adminCtx.dispose();

  return { astroCtx, astroId };
}

async function createAndPayBooking(
  seekerCtx: any,
  astroId: string,
  channel: 'VIDEO' | 'AUDIO' | 'CHAT',
  slotIndex: number
) {
  const detail = await (await seekerCtx.get(`/api/v2/astrologers/${astroId}`)).json();
  const slot = detail.astrologer.slots[slotIndex].startIso;

  const bookRes = await seekerCtx.post('/api/v2/bookings', {
    data: {
      practitionerId: astroId,
      channel,
      slotStartIso: slot,
      customerName: 'Seeker Consultation Native',
      birthDate: '1994-08-30',
      birthTime: '06:45',
      birthCity: 'Varanasi',
      customerQuestion: 'Requesting Dasha & career consultation guidance.',
    },
  });
  const bookingId = (await bookRes.json()).booking.id;

  const checkout = await (await seekerCtx.post(`/api/v2/bookings/${bookingId}/checkout`)).json();
  const sig = signTestPaymentForNonProd(checkout.order.orderId, `pay_${bookingId.slice(0, 8)}`)!;
  await seekerCtx.post('/api/v2/payments/razorpay/verify', {
    data: {
      razorpayOrderId: checkout.order.orderId,
      razorpayPaymentId: `pay_${bookingId.slice(0, 8)}`,
      razorpaySignature: sig,
    },
  });

  return bookingId as string;
}

test.describe('Milestone 5: WF12 Consultation Delivery', () => {
  test('1. Enforces admission gates (401/402/403/409), Sabha RTC signaling, reconnection lifecycle, private notes vs deliverables & Kashi handover', async ({
    playwright,
  }) => {
    const anonCtx = await playwright.request.newContext();
    const { astroCtx, astroId } = await seedVerifiedAstrologer(
      playwright,
      '9876566100',
      'Acharya Devendra'
    );

    const seekerCtx = await playwright.request.newContext();
    await seekerCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876566200' } });
    await seekerCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876566200', otp: '123456', displayName: 'Devotee One' },
    });

    const intruderCtx = await playwright.request.newContext();
    await intruderCtx.post('/api/v2/auth/otp/request', { data: { phone: '9876566300' } });
    await intruderCtx.post('/api/v2/auth/otp/verify', {
      data: { phone: '9876566300', otp: '123456', displayName: 'Intruder' },
    });

    const detail = await (await anonCtx.get(`/api/v2/astrologers/${astroId}`)).json();

    // Create unpaid booking -> must block joining with 402 PAYMENT_REQUIRED
    const unpaidBook = await (
      await seekerCtx.post('/api/v2/bookings', {
        data: {
          practitionerId: astroId,
          channel: 'VIDEO',
          slotStartIso: detail.astrologer.slots[0].startIso,
          customerName: 'Unpaid Subject',
          birthDate: '1992-05-05',
          birthTime: '08:00',
          birthCity: 'Patna',
          customerQuestion: 'Testing unpaid room admission block',
        },
      })
    ).json();
    const unpaidId = unpaidBook.booking.id;

    expect((await anonCtx.get(`/api/v2/sessions/${unpaidId}`)).status()).toBe(401);
    expect((await seekerCtx.get(`/api/v2/sessions/${unpaidId}?connect=true`)).status()).toBe(402);

    // Cancel unpaid booking -> must return 409 SESSION_CANCELLED
    await seekerCtx.delete(`/api/v2/bookings/${unpaidId}`);
    expect((await seekerCtx.get(`/api/v2/sessions/${unpaidId}`)).status()).toBe(409);

    // Create paid VIDEO booking
    const paidVideoId = await createAndPayBooking(seekerCtx, astroId, 'VIDEO', 1);

    // Intruder (or unrelated account) blocked 403 on session, signaling, and non-existent IDs
    const intruderJoin = await intruderCtx.get(`/api/v2/sessions/${paidVideoId}`);
    const unknownJoin = await intruderCtx.get('/api/v2/sessions/nonexistent-booking-id');
    expect(intruderJoin.status()).toBe(403);
    expect(unknownJoin.status()).toBe(403);
    expect(await intruderJoin.json()).toEqual(await unknownJoin.json());
    expect(
      (
        await intruderCtx.post(`/api/v2/sessions/${paidVideoId}/signal`, {
          data: { type: 'JOIN_ROOM' },
        })
      ).status()
    ).toBe(403);

    // Verified Seeker & Practitioner join room -> WAITING + ephemeral STUN/TURN iceConfig provisioned
    const seekerJoin = await (
      await seekerCtx.get(`/api/v2/sessions/${paidVideoId}?connect=true`)
    ).json();
    expect(seekerJoin.ok).toBe(true);
    expect(seekerJoin.delivery.state).toBe('WAITING');
    expect(seekerJoin.iceConfig.iceServers.length).toBeGreaterThan(0);

    const astroJoin = await (
      await astroCtx.get(`/api/v2/sessions/${paidVideoId}?connect=true`)
    ).json();
    expect(astroJoin.ok).toBe(true);
    expect(astroJoin.roomSnapshot.participantCount).toBe(2);

    // Relay WebRTC SDP_OFFER via Sabha signaling bridge from Seeker -> Practitioner inbox
    const sendOffer = await seekerCtx.post(`/api/v2/sessions/${paidVideoId}/signal`, {
      data: { type: 'SDP_OFFER', payload: { type: 'offer', sdp: 'v=0\r\no=- 1 1 IN IP4 127.0.0.1' } },
    });
    expect(sendOffer.status()).toBe(200);
    const astroPoll = await (
      await astroCtx.post(`/api/v2/sessions/${paidVideoId}/signal`, {
        data: { type: 'HEARTBEAT' },
      })
    ).json();
    expect(astroPoll.inbox.some((m: any) => m.type === 'SDP_OFFER')).toBe(true);

    // Persistent message works alongside media
    const msgRes = await seekerCtx.post(`/api/v2/sessions/${paidVideoId}/messages`, {
      data: { body: 'Namaste Acharya Ji, can you check my Mercury Dasha?' },
    });
    expect(msgRes.status()).toBe(201);

    // State lifecycle: ACTIVE -> INTERRUPTED -> RECONNECTING (reconnectCount increments) -> ACTIVE
    await astroCtx.post(`/api/v2/sessions/${paidVideoId}`, {
      data: { targetState: 'INTERRUPTED', reason: 'Brief Wi-Fi drop' },
    });
    const reconnected = await (
      await seekerCtx.get(`/api/v2/sessions/${paidVideoId}?connect=true`)
    ).json();
    expect(reconnected.delivery.state).toBe('RECONNECTING');
    expect(reconnected.delivery.reconnectCount).toBe(1);

    await astroCtx.post(`/api/v2/sessions/${paidVideoId}`, {
      data: { targetState: 'ACTIVE' },
    });

    // Kashi Handover Consent: grant -> visible to practitioner; revoke -> immediately hidden
    const grantHandover = await seekerCtx.post(`/api/v2/sessions/${paidVideoId}/handover`, {
      data: {
        action: 'GRANT',
        allowedScopes: ['CONCERN_SUMMARY', 'BIRTH_SNAPSHOT'],
        summaryExcerpt: 'Seeker asked Kashi about career stability in 2027.',
        conversationRef: 'kashi-conv-101',
      },
    });
    expect(grantHandover.status()).toBe(200);
    const astroSeesHandover = await (await astroCtx.get(`/api/v2/sessions/${paidVideoId}`)).json();
    expect(astroSeesHandover.kashiHandover.authorized).toBe(true);
    expect(astroSeesHandover.kashiHandover.summaryExcerpt).toContain('2027');

    await seekerCtx.post(`/api/v2/sessions/${paidVideoId}/handover`, {
      data: { action: 'REVOKE' },
    });
    const astroAfterRevoke = await (await astroCtx.get(`/api/v2/sessions/${paidVideoId}`)).json();
    expect(astroAfterRevoke.kashiHandover.authorized).toBe(false);
    expect(astroAfterRevoke.kashiHandover.summaryExcerpt).toBeNull();

    // Private notes & Draft Deliverable isolation (Requirement 8)
    expect(
      (
        await seekerCtx.put(`/api/v2/sessions/${paidVideoId}/notes`, {
          data: { privateNotes: 'Should be forbidden for seeker' },
        })
      ).status()
    ).toBe(403);

    await astroCtx.put(`/api/v2/sessions/${paidVideoId}/notes`, {
      data: { privateNotes: 'INTERNAL CLINICAL NOTE: Confidential practitioner observation.' },
    });
    await astroCtx.put(`/api/v2/sessions/${paidVideoId}/deliverable`, {
      data: {
        summary: 'Draft summary not yet published',
        recommendations: 'Draft recommendations',
        remedies: ['Vishnu Sahasranama'],
        publish: false,
      },
    });

    const seekerBeforePublish = await (await seekerCtx.get(`/api/v2/sessions/${paidVideoId}`)).json();
    expect(seekerBeforePublish.delivery.privateNotes).toBeUndefined();
    expect(seekerBeforePublish.booking.practitionerNotes).toBeUndefined();
    expect(seekerBeforePublish.deliverable).toBeNull(); // Unpublished draft hidden from Seeker

    // Publish deliverable -> visible to Seeker; complete session (only Astrologer allowed)
    expect(
      (
        await seekerCtx.post(`/api/v2/sessions/${paidVideoId}`, {
          data: { targetState: 'COMPLETED' },
        })
      ).status()
    ).toBe(403);

    await astroCtx.put(`/api/v2/sessions/${paidVideoId}/deliverable`, {
      data: {
        summary: 'Strong 10th house Mercury support through 2027.',
        recommendations: 'Commit to disciplined morning focus before major career switch.',
        remedies: ['Budh Beej Mantra', 'Wednesday green gram donation'],
        publish: true,
      },
    });
    const completed = await astroCtx.post(`/api/v2/sessions/${paidVideoId}`, {
      data: { targetState: 'COMPLETED' },
    });
    expect(completed.status()).toBe(200);
    expect((await completed.json()).bookingStatus).toBe('COMPLETED');

    const seekerAfterPublish = await (await seekerCtx.get(`/api/v2/sessions/${paidVideoId}`)).json();
    expect(seekerAfterPublish.deliverable.isPublished).toBe(true);
    expect(seekerAfterPublish.deliverable.summary).toContain('10th house Mercury');
    expect(seekerAfterPublish.delivery.privateNotes).toBeUndefined();

    // Messaging & signaling closed after completion (409)
    expect(
      (
        await seekerCtx.post(`/api/v2/sessions/${paidVideoId}/messages`, {
          data: { body: 'Late message after end' },
        })
      ).status()
    ).toBe(409);

    // Failure lifecycle journey on CHAT channel booking
    const paidChatId = await createAndPayBooking(seekerCtx, astroId, 'CHAT', 2);
    await seekerCtx.get(`/api/v2/sessions/${paidChatId}?connect=true`);
    await seekerCtx.post(`/api/v2/sessions/${paidChatId}`, {
      data: { targetState: 'CONNECTING' },
    });
    const failedRes = await seekerCtx.post(`/api/v2/sessions/${paidChatId}`, {
      data: { targetState: 'FAILED', reason: 'Seeker lost connectivity permanently' },
    });
    expect(failedRes.status()).toBe(200);
    expect((await failedRes.json()).delivery.state).toBe('FAILED');
    expect((await seekerCtx.get(`/api/v2/sessions/${paidChatId}?connect=true`)).status()).toBe(409);

    await anonCtx.dispose();
    await astroCtx.dispose();
    await seekerCtx.dispose();
    await intruderCtx.dispose();
  });

  test('2. Browser journey: Paid booking -> /sessions/[bookingId] Seeker chat, handover & room UI', async ({
    page,
    playwright,
  }) => {
    const { astroCtx, astroId } = await seedVerifiedAstrologer(
      playwright,
      '9876566400',
      'Acharya Bhaskar'
    );

    await page.goto('/login');
    await page.getByLabel(/Mobile Number/i).fill('9876566500');
    await page.getByRole('button', { name: /Send 6-Digit OTP/i }).click();
    await page.getByLabel(/6-Digit OTP/i).fill('123456');
    await page.getByRole('button', { name: /Verify & Continue/i }).click();
    await expect(page).toHaveURL(/\/profiles/);

    // Obtain browser cookie into request context to reserve & verify payment cleanly
    const cookies = await page.context().cookies();
    const ctCookie = cookies.find((c) => c.name === 'ct_session');
    const seekerCtx = await playwright.request.newContext({
      extraHTTPHeaders: { cookie: `ct_session=${ctCookie!.value}` },
    });
    const bookingId = await createAndPayBooking(seekerCtx, astroId, 'CHAT', 0);

    await page.goto('/bookings');
    await page.getByRole('link', { name: /Enter Consultation Room/i }).first().click();

    await expect(page).toHaveURL(new RegExp(`/sessions/${bookingId}`));
    await expect(
      page.getByRole('heading', { name: /Consultation Session Workspace \(SEEKER\)/i })
    ).toBeVisible();

    // Private notes tab must NOT be exposed to Seeker
    await expect(page.getByRole('tab', { name: /Private Notes/i })).not.toBeVisible();

    // Send message in room
    await page.getByLabel(/Send Message/i).fill('Pranam Pandit Ji, checking in for CHAT session.');
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByText('Pranam Pandit Ji, checking in for CHAT session.')).toBeVisible();
    await expect(page.getByText('State: ACTIVE')).toBeVisible();

    await seekerCtx.dispose();
    await astroCtx.dispose();
  });
});
