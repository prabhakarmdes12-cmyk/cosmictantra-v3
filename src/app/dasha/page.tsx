'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSelect,
  ChitiSkeleton,
  ChitiStatCard,
  ChitiTabs,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { CityLookupField, type CityHit } from '@/components/jyotish/CityLookupField';
import {
  fetchAuthenticatedProfiles,
  readStoredBirthProfile,
  saveStoredBirthProfile,
} from '@/lib/jyotish/birthMemory';

const ZOOM_OPTIONS = [
  { value: '10_YEARS', label: 'Next 10 Years' },
  { value: 'LIFE', label: 'Full 120-Year Life' },
  { value: 'YEAR', label: 'Current Year Focus' },
];

const PLANET_TRADITIONAL_REMEDIES: Record<string, string[]> = {
  Sun: ['Surya Arghya after sunrise', 'Recite Aditya Hridaya Stotra on Sundays'],
  Moon: ['Monday Shiva Abhishek with milk or water', 'Chant "Om Som Somaya Namah" (108x)'],
  Mars: ['Hanuman Chalisa recitation on Tuesdays', 'Serve red lentils or charitable food'],
  Mercury: ['Vishnu Sahasranama recitation on Wednesdays', 'Feed green fodder to cows when possible'],
  Jupiter: ['Guru mantra ("Om Brihaspataye Namah") on Thursdays', 'Support teachers or students'],
  Venus: ['Friday Shri Suktam or Mahalakshmi prayers', 'Cultivate harmony and clean surroundings'],
  Saturn: ['Shani mantra ("Om Sham Shanicharaya Namah") on Saturdays', 'Light sesame oil diya / help elderly'],
  Rahu: ['Meditation and Durga Chalisa', 'Avoid impulsive decisions during dusk'],
  Ketu: ['Ganesha Atharvashirsha recitation', 'Quiet mindfulness and charitable service'],
};

export default function DashaTimelinePage() {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [name, setName] = useState('Seeker');
  const [birthDate, setBirthDate] = useState('1994-08-30');
  const [birthTime, setBirthTime] = useState('06:45');
  const [locationName, setLocationName] = useState('Varanasi, Uttar Pradesh');
  const [coords, setCoords] = useState({ lat: 25.3176, lng: 82.9739, tz: 5.5, timezoneId: 'Asia/Kolkata' as string | undefined });
  const [zoom, setZoom] = useState('10_YEARS');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  const computeTimeline = useCallback(
    async (overrides?: {
      personId?: string;
      name?: string;
      birthDate?: string;
      birthTime?: string;
      locationName?: string;
      lat?: number;
      lng?: number;
      tz?: number;
      timezoneId?: string;
      zoom?: string;
    }) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/v2/jyotish/timeline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            personId: overrides?.personId !== undefined ? overrides.personId : selectedPersonId || undefined,
            name: overrides?.name ?? name,
            birthDate: overrides?.birthDate ?? birthDate,
            birthTime: overrides?.birthTime ?? birthTime,
            latitude: overrides?.lat ?? coords.lat,
            longitude: overrides?.lng ?? coords.lng,
            timezone: overrides?.tz ?? coords.tz,
            timezoneId: overrides?.timezoneId ?? coords.timezoneId,
            locationName: overrides?.locationName ?? locationName,
            zoom: overrides?.zoom ?? zoom,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.message || 'Could not compute Dasha timeline.');
          return;
        }
        setData(json);
        if (!overrides?.personId) {
          saveStoredBirthProfile({
            name: overrides?.name ?? name,
            birthDate: overrides?.birthDate ?? birthDate,
            birthTime: overrides?.birthTime ?? birthTime,
            locationName: overrides?.locationName ?? locationName,
            latitude: overrides?.lat ?? coords.lat,
            longitude: overrides?.lng ?? coords.lng,
            timezone: overrides?.tz ?? coords.tz,
            timezoneId: overrides?.timezoneId ?? coords.timezoneId,
          });
        }
      } catch {
        setError('Network error while computing Dasha & timeline.');
      } finally {
        setLoading(false);
      }
    },
    [birthDate, birthTime, coords, locationName, name, selectedPersonId, zoom]
  );

  useEffect(() => {
    fetchAuthenticatedProfiles()
      .then(({ profiles: loaded }) => {
        if (loaded.length) {
          setProfiles(loaded);
          const first = loaded[0];
          if (first.birthDate) {
            setSelectedPersonId(first.id);
            setName(first.displayName);
            setBirthDate(first.birthDate);
            if (first.birthTime) setBirthTime(first.birthTime);
            if (first.birthPlace) setLocationName(first.birthPlace);
            void computeTimeline({ personId: first.id });
            return;
          }
        }
        const stored = readStoredBirthProfile();
        if (stored) {
          setName(stored.name);
          setBirthDate(stored.birthDate);
          setBirthTime(stored.birthTime);
          setLocationName(stored.locationName);
          setCoords({ lat: stored.latitude, lng: stored.longitude, tz: stored.timezone, timezoneId: stored.timezoneId });
          void computeTimeline({
            name: stored.name,
            birthDate: stored.birthDate,
            birthTime: stored.birthTime,
            locationName: stored.locationName,
            lat: stored.latitude,
            lng: stored.longitude,
            tz: stored.timezone,
            timezoneId: stored.timezoneId,
          });
          return;
        }
        void computeTimeline();
      })
      .catch(() => {
        void computeTimeline();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCitySelect = (city: CityHit) => {
    setLocationName(`${city.name}, ${city.state}`);
    setCoords({ lat: city.lat, lng: city.lng, tz: city.tz ?? 5.5, timezoneId: city.timezoneId });
  };

  const handleProfileChange = (id: string) => {
    setSelectedPersonId(id);
    const p = profiles.find((prof) => prof.id === id);
    if (!p) return;
    setName(p.displayName);
    if (p.birthDate) setBirthDate(p.birthDate);
    if (p.birthTime) setBirthTime(p.birthTime);
    if (p.birthPlace) setLocationName(p.birthPlace);
    void computeTimeline({
      personId: p.id,
      name: p.displayName,
      birthDate: p.birthDate || birthDate,
      birthTime: p.birthTime || birthTime,
      locationName: p.birthPlace || locationName,
      lat: p.birthLat ?? coords.lat,
      lng: p.birthLon ?? coords.lng,
    });
  };

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const dasha = data?.dasha;
  const events: any[] = data?.timeline?.events ?? [];
  const lifeDims: any[] = data?.lifeDimensions ?? [];
  const mdLord = dasha?.currentMahadasha ?? 'Jupiter';
  const adLord = dasha?.currentAntardasha ?? 'Saturn';
  const remedies = [
    ...(PLANET_TRADITIONAL_REMEDIES[mdLord] ?? []),
    ...(adLord !== mdLord ? PLANET_TRADITIONAL_REMEDIES[adLord] ?? [] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Dasha &amp; Life Timeline
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Navigate 3-tier Vimshottari Dasha periods, Sade Sati phases, and Shadbala focus areas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ChitiLinkButton href="/kundli" variant="outline" size="sm">
            View Full Kundli Charts
          </ChitiLinkButton>
          <ChitiLinkButton href="/astrologers" variant="primary" size="sm">
            Discuss Dasha with Scholar
          </ChitiLinkButton>
        </div>
      </div>

      {error && (
        <ChitiAlert variant="error" title="Timeline Issue" description={error} onDismiss={() => setError(null)} />
      )}

      {/* Profile / Birth Form */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void computeTimeline({ personId: '' });
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            {profiles.length > 0 && (
              <div className="lg:col-span-2">
                <ChitiSelect
                  label="Family Profile"
                  value={selectedPersonId}
                  onChange={handleProfileChange}
                  options={profiles.map((p) => ({ value: p.id, label: p.displayName }))}
                />
              </div>
            )}
            <div className="lg:col-span-2">
              <ChitiInput label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="lg:col-span-2">
              <ChitiInput
                label="Birth Date"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                required
              />
            </div>
            <div className="lg:col-span-2">
              <ChitiInput
                label="Birth Time"
                type="time"
                value={birthTime}
                onChange={(e) => setBirthTime(e.target.value)}
                required
              />
            </div>
            <div className="lg:col-span-4">
              <CityLookupField
                label="Birth City"
                value={locationName}
                onValueChange={setLocationName}
                onSelectCity={handleCitySelect}
              />
            </div>
            <div className="lg:col-span-2">
              <ChitiSelect
                label="Horizon"
                value={zoom}
                onChange={(val) => {
                  setZoom(val);
                  void computeTimeline({ zoom: val });
                }}
                options={ZOOM_OPTIONS}
              />
            </div>
            <div className="lg:col-span-12 flex justify-end">
              <ChitiButton type="submit" variant="primary" size="md" loading={loading}>
                Update Timeline
              </ChitiButton>
            </div>
          </form>
        </ChitiCard.Body>
      </ChitiCard>

      {loading && !data ? (
        <ChitiSkeleton variant="rectangular" height={260} />
      ) : data ? (
        <>
          {/* Current Dasha Highlight Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <ChitiStatCard
              label="Active Mahadasha"
              value={dasha.currentMahadasha}
              helperText={`Birth Balance: ${dasha.startingBalance}`}
            />
            <ChitiStatCard
              label="Active Antardasha"
              value={`${dasha.currentMahadasha} / ${dasha.currentAntardasha}`}
              helperText={dasha.currentDateRange}
            />
            <ChitiStatCard
              label="Sade Sati Status"
              value={data.sadeSati?.isActive ? data.sadeSati.phase : 'Not Active'}
              helperText={data.sadeSati?.description || 'Computed vs natal Moon'}
            />
          </div>

          <ChitiTabs defaultValue="timeline" variant="segmented">
            <ChitiTabs.List aria-label="Dasha Views">
              <ChitiTabs.Tab value="timeline">Timeline &amp; Periods ({events.length})</ChitiTabs.Tab>
              <ChitiTabs.Tab value="focus">Key Focus Areas ({lifeDims.length})</ChitiTabs.Tab>
              <ChitiTabs.Tab value="remedies">Guidance &amp; Bookmarks ({bookmarkedIds.length})</ChitiTabs.Tab>
            </ChitiTabs.List>

            <ChitiTabs.Panel value="timeline">
              <div className="space-y-3 pt-4">
                {events.map((ev) => {
                  const isSaved = bookmarkedIds.includes(ev.id);
                  return (
                    <ChitiCard key={ev.id} variant="outlined" padding="sm">
                      <ChitiCard.Body>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Clock size={14} style={{ color: 'var(--color-brand-primary)' }} />
                              <span className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                                {ev.title}
                              </span>
                              <ChitiBadge variant={ev.category === 'DASHA_MAHADASHA' ? 'brand' : 'info'}>
                                {ev.subtitle}
                              </ChitiBadge>
                            </div>
                            <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                              {ev.startDate} → {ev.endDate} · {ev.description}
                            </div>
                          </div>
                          <ChitiButton
                            size="sm"
                            variant={isSaved ? 'primary' : 'outline'}
                            onClick={() => toggleBookmark(ev.id)}
                          >
                            <Bookmark size={14} className="mr-1" />
                            {isSaved ? 'Saved' : 'Save Insight'}
                          </ChitiButton>
                        </div>
                      </ChitiCard.Body>
                    </ChitiCard>
                  );
                })}
              </div>
            </ChitiTabs.Panel>

            <ChitiTabs.Panel value="focus">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                {lifeDims.map((dim) => (
                  <ChitiCard key={dim.id} variant="outlined" padding="md">
                    <ChitiCard.Header
                      title={`${dim.titleEn} (${dim.score}%)`}
                      description={`${dim.grahaSignificator} · ${dim.bhavaSignificator}`}
                      action={<ChitiBadge variant="info">{dim.levelEn}</ChitiBadge>}
                    />
                    <ChitiCard.Body>
                      <div className="space-y-2 text-xs">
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
                        <p style={{ color: 'var(--color-text-secondary)' }}>{dim.insightEn}</p>
                      </div>
                    </ChitiCard.Body>
                  </ChitiCard>
                ))}
              </div>
            </ChitiTabs.Panel>

            <ChitiTabs.Panel value="remedies">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Header
                    title={`Traditional Practices (${mdLord} / ${adLord})`}
                    description="Grounded spiritual discipline aligned to your current Dasha lords."
                  />
                  <ChitiCard.Body>
                    <ul className="space-y-2 text-xs">
                      {remedies.map((r) => (
                        <li key={r} className="flex items-start gap-2" style={{ color: 'var(--color-text-primary)' }}>
                          <CheckCircle2 size={14} className="shrink-0 mt-0.5" style={{ color: 'var(--color-status-success)' }} />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-4 mt-4 border-t flex flex-wrap gap-2" style={{ borderColor: 'var(--color-border-subtle)' }}>
                      <ChitiLinkButton href="/aarti-stotra?item=navagraha-stotram" variant="secondary" size="sm">
                        Recite Shri Navagraha Stotram →
                      </ChitiLinkButton>
                      <ChitiLinkButton href="/granth/bhagavad-gita/read" variant="outline" size="sm">
                        Read Bhagavad Gita
                      </ChitiLinkButton>
                    </div>
                  </ChitiCard.Body>
                </ChitiCard>

                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Header
                    title="Saved Timeline Insights"
                    description="Bookmark any planetary phase from the Timeline tab to review with a scholar."
                  />
                  <ChitiCard.Body>
                    {bookmarkedIds.length === 0 ? (
                      <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                        No saved insights yet. Tap &quot;Save Insight&quot; on any period.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {events
                          .filter((ev) => bookmarkedIds.includes(ev.id))
                          .map((ev) => (
                            <div
                              key={ev.id}
                              className="p-2.5 rounded-lg flex items-center justify-between gap-2"
                              style={{ background: 'var(--color-surface-2)' }}
                            >
                              <span>
                                <Sparkles size={12} className="inline mr-1" />
                                <strong>{ev.title}</strong> ({ev.startDate} → {ev.endDate})
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </ChitiCard.Body>
                </ChitiCard>
              </div>
            </ChitiTabs.Panel>
          </ChitiTabs>
        </>
      ) : null}
    </div>
  );
}
