'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { CalendarDays, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiRadioGroup,
  ChitiSelect,
  ChitiSkeleton,
  ChitiStepper,
  ChitiTextarea,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { CityLookupField, type CityHit } from '@/components/jyotish/CityLookupField';

const CHANNEL_OPTIONS = [
  { value: 'VIDEO', label: 'Video Consultation', description: 'Live interactive room + Kundli screen' },
  { value: 'AUDIO', label: 'Audio Call', description: 'Private voice consultation' },
  { value: 'CHAT', label: 'Structured Chat', description: 'Asynchronous or live chat session' },
];

function classifySlotPeriod(iso: string): 'morning' | 'afternoon' | 'evening' {
  const d = new Date(iso);
  const istMinutes = (d.getUTCHours() * 60 + d.getUTCMinutes() + 330) % 1440;
  const hour = Math.floor(istMinutes / 60);
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

export default function AstrologerDetailBookingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const astrologerId = params.id;

  const [loading, setLoading] = useState(true);
  const [astrologer, setAstrologer] = useState<any>(null);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedPersonId, setSelectedPersonId] = useState('');

  const [slotStartIso, setSlotStartIso] = useState('');
  const [channel, setChannel] = useState('VIDEO');
  const [customerName, setCustomerName] = useState('');
  const [birthDate, setBirthDate] = useState('1994-08-30');
  const [birthTime, setBirthTime] = useState('06:45');
  const [birthCity, setBirthCity] = useState('Varanasi, Uttar Pradesh');
  const [question, setQuestion] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/v2/astrologers/${astrologerId}`, { cache: 'no-store' }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch('/api/v2/profiles', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([astroJson, profJson]) => {
        if (!active) return;
        if (astroJson?.astrologer) {
          setAstrologer(astroJson.astrologer);
          const firstSlot = astroJson.astrologer.slots?.[0]?.startIso ?? '';
          setSlotStartIso(firstSlot);
        }
        if (Array.isArray(profJson?.profiles)) {
          setProfiles(profJson.profiles);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [astrologerId]);

  const groupedSlots = useMemo(() => {
    const slots: any[] = astrologer?.slots ?? [];
    return {
      morning: slots.filter((s) => classifySlotPeriod(s.startIso) === 'morning'),
      afternoon: slots.filter((s) => classifySlotPeriod(s.startIso) === 'afternoon'),
      evening: slots.filter((s) => classifySlotPeriod(s.startIso) === 'evening'),
    };
  }, [astrologer]);

  const selectedSlotObj = useMemo(
    () => (astrologer?.slots ?? []).find((s: any) => s.startIso === slotStartIso) ?? null,
    [astrologer, slotStartIso]
  );

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsAuth(false);
    setSubmitting(true);
    try {
      const res = await fetch('/api/v2/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          practitionerId: astrologer.id,
          channel,
          slotStartIso,
          pjosPersonId: selectedPersonId || null,
          customerName: customerName.trim() || undefined,
          birthDate,
          birthTime,
          birthCity,
          customerQuestion: question,
        }),
      });
      if (res.status === 401) {
        setNeedsAuth(true);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not reserve consultation slot.');
        return;
      }
      router.push(`/bookings?checkout=${encodeURIComponent(json.booking.id)}`);
    } catch {
      setError('Network error while creating booking.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <ChitiSkeleton variant="rectangular" height={320} />;
  }

  if (!astrologer) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert
          variant="warning"
          title="Practitioner Unavailable"
          description="Only Admin-verified active astrologers can be booked on CosmicTantra."
        />
        <ChitiLinkButton href="/astrologers" variant="secondary">
          Back to Directory
        </ChitiLinkButton>
      </div>
    );
  }

  const slotOptions = (astrologer.slots ?? []).map((s: any) => ({
    value: s.startIso,
    label: s.label,
  }));

  return (
    <div className="space-y-6">
      {/* 5-Step Consultation Booking Progress Bar */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <ChitiStepper
            currentStep={2}
            steps={[
              { title: 'Select Scholar', description: astrologer.displayName },
              { title: 'Consultation Mode', description: channel },
              { title: 'Date, Time & Birth', description: 'Pick IST slot' },
              { title: 'Confirm & Pay', description: 'Razorpay verified' },
              { title: 'Session Ready', description: 'Join live room' },
            ]}
          />
        </ChitiCard.Body>
      </ChitiCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Booking Configuration */}
        <div className="lg:col-span-8">
          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header
              title="Select Date, Time &amp; Birth Details"
              description="Slots are reserved in India Standard Time (IST, GMT+5:30) cleanly without double booking."
            />
            <ChitiCard.Body>
              <div className="space-y-5">
                {needsAuth && (
                  <ChitiAlert
                    variant="warning"
                    title="Sign in required"
                    description="Please sign in via OTP first so your booking and birth chart are securely linked."
                    action={
                      <ChitiLinkButton href={`/login?next=/astrologers/${astrologer.id}`} size="sm" variant="primary">
                        Sign in
                      </ChitiLinkButton>
                    }
                  />
                )}
                {error && <ChitiAlert variant="error" title="Booking Error" description={error} />}

                <form onSubmit={handleBook} className="space-y-5">
                  {/* Visual Morning / Afternoon / Evening Slot Pills */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                        Available IST Time Slots
                      </span>
                      <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                        Time Zone: IST (GMT+5:30)
                      </span>
                    </div>

                    {[
                      { key: 'morning', label: 'Morning', items: groupedSlots.morning },
                      { key: 'afternoon', label: 'Afternoon', items: groupedSlots.afternoon },
                      { key: 'evening', label: 'Evening', items: groupedSlots.evening },
                    ].map((group) =>
                      group.items.length > 0 ? (
                        <div key={group.key} className="space-y-1.5">
                          <div className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                            {group.label}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {group.items.map((slot: any) => {
                              const selected = slot.startIso === slotStartIso;
                              return (
                                <ChitiButton
                                  key={slot.startIso}
                                  type="button"
                                  size="sm"
                                  variant={selected ? 'primary' : 'outline'}
                                  onClick={() => setSlotStartIso(slot.startIso)}
                                >
                                  <Clock size={12} className="mr-1" />
                                  {slot.label}
                                </ChitiButton>
                              );
                            })}
                          </div>
                        </div>
                      ) : null
                    )}

                    <ChitiSelect
                      label="Selected IST Slot"
                      value={slotStartIso}
                      onChange={setSlotStartIso}
                      options={slotOptions}
                      required
                    />
                  </div>

                  <ChitiRadioGroup
                    label="Consultation Mode"
                    options={CHANNEL_OPTIONS}
                    value={channel}
                    onChange={setChannel}
                  />

                  {profiles.length > 0 && (
                    <ChitiSelect
                      label="Use Saved Family Birth Profile (Optional)"
                      value={selectedPersonId}
                      onChange={(val) => {
                        setSelectedPersonId(val);
                        const found = profiles.find((p) => p.id === val);
                        if (found) {
                          setCustomerName(found.displayName);
                          if (found.birthDate) setBirthDate(found.birthDate);
                          if (found.birthTime) setBirthTime(found.birthTime);
                          if (found.birthPlace) setBirthCity(found.birthPlace);
                        }
                      }}
                      placeholder="Enter manually below"
                      options={profiles.map((p) => ({ value: p.id, label: p.displayName }))}
                    />
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ChitiInput
                      label="Subject Name"
                      placeholder="Aarav Sharma"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required={!selectedPersonId}
                    />
                    <CityLookupField
                      label="Birth City"
                      value={birthCity}
                      onValueChange={setBirthCity}
                      onSelectCity={(c: CityHit) => setBirthCity(`${c.name}, ${c.state}`)}
                    />
                    <ChitiInput
                      label="Birth Date"
                      type="date"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      required
                    />
                    <ChitiInput
                      label="Birth Time"
                      type="time"
                      value={birthTime}
                      onChange={(e) => setBirthTime(e.target.value)}
                      required
                    />
                  </div>

                  <ChitiTextarea
                    label="Your Consultation Question"
                    placeholder="Describe career, marriage, health, or Muhurat guidance you are seeking..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    maxLength={500}
                    showCount
                    required
                  />

                  <ChitiButton
                    type="submit"
                    variant="primary"
                    size="md"
                    loading={submitting}
                    className="w-full"
                  >
                    Reserve Slot &amp; Proceed to Payment (₹{astrologer.pricePerSession})
                  </ChitiButton>
                </form>
              </div>
            </ChitiCard.Body>
          </ChitiCard>
        </div>

        {/* Right Sticky Summary & Assurance Rail (Reference Booking Layout) */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <ChitiCard variant="elevated" padding="md">
            <ChitiCard.Header
              title={astrologer.displayName}
              description={`${astrologer.city}, ${astrologer.state}`}
              action={<ChitiBadge variant="success">Identity Verified</ChitiBadge>}
            />
            <ChitiCard.Body>
              <div className="space-y-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                <div><strong>Tradition:</strong> {astrologer.tradition || 'Parashari'}</div>
                <div><strong>Qualifications:</strong> {astrologer.qualifications || '—'}</div>
                <div><strong>Experience:</strong> {astrologer.yearsExperience} years</div>
                <div><strong>Languages:</strong> {(astrologer.languages ?? []).join(', ')}</div>
                <div><strong>Expertise:</strong> {(astrologer.expertise ?? []).join(', ')}</div>
                {astrologer.biography && <p className="pt-1 leading-relaxed">{astrologer.biography}</p>}

                <div
                  className="p-3 rounded-xl space-y-1.5"
                  style={{
                    background: 'var(--color-surface-2)',
                    border: '1px solid var(--color-border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={13} /> Selected Slot
                    </span>
                    <strong style={{ color: 'var(--color-text-primary)' }}>
                      {selectedSlotObj?.label || 'Choose a slot'}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Duration / Mode</span>
                    <strong style={{ color: 'var(--color-text-primary)' }}>
                      {astrologer.durationMinutes} min · {channel}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: 'var(--color-border-subtle)' }}>
                    <span>Consultation Fee</span>
                    <strong className="text-base" style={{ color: 'var(--color-brand-primary)' }}>
                      ₹{astrologer.pricePerSession}
                    </strong>
                  </div>
                </div>
              </div>
            </ChitiCard.Body>
          </ChitiCard>

          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header
              title="What You'll Receive"
              action={<ShieldCheck size={16} style={{ color: 'var(--color-status-success)' }} />}
            />
            <ChitiCard.Body>
              <ul className="space-y-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                {[
                  `Private ${channel.toLowerCase()} consultation room`,
                  'Chart-backed discussion with Kashi context option',
                  'Published post-session recommendations & remedies',
                  'Payment confirmed only via Razorpay signature',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <CheckCircle2 size={13} className="shrink-0 mt-0.5" style={{ color: 'var(--color-status-success)' }} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </ChitiCard.Body>
          </ChitiCard>

          {Array.isArray(astrologer.reviews) && astrologer.reviews.length > 0 && (
            <ChitiCard variant="outlined" padding="md">
              <ChitiCard.Header
                title={`Verified Reviews (${astrologer.reviewCount})`}
                action={<ChitiBadge variant="success">★ {astrologer.rating}</ChitiBadge>}
              />
              <ChitiCard.Body>
                <div className="space-y-3 text-xs">
                  {astrologer.reviews.slice(0, 5).map((rev: any) => (
                    <div
                      key={rev.id}
                      className="p-2.5 rounded-lg space-y-1"
                      style={{ background: 'var(--color-surface-2)' }}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>{rev.seekerName}</span>
                        <span>★ {rev.rating}/5</span>
                      </div>
                      {rev.comment && (
                        <p style={{ color: 'var(--color-text-secondary)' }}>{rev.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              </ChitiCard.Body>
            </ChitiCard>
          )}
        </div>
      </div>
    </div>
  );
}
