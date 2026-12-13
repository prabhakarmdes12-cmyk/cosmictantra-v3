import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';
import type { UserRole } from '@/server/auth/types';
import type { ConsultantRecord } from '@/server/practitioners/types';
import type { ConsultationBookingRecord } from '@/server/bookings/types';
import {
  drainInbox,
  getRoomSnapshot,
  heartbeat,
  joinRoom,
  leaveRoom,
  routeToPeer,
  type SignalMessage,
  type SignalMessageType,
  type SignalRole,
} from '@/lib/sabha/signaling';
import { issueEphemeralIceConfig, type RtcIceConfiguration } from './rtcBridge';
import type { KashiHandoverPacketView } from './kashiHandoverContract';
import {
  ALLOWED_DELIVERY_TRANSITIONS,
  type ConsultationDeliverableRecord,
  type ConsultationDeliveryRecord,
  type ConsultationMessageRecord,
  type KashiHandoverConsentRecord,
  type KashiHandoverScope,
  type SessionDeliveryState,
} from './types';

const EXPIRY_GRACE_MS = 24 * 60 * 60 * 1000;

export type ParticipantActorKind = 'SEEKER' | 'ASTROLOGER';

export interface ResolvedParticipantContext {
  actorKind: ParticipantActorKind;
  signalRole: SignalRole;
  booking: ConsultationBookingRecord;
  consultant: ConsultantRecord | null;
}

async function loadRawBooking(bookingId: string): Promise<ConsultationBookingRecord | null> {
  if (assertDbOrMemoryAllowed()) {
    const row = await db.astrologyConsultation.findUnique({
      where: { id: bookingId },
      include: { practitioner: true },
    });
    if (!row) return null;
    return {
      ...row,
      practitionerDisplayName:
        row.practitioner?.displayName || row.practitioner?.fullName || 'Astrologer',
    } as ConsultationBookingRecord;
  }
  return getV2MemoryState().bookings.get(bookingId) ?? null;
}

async function loadConsultant(practitionerId: string): Promise<ConsultantRecord | null> {
  if (assertDbOrMemoryAllowed()) {
    return (await db.astrologyConsultant.findUnique({
      where: { id: practitionerId },
    })) as ConsultantRecord | null;
  }
  return getV2MemoryState().consultants.get(practitionerId) ?? null;
}

async function getRawDelivery(consultationId: string): Promise<ConsultationDeliveryRecord | null> {
  if (assertDbOrMemoryAllowed()) {
    return (await db.consultationDeliverySession.findUnique({
      where: { consultationId },
    })) as ConsultationDeliveryRecord | null;
  }
  return getV2MemoryState().deliverySessions.get(consultationId) ?? null;
}

export async function resolveBookingParticipant(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
  allowPostSessionRead?: boolean;
}): Promise<
  | { ok: true; ctx: ResolvedParticipantContext }
  | { ok: false; status: number; code: string; error: string }
> {
  const booking = await loadRawBooking(input.bookingId);
  if (!booking) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_OWNERSHIP',
      error: 'Not authorized to access this consultation session.',
    };
  }

  const consultant = booking.practitionerId ? await loadConsultant(booking.practitionerId) : null;

  let actorKind: ParticipantActorKind | null = null;
  if (booking.seekerAccountId === input.actorAccountId) {
    actorKind = 'SEEKER';
  } else if (
    consultant &&
    consultant.accountId === input.actorAccountId &&
    input.actorRoles.includes('ASTROLOGER')
  ) {
    actorKind = 'ASTROLOGER';
  }

  if (!actorKind) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_OWNERSHIP',
      error: 'Not authorized to access this consultation session.',
    };
  }

  if (booking.status === 'CANCELLED') {
    return {
      ok: false,
      status: 409,
      code: 'SESSION_CANCELLED',
      error: 'This consultation booking was cancelled.',
    };
  }

  if (booking.paymentStatus !== 'PAID') {
    return {
      ok: false,
      status: 402,
      code: 'PAYMENT_REQUIRED',
      error: 'Payment must be verified before entering a consultation session.',
    };
  }

  // Expiry guard: block joining an inactive unpaid/stale slot > 24h after scheduledEndAt
  if (!input.allowPostSessionRead && booking.status === 'PAYMENT_VERIFIED' && booking.scheduledEndAt) {
    const endMs = new Date(booking.scheduledEndAt).getTime();
    if (Date.now() > endMs + EXPIRY_GRACE_MS) {
      return {
        ok: false,
        status: 410,
        code: 'SESSION_EXPIRED',
        error: 'The consultation booking window has expired.',
      };
    }
  }

  return {
    ok: true,
    ctx: {
      actorKind,
      signalRole: actorKind === 'SEEKER' ? 'CUSTOMER' : 'CONSULTANT',
      booking,
      consultant,
    },
  };
}

async function ensureDeliveryRecord(booking: ConsultationBookingRecord): Promise<ConsultationDeliveryRecord> {
  const existing = await getRawDelivery(booking.id);
  if (existing) return existing;

  const now = new Date();
  const roomId = `room_${crypto.randomUUID().replace(/-/g, '')}`;

  if (assertDbOrMemoryAllowed()) {
    return (await db.consultationDeliverySession.create({
      data: {
        consultationId: booking.id,
        roomId,
        state: 'WAITING',
        reconnectCount: 0,
      },
    })) as ConsultationDeliveryRecord;
  }

  const record: ConsultationDeliveryRecord = {
    id: crypto.randomUUID(),
    consultationId: booking.id,
    roomId,
    state: 'WAITING',
    seekerJoinedAt: null,
    practitionerJoinedAt: null,
    interruptedAt: null,
    reconnectCount: 0,
    failureReason: null,
    privateNotes: null,
    endedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  getV2MemoryState().deliverySessions.set(booking.id, record);
  return record;
}

function sanitizeDeliveryView(
  delivery: ConsultationDeliveryRecord,
  actorKind: ParticipantActorKind
) {
  return {
    id: delivery.id,
    consultationId: delivery.consultationId,
    roomId: delivery.roomId,
    state: delivery.state,
    seekerJoinedAt: delivery.seekerJoinedAt,
    practitionerJoinedAt: delivery.practitionerJoinedAt,
    interruptedAt: delivery.interruptedAt,
    reconnectCount: delivery.reconnectCount,
    failureReason: delivery.failureReason,
    endedAt: delivery.endedAt,
    // Private practitioner notes MUST NEVER be serialized to the Seeker
    ...(actorKind === 'ASTROLOGER' ? { privateNotes: delivery.privateNotes } : {}),
  };
}

function sanitizeBookingView(
  booking: ConsultationBookingRecord,
  actorKind: ParticipantActorKind
) {
  const { practitionerNotes: _omitPrivate, ...rest } = booking;
  return actorKind === 'ASTROLOGER' ? booking : rest;
}

async function listRawMessages(consultationId: string): Promise<ConsultationMessageRecord[]> {
  if (assertDbOrMemoryAllowed()) {
    return (await db.consultationMessage.findMany({
      where: { consultationId },
      orderBy: { createdAt: 'asc' },
    })) as ConsultationMessageRecord[];
  }
  return getV2MemoryState().sessionMessages.get(consultationId) ?? [];
}

async function getRawDeliverable(consultationId: string): Promise<ConsultationDeliverableRecord | null> {
  if (assertDbOrMemoryAllowed()) {
    return (await db.consultationDeliverable.findUnique({
      where: { consultationId },
    })) as ConsultationDeliverableRecord | null;
  }
  return getV2MemoryState().deliverables.get(consultationId) ?? null;
}

async function getRawHandover(consultationId: string): Promise<KashiHandoverConsentRecord | null> {
  if (assertDbOrMemoryAllowed()) {
    return (await db.kashiHandoverConsent.findUnique({
      where: { consultationId },
    })) as KashiHandoverConsentRecord | null;
  }
  return getV2MemoryState().kashiHandovers.get(consultationId) ?? null;
}

function formatHandoverView(row: KashiHandoverConsentRecord | null): KashiHandoverPacketView {
  if (!row || row.revokedAt) {
    return {
      authorized: false,
      revoked: Boolean(row?.revokedAt),
      conversationRef: null,
      allowedScopes: [],
      summaryExcerpt: null,
      grantedAt: null,
    };
  }
  return {
    authorized: true,
    revoked: false,
    conversationRef: row.conversationRef,
    allowedScopes: row.allowedScopes,
    summaryExcerpt: row.allowedScopes.includes('CONCERN_SUMMARY') ? row.summaryExcerpt : null,
    grantedAt: row.grantedAt instanceof Date ? row.grantedAt.toISOString() : String(row.grantedAt),
  };
}

export interface JoinedSessionWorkspace {
  actorKind: ParticipantActorKind;
  booking: ReturnType<typeof sanitizeBookingView>;
  delivery: ReturnType<typeof sanitizeDeliveryView>;
  messages: ConsultationMessageRecord[];
  deliverable: ConsultationDeliverableRecord | null;
  kashiHandover: KashiHandoverPacketView;
  iceConfig: RtcIceConfiguration | null;
  roomSnapshot: ReturnType<typeof getRoomSnapshot>;
}

export async function joinOrLoadSessionWorkspace(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
  connectMedia?: boolean;
}): Promise<
  | { ok: true; workspace: JoinedSessionWorkspace }
  | { ok: false; status: number; code: string; error: string }
> {
  const auth = await resolveBookingParticipant({
    bookingId: input.bookingId,
    actorAccountId: input.actorAccountId,
    actorRoles: input.actorRoles,
    allowPostSessionRead: !input.connectMedia,
  });
  if (!auth.ok) return auth;

  const { ctx } = auth;
  let delivery = await ensureDeliveryRecord(ctx.booking);
  const now = new Date();

  const shouldEnterReconnecting =
    Boolean(input.connectMedia) && delivery.state === 'INTERRUPTED';

  if (input.connectMedia && (delivery.state === 'COMPLETED' || delivery.state === 'FAILED')) {
    return {
      ok: false,
      status: 409,
      code: 'SESSION_ENDED',
      error: `Consultation has already ended (${delivery.state}).`,
    };
  }

  // Record participant join timestamp & handle reconnection cleanly
  if (assertDbOrMemoryAllowed()) {
    delivery = (await db.consultationDeliverySession.update({
      where: { consultationId: ctx.booking.id },
      data: {
        ...(ctx.actorKind === 'SEEKER' && !delivery.seekerJoinedAt ? { seekerJoinedAt: now } : {}),
        ...(ctx.actorKind === 'ASTROLOGER' && !delivery.practitionerJoinedAt
          ? { practitionerJoinedAt: now }
          : {}),
        ...(shouldEnterReconnecting
          ? { state: 'RECONNECTING', reconnectCount: { increment: 1 } }
          : {}),
      },
    })) as ConsultationDeliveryRecord;
  } else {
    if (ctx.actorKind === 'SEEKER' && !delivery.seekerJoinedAt) {
      delivery.seekerJoinedAt = now;
    }
    if (ctx.actorKind === 'ASTROLOGER' && !delivery.practitionerJoinedAt) {
      delivery.practitionerJoinedAt = now;
    }
    if (shouldEnterReconnecting) {
      delivery.state = 'RECONNECTING';
      delivery.reconnectCount += 1;
    }
    delivery.updatedAt = now;
  }

  // Reuse Sabha signaling room when session is open
  let iceConfig: RtcIceConfiguration | null = null;
  if (delivery.state !== 'COMPLETED' && delivery.state !== 'FAILED') {
    joinRoom({
      roomId: delivery.roomId,
      sessionId: ctx.booking.id,
      userId: input.actorAccountId,
      role: ctx.signalRole,
    });
    if (ctx.booking.channel === 'VIDEO' || ctx.booking.channel === 'AUDIO') {
      iceConfig = issueEphemeralIceConfig(input.actorAccountId);
    }
  }

  const messages = await listRawMessages(ctx.booking.id);
  const rawDeliverable = await getRawDeliverable(ctx.booking.id);
  const visibleDeliverable =
    rawDeliverable && (ctx.actorKind === 'ASTROLOGER' || rawDeliverable.isPublished)
      ? rawDeliverable
      : null;

  const rawHandover = await getRawHandover(ctx.booking.id);
  const kashiHandover = formatHandoverView(rawHandover);

  return {
    ok: true,
    workspace: {
      actorKind: ctx.actorKind,
      booking: sanitizeBookingView(ctx.booking, ctx.actorKind),
      delivery: sanitizeDeliveryView(delivery, ctx.actorKind),
      messages,
      deliverable: visibleDeliverable,
      kashiHandover,
      iceConfig,
      roomSnapshot: getRoomSnapshot(delivery.roomId),
    },
  };
}

export async function transitionDeliveryState(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
  targetState: SessionDeliveryState;
  reason?: string;
}): Promise<
  | {
      ok: true;
      delivery: ReturnType<typeof sanitizeDeliveryView>;
      bookingStatus: string;
    }
  | { ok: false; status: number; code: string; error: string }
> {
  const auth = await resolveBookingParticipant({
    bookingId: input.bookingId,
    actorAccountId: input.actorAccountId,
    actorRoles: input.actorRoles,
  });
  if (!auth.ok) return auth;

  const { ctx } = auth;
  const delivery = await ensureDeliveryRecord(ctx.booking);

  if (input.targetState === 'COMPLETED' && ctx.actorKind !== 'ASTROLOGER') {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_ROLE',
      error: 'Only the assigned verified astrologer can complete and close a consultation.',
    };
  }

  const allowedNext = ALLOWED_DELIVERY_TRANSITIONS[delivery.state] ?? [];
  if (!allowedNext.includes(input.targetState)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_SESSION_TRANSITION',
      error: `Cannot transition delivery state from ${delivery.state} to ${input.targetState}.`,
    };
  }

  const now = new Date();
  let nextBookingStatus = ctx.booking.status;
  if (
    input.targetState === 'CONNECTING' ||
    input.targetState === 'ACTIVE' ||
    input.targetState === 'INTERRUPTED' ||
    input.targetState === 'RECONNECTING'
  ) {
    nextBookingStatus = 'IN_CONSULTATION';
  } else if (input.targetState === 'COMPLETED') {
    nextBookingStatus = 'COMPLETED';
  }

  const isTerminal = input.targetState === 'COMPLETED' || input.targetState === 'FAILED';
  const nextReconnect =
    input.targetState === 'RECONNECTING' ? delivery.reconnectCount + 1 : delivery.reconnectCount;

  if (assertDbOrMemoryAllowed()) {
    const updatedDelivery = (await db.consultationDeliverySession.update({
      where: { consultationId: ctx.booking.id },
      data: {
        state: input.targetState,
        reconnectCount: nextReconnect,
        ...(input.targetState === 'INTERRUPTED' ? { interruptedAt: now } : {}),
        ...(input.targetState === 'FAILED' ? { failureReason: input.reason || 'Connection failed' } : {}),
        ...(isTerminal ? { endedAt: now } : {}),
      },
    })) as ConsultationDeliveryRecord;

    await db.astrologyConsultation.update({
      where: { id: ctx.booking.id },
      data: {
        status: nextBookingStatus,
        ...(input.targetState === 'ACTIVE' && !ctx.booking.connectedAt ? { connectedAt: now } : {}),
        ...(input.targetState === 'COMPLETED' ? { completedAt: now } : {}),
      },
    });

    if (isTerminal) {
      leaveRoom({ roomId: delivery.roomId, userId: input.actorAccountId, reason: input.targetState });
    }

    return {
      ok: true,
      delivery: sanitizeDeliveryView(updatedDelivery, ctx.actorKind),
      bookingStatus: nextBookingStatus,
    };
  }

  delivery.state = input.targetState;
  delivery.reconnectCount = nextReconnect;
  if (input.targetState === 'INTERRUPTED') delivery.interruptedAt = now;
  if (input.targetState === 'FAILED') delivery.failureReason = input.reason || 'Connection failed';
  if (isTerminal) delivery.endedAt = now;
  delivery.updatedAt = now;

  ctx.booking.status = nextBookingStatus as ConsultationBookingRecord['status'];
  if (input.targetState === 'ACTIVE' && !ctx.booking.connectedAt) ctx.booking.connectedAt = now;
  if (input.targetState === 'COMPLETED') ctx.booking.completedAt = now;
  ctx.booking.updatedAt = now;

  if (isTerminal) {
    leaveRoom({ roomId: delivery.roomId, userId: input.actorAccountId, reason: input.targetState });
  }

  return {
    ok: true,
    delivery: sanitizeDeliveryView(delivery, ctx.actorKind),
    bookingStatus: nextBookingStatus,
  };
}

export async function relaySessionRtcSignal(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
  type: SignalMessageType;
  payload?: Record<string, unknown>;
}): Promise<
  | { ok: true; inbox: SignalMessage[]; roomSnapshot: ReturnType<typeof getRoomSnapshot> }
  | { ok: false; status: number; code: string; error: string }
> {
  const auth = await resolveBookingParticipant({
    bookingId: input.bookingId,
    actorAccountId: input.actorAccountId,
    actorRoles: input.actorRoles,
  });
  if (!auth.ok) return auth;

  const { ctx } = auth;
  const delivery = await ensureDeliveryRecord(ctx.booking);
  if (delivery.state === 'COMPLETED' || delivery.state === 'FAILED') {
    return {
      ok: false,
      status: 409,
      code: 'SESSION_ENDED',
      error: 'Cannot exchange signaling on a closed session.',
    };
  }

  if (input.type === 'JOIN_ROOM') {
    joinRoom({
      roomId: delivery.roomId,
      sessionId: ctx.booking.id,
      userId: input.actorAccountId,
      role: ctx.signalRole,
    });
  } else if (input.type === 'LEAVE_ROOM') {
    leaveRoom({
      roomId: delivery.roomId,
      userId: input.actorAccountId,
      reason: 'PARTICIPANT_LEFT',
    });
  } else if (input.type === 'HEARTBEAT') {
    heartbeat(delivery.roomId, input.actorAccountId);
  } else {
    joinRoom({
      roomId: delivery.roomId,
      sessionId: ctx.booking.id,
      userId: input.actorAccountId,
      role: ctx.signalRole,
    });
    routeToPeer({
      type: input.type,
      roomId: delivery.roomId,
      sessionId: ctx.booking.id,
      fromUserId: input.actorAccountId,
      fromRole: ctx.signalRole,
      payload: input.payload,
    });
  }

  const inbox = drainInbox(delivery.roomId, input.actorAccountId);
  return {
    ok: true,
    inbox,
    roomSnapshot: getRoomSnapshot(delivery.roomId),
  };
}

export async function postDurableSessionMessage(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
  body: string;
}): Promise<
  | { ok: true; message: ConsultationMessageRecord }
  | { ok: false; status: number; code: string; error: string }
> {
  const trimmed = input.body.trim();
  if (!trimmed || trimmed.length > 2000) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_INPUT',
      error: 'Message must be between 1 and 2000 characters.',
    };
  }

  const auth = await resolveBookingParticipant({
    bookingId: input.bookingId,
    actorAccountId: input.actorAccountId,
    actorRoles: input.actorRoles,
  });
  if (!auth.ok) return auth;

  const { ctx } = auth;
  const delivery = await ensureDeliveryRecord(ctx.booking);
  if (delivery.state === 'COMPLETED' || delivery.state === 'FAILED') {
    return {
      ok: false,
      status: 409,
      code: 'SESSION_ENDED',
      error: 'Cannot post messages after consultation ended.',
    };
  }

  const now = new Date();
  let message: ConsultationMessageRecord;

  if (assertDbOrMemoryAllowed()) {
    message = (await db.consultationMessage.create({
      data: {
        consultationId: ctx.booking.id,
        senderAccountId: input.actorAccountId,
        senderRole: ctx.actorKind,
        body: trimmed,
      },
    })) as ConsultationMessageRecord;
  } else {
    message = {
      id: crypto.randomUUID(),
      consultationId: ctx.booking.id,
      senderAccountId: input.actorAccountId,
      senderRole: ctx.actorKind,
      body: trimmed,
      createdAt: now,
    };
    const existing = getV2MemoryState().sessionMessages.get(ctx.booking.id) ?? [];
    existing.push(message);
    getV2MemoryState().sessionMessages.set(ctx.booking.id, existing);
  }

  // Auto-activate WAITING -> ACTIVE when first chat message arrives inside session
  if (delivery.state === 'WAITING' || delivery.state === 'CONNECTING') {
    await transitionDeliveryState({
      bookingId: ctx.booking.id,
      actorAccountId: input.actorAccountId,
      actorRoles: input.actorRoles,
      targetState: 'ACTIVE',
    });
  }

  routeToPeer({
    type: 'CHAT_MESSAGE',
    roomId: delivery.roomId,
    sessionId: ctx.booking.id,
    fromUserId: input.actorAccountId,
    fromRole: ctx.signalRole,
    payload: { id: message.id, body: message.body, senderRole: message.senderRole },
  });

  return { ok: true, message };
}

export async function updatePractitionerPrivateNotes(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
  privateNotes: string;
}): Promise<{ ok: true } | { ok: false; status: number; code: string; error: string }> {
  const auth = await resolveBookingParticipant({
    bookingId: input.bookingId,
    actorAccountId: input.actorAccountId,
    actorRoles: input.actorRoles,
    allowPostSessionRead: true,
  });
  if (!auth.ok) return auth;

  if (auth.ctx.actorKind !== 'ASTROLOGER') {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_ROLE',
      error: 'Only the assigned practitioner can manage private clinical notes.',
    };
  }

  const delivery = await ensureDeliveryRecord(auth.ctx.booking);
  if (assertDbOrMemoryAllowed()) {
    await db.consultationDeliverySession.update({
      where: { consultationId: auth.ctx.booking.id },
      data: { privateNotes: input.privateNotes },
    });
    await db.astrologyConsultation.update({
      where: { id: auth.ctx.booking.id },
      data: { practitionerNotes: input.privateNotes },
    });
  } else {
    delivery.privateNotes = input.privateNotes;
    delivery.updatedAt = new Date();
    auth.ctx.booking.practitionerNotes = input.privateNotes;
  }

  return { ok: true };
}

export async function upsertConsultationDeliverable(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
  summary: string;
  recommendations: string;
  remedies?: string[];
  publish?: boolean;
}): Promise<
  | { ok: true; deliverable: ConsultationDeliverableRecord }
  | { ok: false; status: number; code: string; error: string }
> {
  const auth = await resolveBookingParticipant({
    bookingId: input.bookingId,
    actorAccountId: input.actorAccountId,
    actorRoles: input.actorRoles,
    allowPostSessionRead: true,
  });
  if (!auth.ok) return auth;

  if (auth.ctx.actorKind !== 'ASTROLOGER' || !auth.ctx.consultant) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_ROLE',
      error: 'Only the assigned verified astrologer can create or publish deliverables.',
    };
  }

  const summary = input.summary.trim();
  const recommendations = input.recommendations.trim();
  if (summary.length < 5 || recommendations.length < 5) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_INPUT',
      error: 'Summary and recommendations (minimum 5 characters each) are required.',
    };
  }

  const remedies = (input.remedies ?? []).map((r) => r.trim()).filter(Boolean);
  const now = new Date();
  const existing = await getRawDeliverable(auth.ctx.booking.id);
  const nextPublished = input.publish ?? existing?.isPublished ?? false;
  const nextPublishedAt = nextPublished ? existing?.publishedAt ?? now : null;

  if (assertDbOrMemoryAllowed()) {
    const row = (await db.consultationDeliverable.upsert({
      where: { consultationId: auth.ctx.booking.id },
      create: {
        consultationId: auth.ctx.booking.id,
        authorPractitionerId: auth.ctx.consultant.id,
        summary,
        recommendations,
        remedies,
        isPublished: nextPublished,
        publishedAt: nextPublishedAt,
      },
      update: {
        summary,
        recommendations,
        remedies,
        isPublished: nextPublished,
        publishedAt: nextPublishedAt,
      },
    })) as ConsultationDeliverableRecord;
    return { ok: true, deliverable: row };
  }

  const record: ConsultationDeliverableRecord = {
    id: existing?.id ?? crypto.randomUUID(),
    consultationId: auth.ctx.booking.id,
    authorPractitionerId: auth.ctx.consultant.id,
    summary,
    recommendations,
    remedies,
    isPublished: nextPublished,
    publishedAt: nextPublishedAt,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  getV2MemoryState().deliverables.set(auth.ctx.booking.id, record);
  return { ok: true, deliverable: record };
}

export async function updateKashiHandoverConsent(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
  action: 'GRANT' | 'REVOKE';
  allowedScopes?: KashiHandoverScope[];
  summaryExcerpt?: string | null;
  conversationRef?: string | null;
}): Promise<
  | { ok: true; kashiHandover: KashiHandoverPacketView }
  | { ok: false; status: number; code: string; error: string }
> {
  const auth = await resolveBookingParticipant({
    bookingId: input.bookingId,
    actorAccountId: input.actorAccountId,
    actorRoles: input.actorRoles,
    allowPostSessionRead: true,
  });
  if (!auth.ok) return auth;

  if (auth.ctx.actorKind !== 'SEEKER') {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_ROLE',
      error: 'Only the consultation Seeker can authorize or revoke Kashi handover consent.',
    };
  }

  const now = new Date();
  const existing = await getRawHandover(auth.ctx.booking.id);

  if (input.action === 'REVOKE') {
    if (assertDbOrMemoryAllowed()) {
      if (existing) {
        const updated = (await db.kashiHandoverConsent.update({
          where: { consultationId: auth.ctx.booking.id },
          data: { revokedAt: now },
        })) as KashiHandoverConsentRecord;
        return { ok: true, kashiHandover: formatHandoverView(updated) };
      }
      return { ok: true, kashiHandover: formatHandoverView(null) };
    }
    if (existing) existing.revokedAt = now;
    return { ok: true, kashiHandover: formatHandoverView(existing) };
  }

  const scopes: KashiHandoverScope[] =
    input.allowedScopes && input.allowedScopes.length > 0
      ? input.allowedScopes
      : ['CONCERN_SUMMARY'];
  const excerpt = input.summaryExcerpt ? input.summaryExcerpt.trim().slice(0, 800) : null;

  if (assertDbOrMemoryAllowed()) {
    const saved = (await db.kashiHandoverConsent.upsert({
      where: { consultationId: auth.ctx.booking.id },
      create: {
        consultationId: auth.ctx.booking.id,
        seekerAccountId: input.actorAccountId,
        conversationRef: input.conversationRef ?? null,
        allowedScopes: scopes,
        summaryExcerpt: excerpt,
        grantedAt: now,
        revokedAt: null,
      },
      update: {
        conversationRef: input.conversationRef ?? null,
        allowedScopes: scopes,
        summaryExcerpt: excerpt,
        grantedAt: now,
        revokedAt: null,
      },
    })) as KashiHandoverConsentRecord;
    return { ok: true, kashiHandover: formatHandoverView(saved) };
  }

  const record: KashiHandoverConsentRecord = {
    id: existing?.id ?? crypto.randomUUID(),
    consultationId: auth.ctx.booking.id,
    seekerAccountId: input.actorAccountId,
    conversationRef: input.conversationRef ?? null,
    allowedScopes: scopes,
    summaryExcerpt: excerpt,
    grantedAt: now,
    revokedAt: null,
  };
  getV2MemoryState().kashiHandovers.set(auth.ctx.booking.id, record);
  return { ok: true, kashiHandover: formatHandoverView(record) };
}

/**
 * Read-only WF12 summary for a verified participant (used by WF19 Kashi Sahayak
 * continuity view). Never mutates join timestamps and strictly enforces Seeker
 * redaction rules: privateNotes are omitted and unpublished deliverables stay hidden.
 */
export async function getSeekerDeliverySummary(input: {
  bookingId: string;
  actorAccountId: string;
  actorRoles: readonly UserRole[];
}): Promise<{
  deliveryState: string;
  deliverable: ConsultationDeliverableRecord | null;
  kashiHandover: KashiHandoverPacketView;
} | null> {
  const auth = await resolveBookingParticipant({
    bookingId: input.bookingId,
    actorAccountId: input.actorAccountId,
    actorRoles: input.actorRoles,
    allowPostSessionRead: true,
  });
  if (!auth.ok) return null;

  const [rawDelivery, rawDeliverable, rawHandover] = await Promise.all([
    getRawDelivery(auth.ctx.booking.id),
    getRawDeliverable(auth.ctx.booking.id),
    getRawHandover(auth.ctx.booking.id),
  ]);

  const visibleDeliverable =
    rawDeliverable && (auth.ctx.actorKind === 'ASTROLOGER' || rawDeliverable.isPublished)
      ? rawDeliverable
      : null;

  return {
    deliveryState: rawDelivery?.state ?? 'WAITING',
    deliverable: visibleDeliverable,
    kashiHandover: formatHandoverView(rawHandover),
  };
}
