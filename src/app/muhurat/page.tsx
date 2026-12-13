'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiSelect,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { CityLookupField, type CityHit } from '@/components/jyotish/CityLookupField';
import { MUHURAT_EVENTS } from '@/lib/muhuratData';

const MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export default function MuhuratFinderPage() {
  const now = new Date();
  const [eventType, setEventType] = useState<string>('business');
  const [month, setMonth] = useState<string>(String(now.getMonth() + 1));
  const [year, setYear] = useState<string>(String(now.getFullYear()));
  const [cityName, setCityName] = useState('Varanasi, Uttar Pradesh');
  const [cityShort, setCityShort] = useState('Varanasi');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const findMuhurats = useCallback(
    async (overrides?: { eventType?: string; month?: string; year?: string; city?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/v2/jyotish/muhurat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventType: overrides?.eventType ?? eventType,
            month: Number(overrides?.month ?? month),
            year: Number(overrides?.year ?? year),
            city: overrides?.city ?? cityShort,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.error || 'Could not compute Muhurat windows.');
          return;
        }
        setResult(json);
      } catch {
        setError('Network error while searching Muhurat windows.');
      } finally {
        setLoading(false);
      }
    },
    [cityShort, eventType, month, year]
  );

  useEffect(() => {
    void findMuhurats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCitySelect = (city: CityHit) => {
    setCityName(`${city.name}, ${city.state}`);
    setCityShort(city.name);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Personal &amp; Event Muhurat Finder
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Discover auspicious dates and intraday windows backed by Tithi, Nakshatra, Yoga, and Rahu Kaal.
          </p>
        </div>

        <ChitiLinkButton href="/astrologers" variant="outline" size="sm">
          Verify Personal Tarabala with Scholar
        </ChitiLinkButton>
      </div>

      {/* Category Cards (Preserving V1 Muhurat Imagery with Uniform Card Heights) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-stretch">
        {MUHURAT_EVENTS.map((ev) => {
          const active = eventType === ev.id;
          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => {
                setEventType(ev.id);
                void findMuhurats({ eventType: ev.id });
              }}
              className="h-full rounded-xl overflow-hidden text-left border transition-all flex flex-col justify-between"
              style={{
                borderColor: active ? 'var(--color-brand-primary)' : 'var(--color-border-subtle)',
                borderWidth: active ? '2px' : '1px',
                background: 'var(--color-surface-1)',
              }}
            >
              <img src={ev.image} alt={ev.title} className="w-full h-24 object-cover shrink-0" />
              <div className="p-2.5 flex-1 flex flex-col justify-between gap-1 w-full">
                <div
                  className="text-xs font-semibold leading-snug line-clamp-2"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  {ev.title}
                </div>
                <div
                  className="text-[11px] leading-tight line-clamp-2"
                  style={{ color: 'var(--color-text-secondary)' }}
                >
                  {ev.nature}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void findMuhurats();
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            <div className="lg:col-span-4">
              <ChitiSelect
                label="Event Category"
                value={eventType}
                onChange={setEventType}
                options={MUHURAT_EVENTS.map((e) => ({ value: e.id, label: e.title }))}
              />
            </div>
            <div className="lg:col-span-2">
              <ChitiSelect label="Month" value={month} onChange={setMonth} options={MONTH_OPTIONS} />
            </div>
            <div className="lg:col-span-1">
              <ChitiSelect
                label="Year"
                value={year}
                onChange={setYear}
                options={[
                  { value: '2026', label: '2026' },
                  { value: '2027', label: '2027' },
                ]}
              />
            </div>
            <div className="lg:col-span-3">
              <CityLookupField
                label="City"
                value={cityName}
                onValueChange={setCityName}
                onSelectCity={handleCitySelect}
              />
            </div>
            <div className="lg:col-span-2">
              <ChitiButton type="submit" variant="primary" size="md" loading={loading} className="w-full">
                Find Muhurat
              </ChitiButton>
            </div>
          </form>
        </ChitiCard.Body>
      </ChitiCard>

      {error && <ChitiAlert variant="error" title="Muhurat Error" description={error} />}

      {result?.methodologyNote && (
        <ChitiAlert variant="info" title="Panchang Selection Basis" description={result.methodologyNote} />
      )}

      {loading && !result ? (
        <ChitiSkeleton variant="rectangular" height={220} />
      ) : (result?.windows ?? []).length === 0 ? (
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="No high-score Muhurats in selected month"
            description="Try the adjacent month or consult an approved Vedic scholar for custom Lagna Shuddhi timing."
          />
        </ChitiCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(result?.windows ?? []).map((w: any) => (
            <ChitiCard key={w.dateString} variant="outlined" padding="md">
              <ChitiCard.Header
                title={`${w.dateString} (${w.dayName})`}
                description={`${w.lunarMonth} · ${w.tithiLabel} · ${w.nakshatraName}`}
                action={<ChitiBadge variant="success">Score {w.score}/100</ChitiBadge>}
              />
              <ChitiCard.Body>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
                    <Clock size={14} />
                    <span>Best Window: {w.bestWindow}</span>
                  </div>
                  <div style={{ color: 'var(--color-status-error)' }}>
                    Avoid Rahu Kaal: {w.rahuKaal}
                  </div>
                  <ul className="space-y-1 pt-1">
                    {w.reasons.map((r: string) => (
                      <li key={r} className="flex items-center gap-1.5" style={{ color: 'var(--color-text-secondary)' }}>
                        <CheckCircle2 size={12} style={{ color: 'var(--color-status-success)' }} />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ChitiCard.Body>
              <ChitiCard.Footer>
                <div className="flex items-center justify-between w-full text-xs">
                  <span className="inline-flex items-center gap-1" style={{ color: 'var(--color-text-secondary)' }}>
                    <CalendarDays size={13} />
                    {result.city}
                  </span>
                  <ChitiLinkButton href="/astrologers" variant="outline" size="sm">
                    Confirm Personal Chart →
                  </ChitiLinkButton>
                </div>
              </ChitiCard.Footer>
            </ChitiCard>
          ))}
        </div>
      )}
    </div>
  );
}
