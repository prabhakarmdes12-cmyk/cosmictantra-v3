'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CalendarDays,
  Clock,
  Compass,
  Flame,
  HeartHandshake,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiSkeleton,
  ChitiStatCard,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { NorthIndianKundliSvg } from '@/components/jyotish/NorthIndianKundliSvg';

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<any>(null);
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (personId = '') => {
    setLoading(true);
    setError(null);
    try {
      const url = personId
        ? `/api/v2/dashboard?personId=${encodeURIComponent(personId)}`
        : '/api/v2/dashboard';
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(json?.error || 'Could not load Cosmic Dashboard.');
        return;
      }
      setDashboard(json);
      if (!personId && json.activeProfileSummary?.profile?.id) {
        setSelectedPersonId(json.activeProfileSummary.profile.id);
      }
    } catch {
      setError('Network error while loading your Cosmic Dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleSelectProfile = (personId: string) => {
    setSelectedPersonId(personId);
    void loadDashboard(personId);
  };

  const today = dashboard?.todayPanchang;
  const profileSummary = dashboard?.activeProfileSummary;
  const chartSnap = profileSummary?.snapshot;
  const profiles: any[] = dashboard?.profiles ?? [];
  const featuredAstrologers: any[] = dashboard?.featuredAstrologers ?? [];

  return (
    <div className="space-y-6">
      {/* Atmospheric Hero Banner (Signed-in Personal Sanctuary vs Guest Overview) */}
      <section
        className="rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
        style={{
          background: 'linear-gradient(125deg, #351044 0%, #4E135C 52%, #24103B 100%)',
          border: '1px solid rgba(215, 154, 62, 0.35)',
          color: '#FFFFFF',
        }}
      >
        <div className="lg:col-span-8 p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <ChitiBadge variant="warning">
              {dashboard?.authenticated ? 'Your Cosmic Dashboard' : 'CosmicTantra Sacred Suite'}
            </ChitiBadge>
            <span className="text-xs font-medium" style={{ color: '#E8D8EE' }}>
              Lahiri Sidereal Ephemeris · Grounded Granth Wisdom
            </span>
          </div>

          <h1
            className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight"
            style={{ fontFamily: 'var(--font-editorial)', color: '#FFFFFF' }}
          >
            {dashboard?.authenticated
              ? `Namaste, ${
                  profileSummary?.profile?.displayName ||
                  dashboard?.user?.displayName ||
                  'Seeker'
                }`
              : 'Authentic Vedic Jyotish & Spiritual Guidance'}
          </h1>

          <p className="text-sm sm:text-base max-w-2xl" style={{ color: '#EADDF0' }}>
            {dashboard?.authenticated
              ? 'Your active Dasha, daily Panchang timings, birth chart outlook, and verified scholars in one serene sanctuary.'
              : 'Explore accurate Janma Kundli, Shodashavarga D1–D60 charts, Vimshottari Dasha timelines, daily Panchang, Personal Muhurat, and verified Vedic scholars.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <ChitiLinkButton href="/kundli" variant="primary" size="md">
              {chartSnap ? 'Open Full Kundli' : 'Generate Kundli & Dasha'}
            </ChitiLinkButton>
            <ChitiLinkButton href="/dasha" variant="secondary" size="md">
              Dasha Timeline
            </ChitiLinkButton>
            <ChitiLinkButton
              href="/kashi"
              variant="outline"
              size="md"
              style={{
                color: '#FFFFFF',
                borderColor: 'rgba(255, 231, 172, 0.72)',
                background: 'rgba(255, 255, 255, 0.12)',
              }}
            >
              Ask Kashi Sahayak
            </ChitiLinkButton>
          </div>
        </div>

        {/* Right Hero Anchor: Today's Live Panchang Date Card (Matches Reference Dashboard) */}
        <div
          className="lg:col-span-4 relative flex flex-col justify-between p-5 sm:p-6"
          style={{
            backgroundImage: 'url(/varanasi-ghats-hero.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(35, 16, 68, 0.72) 0%, rgba(28, 12, 46, 0.92) 100%)',
            }}
          />
          <div className="relative z-10 space-y-2">
            <div className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#FFE7AC' }}>
              Today&apos;s Panchang · {dashboard?.city || 'Varanasi'}
            </div>
            {today ? (
              <div
                className="p-3.5 rounded-xl space-y-1.5 text-xs"
                style={{
                  background: 'rgba(255, 255, 255, 0.10)',
                  border: '1px solid rgba(255, 231, 172, 0.3)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                <div className="text-sm font-bold" style={{ color: '#FFFFFF' }}>
                  {today.dayName} · {today.lunarMonth || ''} · {today.tithi?.paksha || ''}{' '}
                  {today.tithi?.name || ''}
                </div>
                <div style={{ color: '#EADDF0' }}>
                  Nakshatra: <strong>{today.nakshatra?.name || '—'}</strong> · Yoga:{' '}
                  <strong>{today.yoga?.name || '—'}</strong>
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <span style={{ color: '#A7F3D0' }}>
                    Abhijit:{' '}
                    {today.timings?.abhijitMuhurat
                      ? `${today.timings.abhijitMuhurat.start}–${today.timings.abhijitMuhurat.end}`
                      : 'None today'}
                  </span>
                  <span style={{ color: '#FECACA' }}>
                    Rahu Kaal:{' '}
                    {today.timings?.rahuKaal
                      ? `${today.timings.rahuKaal.start}–${today.timings.rahuKaal.end}`
                      : '—'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs" style={{ color: '#EADDF0' }}>
                Calculating daily ephemeris…
              </div>
            )}
          </div>

          <div className="relative z-10 pt-3 flex items-center justify-between text-xs">
            <Link href="/panchang" style={{ color: '#FFE7AC', textDecoration: 'underline' }}>
              View Full Panchang →
            </Link>
            <Link href="/muhurat" style={{ color: '#FFE7AC', textDecoration: 'underline' }}>
              Find Muhurat →
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <ChitiAlert
          variant="error"
          title="Dashboard Load Error"
          description={error}
          onDismiss={() => setError(null)}
        />
      )}

      {/* Family Birth Profile Pill Strip (When Signed In) */}
      {dashboard?.authenticated && (
        <ChitiCard variant="outlined" padding="sm">
          <ChitiCard.Body>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider mr-1" style={{ color: 'var(--color-text-secondary)' }}>
                  Family Profiles:
                </span>
                {profiles.length === 0 ? (
                  <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    No birth profiles saved yet.
                  </span>
                ) : (
                  profiles.map((p) => {
                    const active = p.id === selectedPersonId;
                    return (
                      <ChitiButton
                        key={p.id}
                        size="sm"
                        variant={active ? 'primary' : 'outline'}
                        onClick={() => handleSelectProfile(p.id)}
                      >
                        {p.displayName} ({p.relationType})
                      </ChitiButton>
                    );
                  })
                )}
              </div>
              <ChitiLinkButton href="/profiles" variant="secondary" size="sm">
                + Add / Manage Profiles
              </ChitiLinkButton>
            </div>
          </ChitiCard.Body>
        </ChitiCard>
      )}

      {/* Main Personalized Snapshot Row (Reference Cosmic Dashboard Grid) */}
      {loading && !dashboard ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ChitiSkeleton variant="rectangular" height={180} />
          <ChitiSkeleton variant="rectangular" height={180} />
          <ChitiSkeleton variant="rectangular" height={180} />
        </div>
      ) : chartSnap ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Card 1: Current Dasha & Active Period */}
          <div className="lg:col-span-4">
            <ChitiCard variant="outlined" padding="md" className="h-full">
              <ChitiCard.Header
                title="Current Vimshottari Dasha"
                description={chartSnap.currentDateRange}
                action={<ChitiBadge variant="info">Active Period</ChitiBadge>}
              />
              <ChitiCard.Body>
                <div className="space-y-3">
                  <div
                    className="text-xl font-bold"
                    style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-brand-primary)' }}
                  >
                    {chartSnap.currentMahadasha} / {chartSnap.currentAntardasha}
                  </div>
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    Lagna: <strong>{chartSnap.lagna}</strong> · Moon:{' '}
                    <strong>{chartSnap.moonSign}</strong> · Nakshatra:{' '}
                    <strong>{chartSnap.nakshatra}</strong>
                  </p>
                  <ChitiLinkButton href="/dasha" variant="secondary" size="sm">
                    View Full Dasha Timeline →
                  </ChitiLinkButton>
                </div>
              </ChitiCard.Body>
            </ChitiCard>
          </div>

          {/* Card 2: Mini Lagna Chart (D1) */}
          <div className="lg:col-span-4">
            <ChitiCard variant="outlined" padding="md" className="h-full">
              <ChitiCard.Header
                title="Your Lagna Chart (D1)"
                description={chartSnap.lagna}
              />
              <ChitiCard.Body>
                <div className="flex flex-col items-center gap-3">
                  <NorthIndianKundliSvg houses={chartSnap.d1Houses} title="" size={210} />
                  <ChitiLinkButton href="/kundli" variant="outline" size="sm">
                    Open Full Kundli &amp; D1–D60 →
                  </ChitiLinkButton>
                </div>
              </ChitiCard.Body>
            </ChitiCard>
          </div>

          {/* Card 3: Life Areas Strength Outlook */}
          <div className="lg:col-span-4">
            <ChitiCard variant="outlined" padding="md" className="h-full">
              <ChitiCard.Header
                title="Life Areas — Chart Strength"
                description="Computed from Shadbala & Ashtakavarga bindus"
              />
              <ChitiCard.Body>
                <div className="space-y-3">
                  {(chartSnap.lifeDimensions ?? []).map((dim: any) => (
                    <div key={dim.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                          {dim.title}
                        </span>
                        <span className="font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
                          {dim.score}%
                        </span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden"
                        style={{ background: 'var(--color-surface-2)' }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${dim.score}%`,
                            background: 'linear-gradient(90deg, #4B126D 0%, #9122AA 100%)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </ChitiCard.Body>
            </ChitiCard>
          </div>
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <ChitiStatCard
            label="Janma Kundli"
            value="D1 – D60"
            delta="Lahiri"
            trend="up"
            helperText="Canonical charts & PDF reports"
          />
          <ChitiStatCard
            label="Vimshottari Dasha"
            value="3-Tier"
            delta="120 Years"
            trend="up"
            helperText="Maha, Antar & Pratyantar"
          />
          <ChitiStatCard
            label="Personal Muhurat"
            value="Deterministic"
            delta="Panchang"
            trend="up"
            helperText="Auspicious timings & Yoga checks"
          />
          <ChitiStatCard
            label="Ashtakoota"
            value="36 Guna"
            delta="PDF Ready"
            trend="up"
            helperText="Nadi & Bhakoot checks"
          />
        </section>
      )}

      {/* Quick Actions Strip (Reference Dashboard Pattern) */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Header
          title="Quick Actions"
          description="Jump directly into deterministic Jyotish studios, sacred Darshan, or verified consultations."
        />
        <ChitiCard.Body>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { href: '/kashi', label: 'Ask Kashi', icon: Sparkles },
              { href: '/astrologers', label: 'Consult Scholar', icon: UserCheck },
              { href: '/kundli', label: 'Kundli PDF', icon: Compass },
              { href: '/dasha', label: 'Dasha Timeline', icon: Clock },
              { href: '/muhurat', label: 'Find Muhurat', icon: CalendarDays },
              { href: '/darshan', label: 'Live Darshan', icon: Flame },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="p-3 rounded-xl flex flex-col items-center justify-center gap-2 text-center text-xs font-semibold border transition-colors hover:opacity-90"
                  style={{
                    background: 'var(--color-surface-2)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-brand-primary)',
                    textDecoration: 'none',
                  }}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {/* Bottom 2-Column Row: Verified Scholars & Matchmaking / Bookings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="Verified Vedic Scholars"
            description={
              featuredAstrologers.length > 0
                ? `${featuredAstrologers.length} featured verified practitioner(s) ready for consultation.`
                : 'Browse identity-verified scholars for private video, audio, or chat guidance.'
            }
          />
          <ChitiCard.Body>
            {featuredAstrologers.length > 0 ? (
              <div className="space-y-2 text-xs">
                {featuredAstrologers.map((a) => (
                  <div
                    key={a.id}
                    className="p-2.5 rounded-lg flex items-center justify-between gap-2"
                    style={{
                      background: 'var(--color-surface-2)',
                      border: '1px solid var(--color-border-subtle)',
                    }}
                  >
                    <div>
                      <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                        {a.displayName}
                      </div>
                      <div style={{ color: 'var(--color-text-secondary)' }}>
                        {(a.expertise ?? []).slice(0, 2).join(', ')} · ₹{a.pricePerSession} /{' '}
                        {a.durationMinutes}m
                      </div>
                    </div>
                    <ChitiLinkButton href={`/astrologers/${a.id}`} variant="outline" size="sm">
                      Book
                    </ChitiLinkButton>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                Only Admin-approved practitioners with verified credentials appear for consultation.
              </p>
            )}
          </ChitiCard.Body>
          <ChitiCard.Footer>
            <div className="flex flex-wrap gap-2">
              <ChitiLinkButton href="/astrologers" variant="primary" size="sm">
                Browse All Astrologers
              </ChitiLinkButton>
              <ChitiLinkButton href="/bookings" variant="outline" size="sm">
                My Bookings
              </ChitiLinkButton>
            </div>
          </ChitiCard.Footer>
        </ChitiCard>

        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="Deterministic Calculation Guarantee"
            description="Every chart, Dasha period, Tithi ending time, Muhurat window, and Ashtakoota Guna score is computed by verified engines — never invented by AI."
          />
          <ChitiCard.Body>
            <div className="flex flex-wrap gap-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen size={14} style={{ color: 'var(--color-brand-primary)' }} />
                Canonical Granth Quotes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HeartHandshake size={14} style={{ color: 'var(--color-brand-primary)' }} />
                Ashtakoota 36-Guna Matchmaking
              </span>
            </div>
          </ChitiCard.Body>
          <ChitiCard.Footer>
            <div className="flex flex-wrap gap-2">
              <ChitiLinkButton href="/milan" variant="primary" size="sm">
                Kundli Milan (36 Guna)
              </ChitiLinkButton>
              <ChitiLinkButton href="/profiles" variant="secondary" size="sm">
                Birth Profiles
              </ChitiLinkButton>
            </div>
          </ChitiCard.Footer>
        </ChitiCard>
      </div>
    </div>
  );
}
