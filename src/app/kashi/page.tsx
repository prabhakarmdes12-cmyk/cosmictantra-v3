'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiCheckbox,
  ChitiInput,
  ChitiModal,
  ChitiRadioGroup,
  ChitiSelect,
  ChitiSkeleton,
  ChitiStatCard,
  ChitiTabs,
  ChitiTextarea,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { CityLookupField, type CityHit } from '@/components/jyotish/CityLookupField';
import { KashiClarification } from '@/components/kashi/KashiClarification';
import { KashiComposer } from '@/components/kashi/KashiComposer';
import { KashiVerseCard } from '@/components/kashi/KashiVerseCard';
import { useKashiSahayak } from '@/hooks/useKashiSahayak';
import { EMOTION_PATHS, type VerifiedPassage } from '@/lib/kashi/emotionalSupport';
import {
  GRANTH_RECITALS,
  loadRecitalPassages,
  loadRecitalUnits,
  recitalSpeech,
  type RecitalPassage,
  type RecitalUnit,
} from '@/lib/kashi/granthRecitals';
import type { KashiHandoverScope } from '@/server/delivery/types';

interface ChatTurnItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  intent?: string;
  provenanceLabel?: string;
  safetyTriggered?: boolean;
  verse?: VerifiedPassage | null;
  reflection?: string;
  unresolvedReason?: string | null;
  recommendedAstrologers?: any[];
}

const STARTER_PROMPTS = [
  'आज का राहुकाल क्या है?',
  'अगली एकादशी कब है?',
  'भगवद्गीता २.४७ का श्लोक और भाव बताइए',
  'I want to book a verified Vedic astrologer for career advice',
];

const LANGUAGES = [
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'en', label: 'English' },
];

const CONVERSATION_MODES = [
  { value: 'verse-with-meaning', label: 'Shloka + Meaning' },
  { value: 'conversation-only', label: 'Conversation Only' },
];

const CHANNEL_OPTIONS = [
  { value: 'VIDEO', label: 'Video Consultation', description: 'Live WebRTC room + chart walkthrough' },
  { value: 'AUDIO', label: 'Audio Call', description: 'Private voice session' },
  { value: 'CHAT', label: 'Structured Chat', description: 'Text consultation room' },
];

export default function KashiSahayakV4Page() {
  const kashiHook = useKashiSahayak();

  const [activeTab, setActiveTab] = useState('dialogue');
  const [lang, setLang] = useState<'hi' | 'en'>('hi');
  const [conversationMode, setConversationMode] = useState<'verse-with-meaning' | 'conversation-only'>(
    'verse-with-meaning'
  );
  const [cityName, setCityName] = useState('Varanasi, Uttar Pradesh');
  const [cityCoords, setCityCoords] = useState({ name: 'Varanasi', lat: 25.3176, lng: 82.9739, tz: 5.5, timezoneId: 'Asia/Kolkata' as string | undefined });

  const [composerInput, setComposerInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [offerShown, setOfferShown] = useState(false);

  const [messages, setMessages] = useState<ChatTurnItem[]>([
    {
      id: 'kashi-welcome',
      role: 'assistant',
      content:
        'नमस्ते। मैं काशी सहायक (V4) हूँ — आप पञ्चाङ्ग, एकादशी, भावनात्मक संबल, प्रमाणित ग्रन्थ पाठ, या सत्यापित वैदिक ज्योतिषी से परामर्श के लिए पूछ सकते हैं।',
      intent: 'WELCOME',
      provenanceLabel: 'Deterministic + Canonical Granth',
    },
  ]);

  // Auth, PJOS Profiles & Continuity state
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [continuityLoading, setContinuityLoading] = useState(true);
  const [continuityError, setContinuityError] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [profileConsentGranted, setProfileConsentGranted] = useState(false);
  const [activePulse, setActivePulse] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);

  // WF10 Verified Discovery + WF11 Booking state
  const [searchQuery, setSearchQuery] = useState('');
  const [astrologersLoading, setAstrologersLoading] = useState(false);
  const [astrologersError, setAstrologersError] = useState<string | null>(null);
  const [astrologers, setAstrologers] = useState<any[]>([]);

  const [bookingModalAstro, setBookingModalAstro] = useState<any>(null);
  const [bookingDetailLoading, setBookingDetailLoading] = useState(false);
  const [bookingSlotIso, setBookingSlotIso] = useState('');
  const [bookingChannel, setBookingChannel] = useState('VIDEO');
  const [bookingQuestion, setBookingQuestion] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingNotice, setBookingNotice] = useState<string | null>(null);

  // Concierge fallback state
  const [conciergePhone, setConciergePhone] = useState('');
  const [conciergeQuestion, setConciergeQuestion] = useState('');
  const [conciergeLoading, setConciergeLoading] = useState(false);
  const [conciergeResult, setConciergeResult] = useState<any>(null);

  // WF12 Handover consent form per selected booking
  const [handoverBookingId, setHandoverBookingId] = useState('');
  const [shareConcern, setShareConcern] = useState(true);
  const [shareBirthSnapshot, setShareBirthSnapshot] = useState(true);
  const [shareQuestions, setShareQuestions] = useState(false);
  const [handoverExcerpt, setHandoverExcerpt] = useState('');
  const [handoverBusy, setHandoverBusy] = useState(false);
  const [handoverStatusMsg, setHandoverStatusMsg] = useState<string | null>(null);

  // Granth Recitation panel state
  const [selectedRecitalId, setSelectedRecitalId] = useState(GRANTH_RECITALS[0].id);
  const [recitalUnits, setRecitalUnits] = useState<RecitalUnit[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [recitalPassages, setRecitalPassages] = useState<RecitalPassage[]>([]);
  const [recitalLoading, setRecitalLoading] = useState(false);

  const speakUtterance = useCallback(
    (text: string) => {
      if (kashiHook.session.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
        u.rate = kashiHook.session.speed;
        u.onstart = () => setSpeaking(true);
        u.onend = () => setSpeaking(false);
        u.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(u);
      } catch {
        setSpeaking(false);
      }
    },
    [kashiHook.session.muted, kashiHook.session.speed, lang]
  );

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    kashiHook.control('stop');
  }, [kashiHook]);

  const loadContinuityAndSession = useCallback(async () => {
    setContinuityLoading(true);
    setContinuityError(null);
    try {
      const sessRes = await fetch('/api/v2/auth/session', { cache: 'no-store' });
      const sessJson = await sessRes.json().catch(() => null);
      if (!sessJson?.authenticated) {
        setSessionUser(null);
        setProfiles([]);
        setBookings([]);
        return;
      }
      setSessionUser(sessJson.session);
      if (sessJson.session?.phone && !conciergePhone) {
        setConciergePhone(sessJson.session.phone);
      }

      const contRes = await fetch('/api/v2/kashi/continuity', { cache: 'no-store' });
      const contJson = await contRes.json().catch(() => null);
      if (!contRes.ok || !contJson?.ok) {
        setContinuityError(contJson?.error || 'Could not load consultation continuity.');
        return;
      }
      setProfiles(contJson.profiles ?? []);
      setBookings(contJson.bookings ?? []);
      if (contJson.bookings?.length > 0 && !handoverBookingId) {
        const firstPaid = contJson.bookings.find(
          (b: any) =>
            b.status === 'PAYMENT_VERIFIED' ||
            b.status === 'IN_CONSULTATION' ||
            b.status === 'COMPLETED'
        );
        if (firstPaid) setHandoverBookingId(firstPaid.bookingId);
      }
    } catch {
      setContinuityError('Network error while loading Kashi continuity state.');
    } finally {
      setContinuityLoading(false);
    }
  }, [conciergePhone, handoverBookingId]);

  const loadVerifiedAstrologers = useCallback(async (queryText = '') => {
    setAstrologersLoading(true);
    setAstrologersError(null);
    try {
      const url = queryText.trim()
        ? `/api/v2/astrologers?q=${encodeURIComponent(queryText.trim())}`
        : '/api/v2/astrologers';
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setAstrologersError(json?.error || 'Failed to load verified astrologers.');
        return;
      }
      setAstrologers(json.astrologers ?? []);
    } catch {
      setAstrologersError('Network error while searching verified astrologers.');
    } finally {
      setAstrologersLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadContinuityAndSession();
    void loadVerifiedAstrologers();
  }, [loadContinuityAndSession, loadVerifiedAstrologers]);

  useEffect(() => {
    let active = true;
    setRecitalLoading(true);
    loadRecitalUnits(selectedRecitalId)
      .then((units) => {
        if (!active) return;
        setRecitalUnits(units);
        const firstUnit = units[0]?.id ?? '';
        setSelectedUnitId(firstUnit);
        if (firstUnit) {
          return loadRecitalPassages(selectedRecitalId, firstUnit, 3);
        }
        return [];
      })
      .then((passages) => {
        if (!active || !passages) return;
        setRecitalPassages(passages);
      })
      .finally(() => {
        if (active) setRecitalLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedRecitalId]);

  const handleSelectUnit = async (unitId: string) => {
    setSelectedUnitId(unitId);
    setRecitalLoading(true);
    try {
      const passages = await loadRecitalPassages(selectedRecitalId, unitId, 3);
      setRecitalPassages(passages);
    } finally {
      setRecitalLoading(false);
    }
  };

  const handleSendTurn = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || chatLoading) return;

    const userMsg: ChatTurnItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setComposerInput('');
    setChatError(null);
    setChatLoading(true);

    try {
      const res = await fetch('/api/v2/kashi/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          city: cityCoords.name,
          lang,
          panchangContext: { location: cityCoords },
          conversationMode,
          offerShownInSession: offerShown,
          personId: selectedPersonId && profileConsentGranted ? selectedPersonId : null,
          profileConsentGranted,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setChatError(json?.error || 'Unable to process Kashi query.');
        return;
      }

      if (json.profilePulse) {
        setActivePulse(json.profilePulse);
      }
      if (json.offerDecision?.shouldOffer) {
        setOfferShown(true);
      }
      if (!handoverExcerpt && !json.safetyTriggered) {
        setHandoverExcerpt(trimmed.slice(0, 280));
      }
      if (!conciergeQuestion && !json.safetyTriggered) {
        setConciergeQuestion(trimmed.slice(0, 280));
      }

      const botMsg: ChatTurnItem = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: json.response?.text || 'No response generated.',
        intent: json.response?.intent,
        provenanceLabel: json.response?.provenance?.label || json.response?.provenance?.type,
        safetyTriggered: Boolean(json.safetyTriggered),
        recommendedAstrologers: json.safetyTriggered ? [] : json.recommendedAstrologers ?? [],
      };
      setMessages((prev) => [...prev, botMsg]);

      if (json.response?.speakText && !kashiHook.session.muted) {
        speakUtterance(json.response.speakText);
      }
    } catch {
      setChatError('Network error while contacting Kashi Sahayak.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleSelectEmotion = (emotionId: any, label: string) => {
    kashiHook.selectEmotion(emotionId, label);
  };

  const openAstrologerBookingModal = async (astrologerId: string) => {
    setBookingNotice(null);
    setBookingDetailLoading(true);
    try {
      const res = await fetch(`/api/v2/astrologers/${astrologerId}`, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.astrologer) {
        setAstrologersError(json?.error || 'Could not load practitioner slots.');
        return;
      }
      setBookingModalAstro(json.astrologer);
      setBookingSlotIso(json.astrologer.slots?.[0]?.startIso ?? '');
    } catch {
      setAstrologersError('Network error loading astrologer slots.');
    } finally {
      setBookingDetailLoading(false);
    }
  };

  const handleCreateBookingFromKashi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingModalAstro) return;
    setBookingSubmitting(true);
    setBookingNotice(null);
    try {
      const selectedProfile = profiles.find((p) => p.id === selectedPersonId);
      const res = await fetch('/api/v2/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          practitionerId: bookingModalAstro.id,
          channel: bookingChannel,
          slotStartIso: bookingSlotIso,
          pjosPersonId: selectedPersonId && profileConsentGranted ? selectedPersonId : null,
          customerName: selectedProfile?.displayName || sessionUser?.displayName || 'Seeker',
          customerQuestion:
            bookingQuestion.trim() || handoverExcerpt || 'Vedic guidance via Kashi Sahayak',
          birthDate: selectedProfile?.birthDate || '1995-05-15',
          birthTime: selectedProfile?.birthTime || '10:30',
          birthCity: selectedProfile?.birthPlace || cityCoords.name,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setBookingNotice(json?.error || 'Could not create consultation booking.');
        return;
      }

      // Immediately provision BR04 Razorpay checkout order (server-computed pricing)
      await fetch(`/api/v2/bookings/${json.booking.id}/checkout`, { method: 'POST' });
      setBookingModalAstro(null);
      setActiveTab('continuity');
      await loadContinuityAndSession();
      setBookingNotice(
        `Booking created (${json.booking.publicId}). Complete payment on /bookings before entering the consultation room.`
      );
    } catch {
      setBookingNotice('Network error creating consultation booking.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleUpdateHandoverConsent = async (action: 'GRANT' | 'REVOKE') => {
    if (!handoverBookingId) return;
    setHandoverBusy(true);
    setHandoverStatusMsg(null);
    try {
      const scopes: KashiHandoverScope[] = [];
      if (shareConcern) scopes.push('CONCERN_SUMMARY');
      if (shareBirthSnapshot) scopes.push('BIRTH_SNAPSHOT');
      if (shareQuestions) scopes.push('RECOMMENDED_QUESTIONS');

      const res = await fetch('/api/v2/kashi/handover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: handoverBookingId,
          action,
          allowedScopes: scopes,
          question: handoverExcerpt,
          customExcerpt: handoverExcerpt,
          personId: shareBirthSnapshot && selectedPersonId ? selectedPersonId : null,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setHandoverStatusMsg(json?.error || 'Failed to update handover consent.');
        return;
      }
      setHandoverStatusMsg(
        action === 'GRANT'
          ? `Handover consent granted (${json.redactedPacket?.packetId ?? 'active'}).`
          : 'Handover consent revoked. No Kashi context will be disclosed going forward.'
      );
      await loadContinuityAndSession();
    } catch {
      setHandoverStatusMsg('Network error updating handover consent.');
    } finally {
      setHandoverBusy(false);
    }
  };

  const handleConciergeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConciergeLoading(true);
    try {
      const selectedProfile = profiles.find((p) => p.id === selectedPersonId);
      const res = await fetch('/api/v2/kashi/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: selectedProfile?.displayName || sessionUser?.displayName || 'Seeker',
          phone: conciergePhone,
          question: conciergeQuestion || handoverExcerpt || 'Need pandit guidance via Kashi concierge',
          birthDate: selectedProfile?.birthDate,
          birthTime: selectedProfile?.birthTime,
          birthCity: selectedProfile?.birthPlace || cityCoords.name,
          lagna: activePulse?.lagna,
          nakshatra: activePulse?.nakshatra,
          dasha: activePulse?.dasha,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setConciergeResult(json);
      }
    } finally {
      setConciergeLoading(false);
    }
  };

  const handleCitySelect = (hit: CityHit) => {
    setCityName(`${hit.name}, ${hit.state}`);
    setCityCoords({ name: hit.name, lat: hit.lat, lng: hit.lng, tz: hit.tz ?? 5.5, timezoneId: hit.timezoneId });
  };

  const currentRecital = GRANTH_RECITALS.find((r) => r.id === selectedRecitalId) ?? GRANTH_RECITALS[0];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src="/images/avatar/kashi_sahayak_apsara.jpg"
            alt="Kashi Sahayak Companion"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover shrink-0 border"
            style={{ borderColor: 'rgba(142, 111, 29, 0.38)' }}
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className="text-2xl sm:text-3xl font-bold"
                style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
              >
                Kashi Sahayak
              </h1>
              <ChitiBadge variant="success">Vedic Assistant</ChitiBadge>
              <ChitiBadge variant="info">Panchang &amp; Canonical Granth</ChitiBadge>
            </div>
            <p className="text-sm max-w-2xl" style={{ color: 'var(--color-text-secondary)' }}>
              Grounded Vedic guidance, compassionate emotional support, canonical Granth recitation,
              and private consultation handover.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <ChitiLinkButton href="/darshan" variant="outline" size="sm">
            Live Darshan Studio
          </ChitiLinkButton>
          <ChitiLinkButton href="/guru" variant="outline" size="sm">
            Classic AI Guru
          </ChitiLinkButton>
        </div>
      </div>

      {/* Context Controls: City, Language, Mode & Consented Family Birth Profile */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-end">
            <CityLookupField
              label="Reference City (Panchang)"
              value={cityName}
              onValueChange={setCityName}
              onSelectCity={handleCitySelect}
            />
            <ChitiSelect
              label="Assistant Language"
              value={lang}
              onChange={(v) => setLang(v === 'en' ? 'en' : 'hi')}
              options={LANGUAGES}
            />
            <ChitiSelect
              label="Interaction Mode"
              value={conversationMode}
              onChange={(v) =>
                setConversationMode(
                  v === 'conversation-only' ? 'conversation-only' : 'verse-with-meaning'
                )
              }
              options={CONVERSATION_MODES}
            />
            <div>
              {sessionUser ? (
                <ChitiSelect
                  label="Family Birth Profile"
                  value={selectedPersonId}
                  onChange={(v) => {
                    setSelectedPersonId(v);
                    setActivePulse(null);
                  }}
                  options={[
                    { value: '', label: 'Do not attach profile' },
                    ...profiles.map((p) => ({
                      value: p.id,
                      label: `${p.displayName} (${p.relationType})`,
                    })),
                  ]}
                />
              ) : (
                <div className="flex flex-col justify-end gap-1.5 text-xs">
                  <div style={{ color: 'var(--color-text-secondary)' }}>
                    Sign in to attach saved family birth profiles &amp; manage consultations.
                  </div>
                  <div>
                    <ChitiLinkButton href="/login?next=/kashi" variant="outline" size="sm">
                      Sign In with OTP
                    </ChitiLinkButton>
                  </div>
                </div>
              )}
            </div>
          </div>

          {sessionUser && selectedPersonId && (
            <div
              className="mt-4 pt-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              style={{ borderTop: '1px solid var(--color-border-subtle)' }}
            >
              <ChitiCheckbox
                label="I explicitly consent to let Kashi compute a birth snapshot from this selected PJOS profile for this session."
                checked={profileConsentGranted}
                onChange={(e) => setProfileConsentGranted(e.target.checked)}
              />
              {activePulse && (
                <div className="flex flex-wrap gap-2">
                  {activePulse.lagna && <ChitiBadge variant="info">Lagna: {activePulse.lagna}</ChitiBadge>}
                  {activePulse.nakshatra && (
                    <ChitiBadge variant="info">Nakshatra: {activePulse.nakshatra}</ChitiBadge>
                  )}
                  {activePulse.missingFields?.length > 0 && (
                    <ChitiBadge variant="warning">
                      Missing: {activePulse.missingFields.join(', ')}
                    </ChitiBadge>
                  )}
                </div>
              )}
            </div>
          )}
        </ChitiCard.Body>
      </ChitiCard>

      {bookingNotice && (
        <ChitiAlert
          variant="info"
          title="Consultation Booking Update"
          description={bookingNotice}
          onDismiss={() => setBookingNotice(null)}
        />
      )}

      <ChitiTabs value={activeTab} onValueChange={setActiveTab} variant="segmented">
        <ChitiTabs.List aria-label="Kashi Sahayak Workspace Sections">
          <ChitiTabs.Tab value="dialogue">Dialogue &amp; Voice</ChitiTabs.Tab>
          <ChitiTabs.Tab value="recitals">Granth Recitation</ChitiTabs.Tab>
          <ChitiTabs.Tab value="discover">
            Verified Astrologers ({astrologers.length})
          </ChitiTabs.Tab>
          <ChitiTabs.Tab value="continuity">
            Consultations &amp; Handover ({bookings.length})
          </ChitiTabs.Tab>
        </ChitiTabs.List>

        {/* TAB 1: DIALOGUE, VOICE, SAFETY & EMOTIONAL SUPPORT */}
        <ChitiTabs.Panel value="dialogue">
          <div className="space-y-4 pt-4">
            {chatError && (
              <ChitiAlert
                variant="error"
                title="Kashi Request Error"
                description={chatError}
                onDismiss={() => setChatError(null)}
              />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Main Conversation Stream */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {STARTER_PROMPTS.map((p) => (
                    <ChitiButton
                      key={p}
                      size="sm"
                      variant="outline"
                      disabled={chatLoading}
                      onClick={() => void handleSendTurn(p)}
                    >
                      {p}
                    </ChitiButton>
                  ))}
                </div>

                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Body>
                    <div className="space-y-4 max-h-[440px] overflow-y-auto pr-1">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`p-3 rounded-xl space-y-2 ${msg.role === 'user' ? 'ml-8' : 'mr-4'}`}
                          style={{
                            background:
                              msg.role === 'user'
                                ? 'color-mix(in srgb, var(--color-brand-primary) 12%, var(--color-surface-1))'
                                : 'var(--color-surface-2)',
                            border: '1px solid var(--color-border-subtle)',
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span
                              className="font-bold uppercase tracking-wider"
                              style={{ color: 'var(--color-brand-primary)' }}
                            >
                              {msg.role === 'user' ? 'You' : 'Kashi Sahayak'}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.safetyTriggered && (
                                <ChitiBadge variant="error">Safety Safeguard Active</ChitiBadge>
                              )}
                              {msg.provenanceLabel && (
                                <ChitiBadge variant="info">{msg.provenanceLabel}</ChitiBadge>
                              )}
                              {msg.intent && <ChitiBadge variant="default">{msg.intent}</ChitiBadge>}
                            </div>
                          </div>

                          <div
                            className="text-sm whitespace-pre-wrap leading-relaxed"
                            style={{ color: 'var(--color-text-primary)' }}
                          >
                            {msg.content}
                          </div>

                          {/* Verified WF10 Astrologer Suggestions — STRICTLY suppressed during crisis */}
                          {!msg.safetyTriggered &&
                            Array.isArray(msg.recommendedAstrologers) &&
                            msg.recommendedAstrologers.length > 0 && (
                              <div
                                className="pt-2 mt-2 space-y-2"
                                style={{ borderTop: '1px solid var(--color-border-subtle)' }}
                              >
                                <div
                                  className="text-xs font-semibold"
                                  style={{ color: 'var(--color-text-secondary)' }}
                                >
                                  Verified Scholars Available for Consultation:
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {msg.recommendedAstrologers.map((astro: any) => (
                                    <ChitiButton
                                      key={astro.id}
                                      size="sm"
                                      variant="secondary"
                                      onClick={() => void openAstrologerBookingModal(astro.id)}
                                    >
                                      {astro.displayName} (₹{astro.pricePerSession})
                                    </ChitiButton>
                                  ))}
                                  <ChitiButton
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setActiveTab('discover')}
                                  >
                                    Browse All Verified Scholars
                                  </ChitiButton>
                                </div>
                              </div>
                            )}
                        </div>
                      ))}
                    </div>
                  </ChitiCard.Body>

                  <ChitiCard.Footer>
                    <div className="w-full space-y-3">
                      {kashiHook.voiceState === 'uncertain' && kashiHook.clarification.length > 0 && (
                        <KashiClarification
                          choices={kashiHook.clarification}
                          language={lang}
                          onChoose={(c) => {
                            if (c === 'इनमें से कोई नहीं') return;
                            void handleSendTurn(c);
                          }}
                          onRetryVoice={kashiHook.startListening}
                          onTypeInstead={() => {}}
                        />
                      )}
                      <KashiComposer
                        language={lang}
                        voiceState={kashiHook.voiceState}
                        transcript={kashiHook.transcript}
                        canAutoSend={kashiHook.canAutoSend}
                        muted={kashiHook.session.muted}
                        speaking={speaking}
                        value={composerInput}
                        onValueChange={setComposerInput}
                        onSend={() => void handleSendTurn(composerInput)}
                        onMicPress={kashiHook.startListening}
                        onCancelListening={kashiHook.cancelListening}
                        onToggleMute={() =>
                          kashiHook.control(kashiHook.session.muted ? 'unmute' : 'mute')
                        }
                        onStopSpeaking={stopSpeech}
                      />
                    </div>
                  </ChitiCard.Footer>
                </ChitiCard>
              </div>

              {/* Emotional Support & Scripture Card Column */}
              <div className="lg:col-span-4 space-y-4">
                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Header
                    title="Emotional Support (Sankalp & Granth)"
                    description="Compassionate listening with emergency helpline support (14416) ahead of any scripture."
                  />
                  <ChitiCard.Body>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {EMOTION_PATHS.map((ep) => (
                        <ChitiButton
                          key={ep.id}
                          size="sm"
                          variant="outline"
                          onClick={() => handleSelectEmotion(ep.id, ep.label)}
                        >
                          {ep.label}
                        </ChitiButton>
                      ))}
                    </div>

                    {kashiHook.lastResponse ? (
                      <div className="space-y-3">
                        <div
                          className="p-3 rounded-lg text-sm"
                          style={{
                            background: 'var(--color-surface-2)',
                            color: 'var(--color-text-primary)',
                          }}
                        >
                          {kashiHook.lastResponse.acknowledgement}
                        </div>

                        {kashiHook.lastResponse.guidance !== 'safety' &&
                          conversationMode !== 'conversation-only' &&
                          (kashiHook.lastResponse.passage ||
                            kashiHook.lastResponse.unresolvedReason) && (
                            <KashiVerseCard
                              passage={kashiHook.lastResponse.passage as VerifiedPassage}
                              reflection={kashiHook.lastResponse.reflection}
                              language={lang}
                              autoplayAllowed={kashiHook.autoplay.shouldRecite}
                              unresolvedReason={kashiHook.lastResponse.unresolvedReason}
                              onListen={() => {
                                if (kashiHook.lastResponse?.passage) {
                                  speakUtterance(
                                    `${kashiHook.lastResponse.passage.original}। ${kashiHook.lastResponse.passage.meaning}`
                                  );
                                }
                              }}
                            />
                          )}
                      </div>
                    ) : (
                      <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                        Choose a feeling chip above or talk with Kashi on the left. No scripture is ever
                        invented if the store lacks a verified verse.
                      </p>
                    )}
                  </ChitiCard.Body>
                </ChitiCard>
              </div>
            </div>
          </div>
        </ChitiTabs.Panel>

        {/* TAB 2: PRESERVED GRANTH RECITATION */}
        <ChitiTabs.Panel value="recitals">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">
            <div className="lg:col-span-4 space-y-3">
              <ChitiCard variant="outlined" padding="md">
                <ChitiCard.Header
                  title="Canonical Granth Catalogue"
                  description="Tap to inspect stored editions. Playback only starts on explicit tap."
                />
                <ChitiCard.Body>
                  <div className="space-y-2">
                    {GRANTH_RECITALS.map((rec) => (
                      <ChitiButton
                        key={rec.id}
                        variant={rec.id === selectedRecitalId ? 'primary' : 'outline'}
                        size="sm"
                        className="w-full justify-start text-left"
                        onClick={() => setSelectedRecitalId(rec.id)}
                      >
                        {rec.titleHi} · {rec.structureHi}
                      </ChitiButton>
                    ))}
                  </div>
                </ChitiCard.Body>
              </ChitiCard>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <ChitiCard variant="outlined" padding="md">
                <ChitiCard.Header
                  title={`${currentRecital.titleHi} (${currentRecital.titleEn})`}
                  description={`${currentRecital.deityHi} · ${currentRecital.structureHi}`}
                  action={
                    <ChitiLinkButton href="/darshan" size="sm" variant="outline">
                      Open Live Darshan
                    </ChitiLinkButton>
                  }
                />
                <ChitiCard.Body>
                  {recitalLoading ? (
                    <ChitiSkeleton variant="rectangular" height={120} />
                  ) : (
                    <div className="space-y-4">
                      {recitalUnits.length > 0 && (
                        <ChitiSelect
                          label="Select Section / Adhyaya / Kand"
                          value={selectedUnitId}
                          onChange={(val) => void handleSelectUnit(val)}
                          options={recitalUnits.map((u) => ({ value: u.id, label: u.labelHi }))}
                        />
                      )}

                      {recitalPassages.length === 0 ? (
                        <ChitiAlert
                          variant="warning"
                          title="No Verified Passages Loaded"
                          description="This unit has no stored passage in the local edition. Kashi never fabricates verses."
                        />
                      ) : (
                        <div className="space-y-3">
                          {recitalPassages.map((p, idx) => (
                            <div
                              key={`${p.ref}-${idx}`}
                              className="p-3 rounded-lg space-y-2"
                              style={{
                                background: 'var(--color-surface-2)',
                                border: '1px solid var(--color-border-subtle)',
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <ChitiBadge variant="info">{p.ref || `Passage ${idx + 1}`}</ChitiBadge>
                                <ChitiButton
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => speakUtterance(recitalSpeech(p))}
                                >
                                  Listen (Shloka + Gloss)
                                </ChitiButton>
                              </div>
                              <p
                                className="text-sm font-medium whitespace-pre-wrap"
                                style={{ color: 'var(--color-text-primary)' }}
                              >
                                {p.sanskrit}
                              </p>
                              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                                {p.hindi}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </ChitiCard.Body>
              </ChitiCard>
            </div>
          </div>
        </ChitiTabs.Panel>

        {/* TAB 3: WF10 VERIFIED DISCOVERY, WF11 BOOKING & CONCIERGE FALLBACK */}
        <ChitiTabs.Panel value="discover">
          <div className="space-y-6 pt-4">
            <ChitiCard variant="outlined" padding="md">
              <ChitiCard.Header
                title="Verified Vedic Astrologers"
                description="Browse identity-verified scholars and schedule live consultations securely."
              />
              <ChitiCard.Body>
                <div className="flex flex-wrap gap-3 items-end mb-4">
                  <div className="flex-1 min-w-[220px]">
                    <ChitiInput
                      label="Filter by name, language, or specialty"
                      placeholder="e.g. Vedic, Hindi, Prashna..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <ChitiButton
                    variant="primary"
                    onClick={() => void loadVerifiedAstrologers(searchQuery)}
                  >
                    Search Scholars
                  </ChitiButton>
                </div>

                {astrologersError && (
                  <ChitiAlert
                    variant="error"
                    title="Discovery Error"
                    description={astrologersError}
                    action={
                      <ChitiButton
                        size="sm"
                        variant="outline"
                        onClick={() => void loadVerifiedAstrologers(searchQuery)}
                      >
                        Retry
                      </ChitiButton>
                    }
                  />
                )}

                {astrologersLoading ? (
                  <ChitiSkeleton variant="rectangular" height={140} />
                ) : astrologers.length === 0 ? (
                  <ChitiAlert
                    variant="info"
                    title="No Matching Verified Astrologers"
                    description="Adjust your search filter or use the WhatsApp Concierge Fallback below."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {astrologers.map((astro) => (
                      <ChitiCard key={astro.id} variant="elevated" padding="md">
                        <ChitiCard.Header
                          title={astro.displayName}
                          description={astro.headline}
                          action={<ChitiBadge variant="success">Verified</ChitiBadge>}
                        />
                        <ChitiCard.Body>
                          <div
                            className="space-y-1 text-xs"
                            style={{ color: 'var(--color-text-secondary)' }}
                          >
                            <div>Experience: {astro.yearsExperience} yrs</div>
                            <div>Languages: {(astro.languages ?? []).join(', ')}</div>
                            <div>Fee: ₹{astro.pricePerSession} / {astro.sessionDurationMin} min</div>
                          </div>
                        </ChitiCard.Body>
                        <ChitiCard.Footer>
                          <div className="flex gap-2 w-full">
                            <ChitiButton
                              size="sm"
                              variant="primary"
                              disabled={bookingDetailLoading}
                              onClick={() => void openAstrologerBookingModal(astro.id)}
                            >
                              Book Slot
                            </ChitiButton>
                            <Link href={`/astrologers/${astro.id}`}>
                              <ChitiButton size="sm" variant="outline">
                                Full Profile
                              </ChitiButton>
                            </Link>
                          </div>
                        </ChitiCard.Footer>
                      </ChitiCard>
                    ))}
                  </div>
                )}
              </ChitiCard.Body>
            </ChitiCard>

            {/* Concierge Fallback Card */}
            <ChitiCard variant="outlined" padding="md">
              <ChitiCard.Header
                title="Kashi Concierge & WhatsApp Desk"
                description="Prefer assisted scheduling? Send your question for a callback from our senior Kashi coordination desk."
              />
              <ChitiCard.Body>
                <form onSubmit={handleConciergeSubmit} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ChitiInput
                      label="Callback Phone"
                      value={conciergePhone}
                      onChange={(e) => setConciergePhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      required
                    />
                    <ChitiInput
                      label="Primary Question"
                      value={conciergeQuestion}
                      onChange={(e) => setConciergeQuestion(e.target.value)}
                      placeholder="Brief question for senior scholar..."
                      required
                    />
                  </div>
                  <ChitiButton type="submit" variant="secondary" loading={conciergeLoading}>
                    Prepare Concierge Handover Packet
                  </ChitiButton>
                </form>

                {conciergeResult && (
                  <div
                    className="mt-4 p-3 rounded-lg space-y-2 text-xs"
                    style={{
                      background: 'var(--color-surface-2)',
                      border: '1px solid var(--color-border-subtle)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <ChitiBadge variant="success">
                        Packet Ready: {conciergeResult.packet?.packetId}
                      </ChitiBadge>
                      <a
                        href={conciergeResult.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ChitiButton size="sm" variant="primary">
                          Open WhatsApp Desk
                        </ChitiButton>
                      </a>
                    </div>
                    <pre className="whitespace-pre-wrap text-xs" style={{ color: 'var(--color-text-primary)' }}>
                      {(conciergeResult.packet?.displayLines ?? []).join('\n')}
                    </pre>
                  </div>
                )}
              </ChitiCard.Body>
            </ChitiCard>
          </div>
        </ChitiTabs.Panel>

        {/* TAB 4: WF12 HANDOVER CONSENT, AUTHORITATIVE STATUS & PUBLISHED DELIVERABLES */}
        <ChitiTabs.Panel value="continuity">
          <div className="space-y-6 pt-4">
            {!sessionUser ? (
              <ChitiAlert
                variant="warning"
                title="Sign In Required for Consultations & Handover Consent"
                description="Your bookings, session handover consent controls, and post-session deliverables are private to your verified account."
                action={
                  <Link href="/login?next=/kashi">
                    <ChitiButton size="sm" variant="primary">
                      Sign In with OTP
                    </ChitiButton>
                  </Link>
                }
              />
            ) : continuityLoading ? (
              <ChitiSkeleton variant="rectangular" height={160} />
            ) : continuityError ? (
              <ChitiAlert
                variant="error"
                title="Continuity Load Error"
                description={continuityError}
                action={
                  <ChitiButton size="sm" variant="outline" onClick={() => void loadContinuityAndSession()}>
                    Retry
                  </ChitiButton>
                }
              />
            ) : bookings.length === 0 ? (
              <ChitiAlert
                variant="info"
                title="No Consultations Booked Yet"
                description="Explore verified scholars in the Discovery tab to schedule a session."
                action={
                  <ChitiButton size="sm" variant="primary" onClick={() => setActiveTab('discover')}>
                    Find Verified Astrologer
                  </ChitiButton>
                }
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Explicit Consent Control Panel */}
                <div className="lg:col-span-5">
                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Header
                      title="Kashi -> Astrologer Handover Consent"
                      description="Explicitly control what Kashi shares with your practitioner. You may revoke access at any time."
                    />
                    <ChitiCard.Body>
                      <div className="space-y-3">
                        <ChitiSelect
                          label="Target Consultation"
                          value={handoverBookingId}
                          onChange={setHandoverBookingId}
                          options={bookings
                            .filter(
                              (b) =>
                                b.status === 'PAYMENT_VERIFIED' ||
                                b.status === 'IN_CONSULTATION' ||
                                b.status === 'COMPLETED'
                            )
                            .map((b) => ({
                              value: b.bookingId,
                              label: `${b.practitionerDisplayName} (${b.status})`,
                            }))}
                        />

                        <ChitiCheckbox
                          label="Share concern summary with practitioner"
                          checked={shareConcern}
                          onChange={(e) => setShareConcern(e.target.checked)}
                        />
                        <ChitiCheckbox
                          label="Share canonical birth chart snapshot"
                          checked={shareBirthSnapshot}
                          onChange={(e) => setShareBirthSnapshot(e.target.checked)}
                        />
                        <ChitiCheckbox
                          label="Share Kashi recommended follow-up questions"
                          checked={shareQuestions}
                          onChange={(e) => setShareQuestions(e.target.checked)}
                        />

                        <ChitiTextarea
                          label="Consented Context Excerpt"
                          value={handoverExcerpt}
                          onChange={(e) => setHandoverExcerpt(e.target.value)}
                          placeholder="Review or edit the concern summary before sharing..."
                          rows={3}
                        />

                        {handoverStatusMsg && (
                          <ChitiAlert
                            variant="info"
                            title="Consent Updated"
                            description={handoverStatusMsg}
                          />
                        )}

                        <div className="flex flex-wrap gap-2">
                          <ChitiButton
                            size="sm"
                            variant="primary"
                            disabled={!handoverBookingId || handoverBusy}
                            loading={handoverBusy}
                            onClick={() => void handleUpdateHandoverConsent('GRANT')}
                          >
                            Grant / Update Consent
                          </ChitiButton>
                          <ChitiButton
                            size="sm"
                            variant="destructive"
                            disabled={!handoverBookingId || handoverBusy}
                            onClick={() => void handleUpdateHandoverConsent('REVOKE')}
                          >
                            Revoke Handover Consent
                          </ChitiButton>
                        </div>
                      </div>
                    </ChitiCard.Body>
                  </ChitiCard>
                </div>

                {/* Bookings & Published Deliverables List */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ChitiStatCard
                      label="Total Bookings"
                      value={String(bookings.length)}
                      helperText="Server-authoritative ledger"
                    />
                    <ChitiStatCard
                      label="Published Deliverables"
                      value={String(bookings.filter((b) => Boolean(b.publishedDeliverable)).length)}
                      helperText="Private practitioner notes remain hidden"
                    />
                  </div>

                  {bookings.map((b) => (
                    <ChitiCard key={b.bookingId} variant="outlined" padding="md">
                      <ChitiCard.Header
                        title={b.practitionerDisplayName}
                        description={`${b.channel} · ₹${b.amount} · ${new Date(
                          b.scheduledStartAt
                        ).toLocaleString()}`}
                        action={
                          <div className="flex flex-wrap gap-1.5">
                            <ChitiBadge
                              variant={b.paymentStatus === 'PAID' ? 'success' : 'warning'}
                            >
                              {b.status}
                            </ChitiBadge>
                            {b.kashiHandover && (
                              <ChitiBadge
                                variant={
                                  b.kashiHandover.authorized
                                    ? 'success'
                                    : b.kashiHandover.revoked
                                      ? 'warning'
                                      : 'default'
                                }
                              >
                                Handover:{' '}
                                {b.kashiHandover.authorized
                                  ? 'Consented'
                                  : b.kashiHandover.revoked
                                    ? 'Revoked'
                                    : 'Not Shared'}
                              </ChitiBadge>
                            )}
                          </div>
                        }
                      />
                      <ChitiCard.Body>
                        {b.publishedDeliverable ? (
                          <div
                            className="p-3 rounded-lg space-y-1 text-xs"
                            style={{
                              background: 'var(--color-surface-2)',
                              border: '1px solid var(--color-border-subtle)',
                            }}
                          >
                            <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                              Published Practitioner Deliverable
                            </div>
                            <div style={{ color: 'var(--color-text-primary)' }}>
                              Summary: {b.publishedDeliverable.summary}
                            </div>
                            <div style={{ color: 'var(--color-text-secondary)' }}>
                              Recommendations: {b.publishedDeliverable.recommendations}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                            {b.status === 'PAYMENT_PENDING'
                              ? 'Payment verification is pending. Complete checkout on /bookings before entering the consultation room.'
                              : 'No published consultation deliverable yet. Private notes are never disclosed.'}
                          </p>
                        )}
                      </ChitiCard.Body>
                      <ChitiCard.Footer>
                        <div className="flex flex-wrap gap-2">
                          {b.canJoinSession && b.sessionHref ? (
                            <Link href={b.sessionHref}>
                              <ChitiButton size="sm" variant="primary">
                                Enter Consultation Room
                              </ChitiButton>
                            </Link>
                          ) : b.status === 'PAYMENT_PENDING' ? (
                            <Link href="/bookings">
                              <ChitiButton size="sm" variant="primary">
                                Complete Checkout on Bookings
                              </ChitiButton>
                            </Link>
                          ) : b.sessionHref ? (
                            <Link href={b.sessionHref}>
                              <ChitiButton size="sm" variant="outline">
                                View Completed Session
                              </ChitiButton>
                            </Link>
                          ) : null}
                        </div>
                      </ChitiCard.Footer>
                    </ChitiCard>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ChitiTabs.Panel>
      </ChitiTabs>

      {/* WF11 Slot Booking Modal triggered from Kashi */}
      <ChitiModal open={Boolean(bookingModalAstro)} onClose={() => setBookingModalAstro(null)}>
        <ChitiModal.Header
          title={`Book ${bookingModalAstro?.displayName ?? 'Verified Astrologer'}`}
          description={`Server-derived fee: ₹${bookingModalAstro?.pricePerSession ?? ''} / ${
            bookingModalAstro?.sessionDurationMin ?? 30
          } min`}
          onClose={() => setBookingModalAstro(null)}
        />
        <form onSubmit={handleCreateBookingFromKashi}>
          <ChitiModal.Body>
            <div className="space-y-4">
              {!sessionUser && (
                <ChitiAlert
                  variant="warning"
                  title="Sign In Required to Confirm Booking"
                  description="Sign in with OTP before confirming your slot hold."
                  action={
                    <Link href="/login?next=/kashi">
                      <ChitiButton size="sm" variant="primary">
                        Sign In
                      </ChitiButton>
                    </Link>
                  }
                />
              )}

              <ChitiSelect
                label="Available IST Slot"
                value={bookingSlotIso}
                onChange={setBookingSlotIso}
                options={(bookingModalAstro?.slots ?? []).map((s: any) => ({
                  value: s.startIso,
                  label: s.label,
                }))}
              />

              <ChitiRadioGroup
                label="Consultation Channel"
                name="kashi-booking-channel"
                value={bookingChannel}
                onChange={setBookingChannel}
                options={CHANNEL_OPTIONS}
              />

              <ChitiTextarea
                label="Consultation Question"
                value={bookingQuestion}
                onChange={(e) => setBookingQuestion(e.target.value)}
                placeholder="Summarize what you want to discuss..."
                rows={3}
              />

              {bookingNotice && (
                <ChitiAlert variant="error" title="Booking Error" description={bookingNotice} />
              )}
            </div>
          </ChitiModal.Body>
          <ChitiModal.Footer>
            <ChitiButton
              type="button"
              variant="secondary"
              onClick={() => setBookingModalAstro(null)}
            >
              Cancel
            </ChitiButton>
            <ChitiButton
              type="submit"
              variant="primary"
              disabled={!sessionUser || !bookingSlotIso}
              loading={bookingSubmitting}
            >
              Confirm Slot &amp; Proceed to Checkout
            </ChitiButton>
          </ChitiModal.Footer>
        </form>
      </ChitiModal>
    </div>
  );
}
