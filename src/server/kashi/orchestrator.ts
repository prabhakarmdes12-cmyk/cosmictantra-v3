import { processKashiSahayakQuery, type KashiSahayakResponse } from '@/lib/ai/gateway';
import { getChatSafetyReply } from '@/lib/ai/chatSafety';
import { getCanonicalJyotishSnapshot } from '@/lib/jyotish/canonicalSnapshot';
import { searchCities } from '@/lib/cities';
import { resolveLocation } from '@/lib/panchangFactBundle';
import type { ConversationPanchangContext } from '@/lib/ai/dateIntelligence';
import { detectCrisis, SAFETY_GUIDANCE } from '@/lib/kashi/emotionalSupport';
import { decideOffer } from '@/lib/kashi/offerPolicy';
import {
  buildScholarHandoverPacket,
  type ScholarHandoverPacket,
} from '@/lib/kashi/scholarHandover';
import { recordIntakeLead } from '@/lib/chitiCrmBridge';
import { getAccountProfileById, listAccountProfiles, type ProfileRecord } from '@/server/auth/pjosRepo';
import type { SessionPrincipal, UserRole } from '@/server/auth/types';
import {
  listApprovedAstrologersFiltered,
  listBookingsForSeeker,
  type PublicAstrologerCard,
} from '@/server/bookings/repo';
import {
  getSeekerDeliverySummary,
  updateKashiHandoverConsent,
} from '@/server/delivery/repo';
import {
  ALL_KASHI_HANDOVER_SCOPES,
  type KashiHandoverPacketView,
} from '@/server/delivery/kashiHandoverContract';
import type { ConsultationDeliverableRecord, KashiHandoverScope } from '@/server/delivery/types';

export interface KashiTurnInput {
  message: string;
  history?: Array<{ role: string; content: string }>;
  city?: string;
  panchangContext?: Partial<ConversationPanchangContext>;
  lang?: 'hi' | 'en';
  conversationMode?: 'conversation-only' | 'verse-with-meaning' | 'silent';
  offerShownInSession?: boolean;
  personId?: string | null;
  profileConsentGranted?: boolean;
  readingSession?: unknown;
  session?: SessionPrincipal | null;
}

export interface KashiTurnAction {
  type:
    | 'OPEN_DISCOVERY'
    | 'OPEN_CONTINUITY'
    | 'OPEN_CONCIERGE'
    | 'NONE';
  reason: string;
}

export interface KashiProfilePulse {
  personId: string;
  displayName: string;
  birthDate: string | null;
  birthTime: string | null;
  birthPlace: string | null;
  missingFields: string[];
  lagna: string | null;
  nakshatra: string | null;
  dasha: string | null;
}

export interface KashiTurnResult {
  ok: true;
  response: KashiSahayakResponse;
  safetyTriggered: boolean;
  suppressCommercial: boolean;
  recommendedAstrologers: PublicAstrologerCard[];
  recommendedAction: KashiTurnAction;
  profilePulse: KashiProfilePulse | null;
  conciergePacketPreview: ScholarHandoverPacket | null;
  offerDecision: { shouldOffer: boolean; reason: string };
}

export interface KashiContinuityBookingItem {
  bookingId: string;
  publicId: string;
  practitionerId: string;
  practitionerDisplayName: string;
  channel: string;
  status: string;
  paymentStatus: string;
  amount: number;
  scheduledStartAt: string;
  scheduledEndAt: string;
  canJoinSession: boolean;
  sessionHref: string | null;
  deliveryState: string | null;
  kashiHandover: KashiHandoverPacketView | null;
  publishedDeliverable: {
    id: string;
    summary: string;
    recommendations: string;
    remedies: string[];
    publishedAt: string | null;
  } | null;
}

export interface KashiContinuitySnapshot {
  profiles: ProfileRecord[];
  bookings: KashiContinuityBookingItem[];
}

const COMMERCIAL_HANDOFF_RE =
  /(astrologer|jyotish|pandit|consult|consultation|book|booking|appointment|human|talk to|parama?rsh|ज्योतिषी|पंडित|परामर्श|बुक|बात करनी)/i;

const LIFE_CONCERN_DISCOVERY_RE =
  /(career|job|marriage|vivah|shadi|relationship|health|business|finance|paisa|naukri|karobar|नौकरी|विवाह|शादी|व्यापार|स्वास्थ्य|करियर)/i;

function computeProfilePulse(profile: ProfileRecord): KashiProfilePulse {
  const missingFields: string[] = [];
  if (!profile.birthDate) missingFields.push('birthDate');
  if (!profile.birthTime) missingFields.push('birthTime');
  if (!profile.birthPlace) missingFields.push('birthPlace');

  if (missingFields.length > 0) {
    return {
      personId: profile.id,
      displayName: profile.displayName,
      birthDate: profile.birthDate,
      birthTime: profile.birthTime,
      birthPlace: profile.birthPlace,
      missingFields,
      lagna: null,
      nakshatra: null,
      dasha: null,
    };
  }

  let lat = profile.birthLat;
  let lon = profile.birthLon;
  let tz = 5.5;
  let timezoneId: string | undefined;
  const cityHits = searchCities(profile.birthPlace || '');
  if (cityHits.length > 0) {
    timezoneId = cityHits[0].timezoneId;
    tz = cityHits[0].tz ?? tz;
    if (lat == null || lon == null) {
      lat = cityHits[0].lat;
      lon = cityHits[0].lng;
    }
  }
  if (lat == null || lon == null) {
    lat = 25.3176;
    lon = 82.9739;
  }

  const snap = getCanonicalJyotishSnapshot({
    birthDate: profile.birthDate!,
    birthTime: profile.birthTime!,
    latitude: lat,
    longitude: lon,
    timezone: tz,
    timezoneId,
    locationName: profile.birthPlace!,
  });

  const nakshatraName =
    typeof snap.birthPanchang?.nakshatra === 'string'
      ? snap.birthPanchang.nakshatra
      : snap.birthPanchang?.nakshatra?.name ?? snap.lagna.nakshatra?.name ?? null;
  const dashaText = snap.dasha.currentPeriodString ||
    (snap.dasha.currentMahadasha
      ? `${snap.dasha.currentMahadasha}${snap.dasha.currentAntardasha ? ` / ${snap.dasha.currentAntardasha}` : ''}`
      : null);

  return {
    personId: profile.id,
    displayName: profile.displayName,
    birthDate: profile.birthDate,
    birthTime: profile.birthTime,
    birthPlace: profile.birthPlace,
    missingFields: [],
    lagna: snap.lagna.rashiName || snap.lagna.rashiEn || null,
    nakshatra: nakshatraName,
    dasha: dashaText,
  };
}

/**
 * WF19 Server Turn Orchestrator.
 * Preserves Kashi V3 intelligence (`processKashiSahayakQuery` + `emotionalSupport` +
 * `chatSafety`) while cleanly attaching PJOS birth pulse and WF10 verified astrologers
 * ONLY when safety & conversation-mode rules permit.
 */
export async function runKashiTurn(
  input: KashiTurnInput
): Promise<KashiTurnResult | { ok: false; status: number; code: string; error: string }> {
  const message = input.message.trim();
  const lang = input.lang === 'en' ? 'en' : 'hi';
  const city = (input.city || 'Varanasi').trim();

  // 1. Strict PJOS authorization if Seeker asks to attach a birth profile
  let profilePulse: KashiProfilePulse | null = null;
  if (input.personId && input.personId.trim()) {
    if (!input.session) {
      return {
        ok: false,
        status: 401,
        code: 'UNAUTHENTICATED',
        error: 'Sign in required before attaching a saved family birth profile.',
      };
    }
    if (!input.profileConsentGranted) {
      return {
        ok: false,
        status: 403,
        code: 'CONSENT_REQUIRED',
        error: 'Explicit Seeker consent is required before reading your birth profile into Kashi Sahayak.',
      };
    }
    const access = await getAccountProfileById(input.session.accountId, input.personId.trim());
    if (!access.decision.allowed || !access.profile) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_OWNERSHIP',
        error: 'Not authorized to access the requested PJOS birth profile.',
      };
    }
    profilePulse = computeProfilePulse(access.profile);
  }

  // 2. Crisis Safety Bypass FIRST (K03 & K24 invariant)
  const safetyReply = getChatSafetyReply(message, lang);
  if (detectCrisis(message) || safetyReply) {
    return {
      ok: true,
      response: {
        text: SAFETY_GUIDANCE,
        speakText: SAFETY_GUIDANCE,
        intent: 'SAFETY_CRISIS',
        confidence: 1,
        provenance: {
          type: 'AI_EXPLANATION',
          sourceEngineOrGrantha: 'Kashi Crisis Safeguard',
          label: 'Immediate Support & Safety',
          timestamp: Date.now(),
        },
        toolCallsExecuted: ['crisis_safety_bypass'],
        quickChips: [],
        isSafetyCritical: true,
      },
      safetyTriggered: true,
      suppressCommercial: true,
      recommendedAstrologers: [],
      recommendedAction: { type: 'NONE', reason: 'Crisis safeguard active — commercial flows suppressed.' },
      profilePulse: null,
      conciergePacketPreview: null,
      offerDecision: { shouldOffer: false, reason: 'safety-crisis' },
    };
  }

  // 3. Call untouched V3 Kashi intelligence gateway. The explicit conversational
  // location is more specific than the legacy city label; use it consistently
  // for both the calculation and any scholar-handoff fallback.
  const cityCoords = resolveLocation(input.panchangContext?.location ?? city);

  const gatewayResponse = await processKashiSahayakQuery(message, input.history ?? [], {
    city: cityCoords.name,
    lang,
    profileName: profilePulse?.displayName,
    readingSession: input.readingSession,
    panchangContext: {
      ...(input.panchangContext ?? {}),
      location: cityCoords,
    },
  });

  if (gatewayResponse.isSafetyCritical) {
    return {
      ok: true,
      response: { ...gatewayResponse, quickChips: [] },
      safetyTriggered: true,
      suppressCommercial: true,
      recommendedAstrologers: [],
      recommendedAction: { type: 'NONE', reason: 'Safety guard triggered by Kashi core.' },
      profilePulse: null,
      conciergePacketPreview: null,
      offerDecision: { shouldOffer: false, reason: 'safety-gate' },
    };
  }

  const conversationOnly =
    input.conversationMode === 'conversation-only' || input.conversationMode === 'silent';

  const asksForHumanConsultation =
    gatewayResponse.intent === 'HUMAN_HANDOFF' || COMMERCIAL_HANDOFF_RE.test(message);

  const hasLifeConcern =
    gatewayResponse.intent === 'LIFE_QUESTION' || LIFE_CONCERN_DISCOVERY_RE.test(message);

  const offer = decideOffer(
    {
      trigger: hasLifeConcern ? 'after-emotional-response' : 'first-interaction',
      mode: input.conversationMode === 'conversation-only' ? 'conversation-only' : 'verse-with-meaning',
      offeredThisSession: Boolean(input.offerShownInSession),
      hasVerseAvailable: false,
    },
    lang
  );

  // Never attach unsolicited commercial upsell during conversation-only mode
  const shouldDiscover = asksForHumanConsultation || (!conversationOnly && hasLifeConcern);
  let recommendedAstrologers: PublicAstrologerCard[] = [];
  let recommendedAction: KashiTurnAction = { type: 'NONE', reason: 'No practitioner discovery needed.' };
  let conciergePacketPreview: ScholarHandoverPacket | null = null;

  if (shouldDiscover) {
    const allApproved = await listApprovedAstrologersFiltered();
    recommendedAstrologers = allApproved.slice(0, 3);
    recommendedAction = {
      type: 'OPEN_DISCOVERY',
      reason: asksForHumanConsultation
        ? 'Seeker requested consultation with a verified Vedic astrologer.'
        : 'Practical concern can optionally escalate to a verified scholar.',
    };

    conciergePacketPreview = buildScholarHandoverPacket({
      seeker: {
        name: profilePulse?.displayName ?? input.session?.displayName ?? undefined,
        birthDate: profilePulse?.birthDate ?? undefined,
        birthTime: profilePulse?.birthTime ?? undefined,
        birthCity: profilePulse?.birthPlace ?? cityCoords.name,
        question: message,
      },
      pulse: profilePulse
        ? {
            lagna: profilePulse.lagna ?? undefined,
            nakshatra: profilePulse.nakshatra ?? undefined,
            dasha: profilePulse.dasha ?? undefined,
            recommendation: gatewayResponse.text.slice(0, 220),
          }
        : {
            recommendation: gatewayResponse.text.slice(0, 220),
          },
    });
  }

  return {
    ok: true,
    response: gatewayResponse,
    safetyTriggered: false,
    suppressCommercial: conversationOnly,
    recommendedAstrologers,
    recommendedAction,
    profilePulse,
    conciergePacketPreview,
    offerDecision: {
      shouldOffer: offer.show,
      reason: offer.reason,
    },
  };
}

/**
 * Authoritative Seeker continuity snapshot across PJOS profiles, WF11/BR04 bookings,
 * WF12 session delivery, explicit Kashi handover consent, and published deliverables only.
 */
export async function getSeekerKashiContinuity(
  accountId: string,
  roles: readonly UserRole[]
): Promise<KashiContinuitySnapshot> {
  const [profiles, bookings] = await Promise.all([
    listAccountProfiles(accountId),
    listBookingsForSeeker(accountId),
  ]);

  const items: KashiContinuityBookingItem[] = [];
  for (const b of bookings) {
    const isPaidState =
      b.status === 'PAYMENT_VERIFIED' ||
      b.status === 'IN_CONSULTATION' ||
      b.status === 'COMPLETED';

    const deliverySummary = isPaidState
      ? await getSeekerDeliverySummary({
          bookingId: b.id,
          actorAccountId: accountId,
          actorRoles: roles,
        })
      : null;

    const pub: ConsultationDeliverableRecord | null =
      deliverySummary?.deliverable && deliverySummary.deliverable.isPublished
        ? deliverySummary.deliverable
        : null;

    const canJoinSession =
      b.paymentStatus === 'PAID' &&
      (b.status === 'PAYMENT_VERIFIED' || b.status === 'IN_CONSULTATION');

    items.push({
      bookingId: b.id,
      publicId: b.publicId,
      practitionerId: b.practitionerId,
      practitionerDisplayName: b.practitionerDisplayName,
      channel: b.channel,
      status: b.status,
      paymentStatus: b.paymentStatus,
      amount: b.amount,
      scheduledStartAt: b.scheduledStartAt.toISOString(),
      scheduledEndAt: b.scheduledEndAt.toISOString(),
      canJoinSession,
      sessionHref: isPaidState ? `/sessions/${b.id}` : null,
      deliveryState: deliverySummary?.deliveryState ?? null,
      kashiHandover: deliverySummary?.kashiHandover ?? null,
      publishedDeliverable: pub
        ? {
            id: pub.id,
            summary: pub.summary,
            recommendations: pub.recommendations,
            remedies: pub.remedies,
            publishedAt: pub.publishedAt ? pub.publishedAt.toISOString() : null,
          }
        : null,
    });
  }

  return { profiles, bookings: items };
}

/**
 * Explicit WF19 -> WF12 Handover authorization / revocation adapter.
 * Builds a deterministic redacted ScholarHandoverPacket from consented scopes only,
 * and delegates storage/revocation directly to WF12 `updateKashiHandoverConsent`.
 */
export async function authorizeKashiHandoverForBooking(input: {
  session: SessionPrincipal;
  bookingId: string;
  action: 'GRANT' | 'REVOKE';
  allowedScopes?: KashiHandoverScope[];
  question?: string | null;
  personId?: string | null;
  conversationRef?: string | null;
  customExcerpt?: string | null;
}): Promise<
  | {
      ok: true;
      kashiHandover: KashiHandoverPacketView;
      redactedPacket: ScholarHandoverPacket | null;
    }
  | { ok: false; status: number; code: string; error: string }
> {
  if (input.action === 'REVOKE') {
    const revoked = await updateKashiHandoverConsent({
      bookingId: input.bookingId,
      actorAccountId: input.session.accountId,
      actorRoles: input.session.roles,
      action: 'REVOKE',
    });
    if (!revoked.ok) return revoked;
    return {
      ok: true,
      kashiHandover: revoked.kashiHandover,
      redactedPacket: null,
    };
  }

  const scopes: KashiHandoverScope[] =
    input.allowedScopes && input.allowedScopes.length > 0
      ? input.allowedScopes.filter((s): s is KashiHandoverScope =>
          ALL_KASHI_HANDOVER_SCOPES.includes(s)
        )
      : ['CONCERN_SUMMARY'];

  if (scopes.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'CONSENT_SCOPE_REQUIRED',
      error: 'At least one handover consent scope must be selected.',
    };
  }

  let profilePulse: KashiProfilePulse | null = null;
  if (scopes.includes('BIRTH_SNAPSHOT') && input.personId && input.personId.trim()) {
    const access = await getAccountProfileById(input.session.accountId, input.personId.trim());
    if (!access.decision.allowed || !access.profile) {
      return {
        ok: false,
        status: 403,
        code: 'FORBIDDEN_OWNERSHIP',
        error: 'Not authorized to include this birth profile in the handover packet.',
      };
    }
    profilePulse = computeProfilePulse(access.profile);
  }

  const questionText = (input.customExcerpt || input.question || '').trim();
  const packet = buildScholarHandoverPacket({
    seeker: {
      name: profilePulse?.displayName ?? input.session.displayName ?? undefined,
      birthDate: scopes.includes('BIRTH_SNAPSHOT') ? profilePulse?.birthDate ?? undefined : undefined,
      birthTime: scopes.includes('BIRTH_SNAPSHOT') ? profilePulse?.birthTime ?? undefined : undefined,
      birthCity: scopes.includes('BIRTH_SNAPSHOT') ? profilePulse?.birthPlace ?? undefined : undefined,
      question: scopes.includes('CONCERN_SUMMARY') ? questionText || undefined : undefined,
    },
    pulse:
      scopes.includes('BIRTH_SNAPSHOT') && profilePulse
        ? {
            lagna: profilePulse.lagna ?? undefined,
            nakshatra: profilePulse.nakshatra ?? undefined,
            dasha: profilePulse.dasha ?? undefined,
            recommendation: scopes.includes('RECOMMENDED_QUESTIONS')
              ? 'Review consented concern and natal highlights during session.'
              : undefined,
          }
        : {
            recommendation: scopes.includes('RECOMMENDED_QUESTIONS')
              ? 'Review consented concern summary during session.'
              : undefined,
          },
  });

  // Strictly include ONLY explicitly consented fields in summaryExcerpt stored on WF12
  const excerptParts: string[] = [];
  if (scopes.includes('CONCERN_SUMMARY') && questionText) {
    excerptParts.push(`Concern: ${questionText.slice(0, 320)}`);
  }
  if (scopes.includes('BIRTH_SNAPSHOT') && profilePulse) {
    excerptParts.push(
      `Birth snapshot: ${profilePulse.displayName} (${profilePulse.birthPlace ?? 'city omitted'}, Lagna: ${profilePulse.lagna ?? 'pending'}, Nakshatra: ${profilePulse.nakshatra ?? 'pending'})`
    );
  }
  if (scopes.includes('RECOMMENDED_QUESTIONS')) {
    excerptParts.push(`Packet: ${packet.packetId}`);
  }

  const saved = await updateKashiHandoverConsent({
    bookingId: input.bookingId,
    actorAccountId: input.session.accountId,
    actorRoles: input.session.roles,
    action: 'GRANT',
    allowedScopes: scopes,
    summaryExcerpt: excerptParts.join(' | ').slice(0, 800),
    conversationRef: input.conversationRef ?? packet.packetId,
  });

  if (!saved.ok) return saved;
  return {
    ok: true,
    kashiHandover: saved.kashiHandover,
    redactedPacket: packet,
  };
}

/**
 * Concierge fallback preserving V1 ScholarHandoverPacket + WhatsApp deep link + CRM intake bridge.
 */
export async function createKashiConciergeFallback(input: {
  name?: string;
  phone: string;
  question: string;
  birthDate?: string;
  birthTime?: string;
  birthCity?: string;
  lagna?: string;
  nakshatra?: string;
  dasha?: string;
}): Promise<{
  packet: ScholarHandoverPacket;
  whatsappUrl: string;
  intakeResult: Awaited<ReturnType<typeof recordIntakeLead>>;
}> {
  const packet = buildScholarHandoverPacket({
    seeker: {
      name: input.name,
      birthDate: input.birthDate,
      birthTime: input.birthTime,
      birthCity: input.birthCity,
      question: input.question,
    },
    pulse: {
      lagna: input.lagna,
      nakshatra: input.nakshatra,
      dasha: input.dasha,
    },
  });

  const intakeResult = await recordIntakeLead({
    name: input.name || 'Seeker',
    phone: input.phone,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    birthCity: input.birthCity,
    question: input.question,
    lagna: input.lagna,
    nakshatra: input.nakshatra,
    dasha: input.dasha,
  });

  const whatsappUrl = `https://wa.me/919972934937?text=${encodeURIComponent(packet.whatsappText)}`;
  return { packet, whatsappUrl, intakeResult };
}
