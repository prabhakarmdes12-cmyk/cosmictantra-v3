'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, Sparkles } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiSkeleton,
  ChitiStatCard,
  ChitiTabs,
} from '@chiti/ui';
import { CityLookupField, type CityHit } from '@/components/jyotish/CityLookupField';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { getCivilDateParts } from '@/lib/time/civilTime';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FESTIVAL_FILTERS = ['ALL', 'Major Festival', 'Vrat', 'Jayanti', 'Panchang Event'] as const;

export default function PanchangPage() {
  const initialToday = getCivilDateParts(new Date(), 'Asia/Kolkata');
  const [year, setYear] = useState(initialToday.year);
  const [month, setMonth] = useState(initialToday.month); // 1-12
  const [selectedDayNum, setSelectedDayNum] = useState<number>(initialToday.day);
  const [cityName, setCityName] = useState('Varanasi, Uttar Pradesh');
  const [selectedCityName, setSelectedCityName] = useState('Varanasi, Uttar Pradesh');
  const [lat, setLat] = useState(25.3176);
  const [lng, setLng] = useState(82.9739);
  const [tz, setTz] = useState(5.5);
  const [timezoneId, setTimezoneId] = useState<string | undefined>('Asia/Kolkata');
  const [bilingual, setBilingual] = useState(true);
  const [activeTab, setActiveTab] = useState('calendar');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [festivalFilter, setFestivalFilter] = useState<(typeof FESTIVAL_FILTERS)[number]>('ALL');

  const fetchPanchang = useCallback(
    async (y: number, m: number, d: number | null, coords?: { lat: number; lng: number; tz: number; timezoneId?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const useLat = coords?.lat ?? lat;
        const useLng = coords?.lng ?? lng;
        const useTz = coords?.tz ?? tz;
        const useTimezoneId = coords?.timezoneId ?? timezoneId;
        const params = new URLSearchParams({
          city: selectedCityName,
          year: String(y),
          month: String(m),
          lat: String(useLat),
          lng: String(useLng),
          tz: String(useTz),
        });
        if (useTimezoneId) params.set('timezoneId', useTimezoneId);
        if (d) params.set('day', String(d));

        const res = await fetch(`/api/v2/jyotish/panchang?${params.toString()}`, { cache: 'no-store' });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.message || 'Unable to compute Panchang.');
          return;
        }
        setData(json);
        if (json.selectedDay?.dayNumber) {
          setSelectedDayNum(json.selectedDay.dayNumber);
        }
      } catch {
        setError('Network error while loading Panchang.');
      } finally {
        setLoading(false);
      }
    },
    [lat, lng, tz, timezoneId, selectedCityName]
  );

  useEffect(() => {
    void fetchPanchang(year, month, selectedDayNum);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month, lat, lng, tz, timezoneId, selectedCityName]);

  const handlePrevMonth = () => {
    const prev = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
    setYear(prev.y);
    setMonth(prev.m);
    setSelectedDayNum(1);
  };

  const handleNextMonth = () => {
    const next = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
    setYear(next.y);
    setMonth(next.m);
    setSelectedDayNum(1);
  };

  const handleJumpToday = () => {
    const nowParts = getCivilDateParts(new Date(), timezoneId ?? tz);
    setYear(nowParts.year);
    setMonth(nowParts.month);
    setSelectedDayNum(nowParts.day);
    void fetchPanchang(nowParts.year, nowParts.month, nowParts.day);
  };

  const handleStepDay = (delta: -1 | 1) => {
    const daysInCurrent = data?.days?.length ?? 30;
    const candidate = selectedDayNum + delta;
    if (candidate >= 1 && candidate <= daysInCurrent) {
      setSelectedDayNum(candidate);
      return;
    }
    if (delta === -1) {
      const prev = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
      const lastDayPrev = new Date(Date.UTC(prev.y, prev.m, 0)).getUTCDate();
      setYear(prev.y);
      setMonth(prev.m);
      setSelectedDayNum(lastDayPrev);
    } else {
      const next = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
      setYear(next.y);
      setMonth(next.m);
      setSelectedDayNum(1);
    }
  };

  const handleCitySelect = (city: CityHit) => {
    setCityName(`${city.name}, ${city.state}`);
    setSelectedCityName(`${city.name}, ${city.state}`);
    setLat(city.lat);
    setLng(city.lng);
    setTz(city.tz ?? 5.5);
    setTimezoneId(city.timezoneId);
  };

  const days: any[] = data?.days ?? [];
  const activeDay = days.find((d) => d.dayNumber === selectedDayNum) ?? data?.selectedDay;

  const monthlyFestivals = useMemo(() => {
    const list: Array<{ day: any; festival: any }> = [];
    for (const d of days) {
      for (const f of d.festivals ?? []) {
        if (festivalFilter === 'ALL' || f.type === festivalFilter) {
          list.push({ day: d, festival: f });
        }
      }
    }
    return list;
  }, [days, festivalFilter]);

  const rawAyana = String(data?.ayana ?? '');
  const ayanaShort = rawAyana.split('(')[0]?.trim() || rawAyana;
  const ayanaParenMatch = /\(([^)]+)\)/.exec(rawAyana);
  const ayanaHelper = [ayanaParenMatch?.[1], data?.ayanaHi].filter(Boolean).join(' · ');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--ct-gold-accent)' }}>
            {bilingual ? 'मासिक वैदिक पञ्चाङ्ग कैलेण्डर · Drik Ganita' : 'Drik Ganita Wall Panchang'}
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Drik Panchang &amp; Hindu Festival Calendar
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Sunrise-anchored Tithi, Nakshatra, Chandra Rasi transits, Shubh Muhurat, and illustrated Vrat guidance.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-72">
            <CityLookupField
              label="Location"
              value={cityName}
              onValueChange={setCityName}
              onSelectCity={handleCitySelect}
            />
          </div>
          <ChitiButton
            type="button"
            variant={bilingual ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setBilingual((b) => !b)}
          >
            {bilingual ? 'हिन्दी + EN' : 'English Only'}
          </ChitiButton>
        </div>
      </div>

      {error && <ChitiAlert variant="error" title="Panchang Error" description={error} />}

      {data && (
        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="min-w-0 [&_p]:break-words">
            <ChitiStatCard
              label="Month & Maas"
              value={`${data.monthName} ${data.year}`}
              helperText={`${data.lunarMonthHi} (${data.lunarMonth})`}
            />
          </div>
          <div className="min-w-0 [&_p]:break-words">
            <ChitiStatCard
              label="Vikram Samvat"
              value={String(data.vikramSamvat)}
              helperText={`Shaka ${data.shakaSamvat} · ${data.ritu}`}
            />
          </div>
          <div className="min-w-0 [&_p]:break-words">
            <ChitiStatCard
              label="Ayana"
              value={ayanaShort}
              helperText={ayanaHelper || data.ayanaHi}
            />
          </div>
          <div className="min-w-0 [&_p]:break-words">
            <ChitiStatCard
              label="Festivals & Vrats"
              value={String(monthlyFestivals.length)}
              delta={`${data.summary?.powerDaysCount ?? 0} Siddhi days`}
              trend="up"
              helperText="Curated monthly observances"
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <ChitiButton variant="secondary" size="sm" onClick={handlePrevMonth}>
            Prev Month
          </ChitiButton>
          <span className="text-sm font-semibold px-2" style={{ color: 'var(--color-text-primary)' }}>
            {data
              ? `${data.monthName}${bilingual && data.monthNameHi ? ` (${data.monthNameHi})` : ''} ${data.year}`
              : `${year}-${String(month).padStart(2, '0')}`}
          </span>
          <ChitiButton variant="secondary" size="sm" onClick={handleNextMonth}>
            Next Month
          </ChitiButton>
          <ChitiButton variant="ghost" size="sm" onClick={handleJumpToday}>
            <CalendarDays size={14} className="mr-1" />
            Today
          </ChitiButton>
        </div>

        <div className="flex items-center gap-2">
          <ChitiButton variant="outline" size="sm" onClick={() => handleStepDay(-1)}>
            Previous Day
          </ChitiButton>
          <ChitiButton variant="outline" size="sm" onClick={() => handleStepDay(1)}>
            Next Day
          </ChitiButton>
        </div>
      </div>

      {loading && !data ? (
        <ChitiSkeleton variant="rectangular" height={340} />
      ) : data ? (
        <ChitiTabs value={activeTab} onValueChange={setActiveTab} variant="segmented">
          <ChitiTabs.List aria-label="Panchang Views">
            <ChitiTabs.Tab value="calendar">Monthly Grid &amp; Daily Panchang</ChitiTabs.Tab>
            <ChitiTabs.Tab value="festivals">
              Festivals &amp; Vrats ({monthlyFestivals.length})
            </ChitiTabs.Tab>
          </ChitiTabs.List>

          <ChitiTabs.Panel value="calendar">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">
              <div className="lg:col-span-7">
                <ChitiCard variant="outlined" padding="sm">
                  <ChitiCard.Body>
                    <div
                      className="grid grid-cols-7 gap-1 text-center text-xs font-semibold pb-2"
                      style={{ color: 'var(--color-text-secondary)' }}
                    >
                      {WEEKDAYS.map((w) => (
                        <div key={w}>{w}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                      {Array.from({ length: data.firstDayOfWeek ?? 0 }).map((_, idx) => (
                        <div key={`pad-${idx}`} className="min-h-14 sm:min-h-24" />
                      ))}
                      {days.map((d) => {
                        const isSelected = d.dayNumber === activeDay?.dayNumber;
                        const hasFestival = (d.festivals?.length ?? 0) > 0;
                        const artwork = d.artwork;
                        return (
                          <button
                            key={d.dateString}
                            type="button"
                            onClick={() => setSelectedDayNum(d.dayNumber)}
                            aria-pressed={isSelected}
                            className="min-h-14 sm:min-h-28 p-1 sm:p-1.5 rounded-lg text-left flex flex-col justify-between transition-colors overflow-hidden"
                            style={{
                              border: isSelected
                                ? '2px solid var(--color-brand-primary)'
                                : hasFestival
                                  ? '1px solid rgba(212, 175, 55, 0.55)'
                                  : '1px solid var(--color-border-subtle)',
                              background: isSelected
                                ? 'color-mix(in srgb, var(--color-brand-primary) 11%, var(--color-surface-1))'
                                : hasFestival
                                  ? 'color-mix(in srgb, #D4AF37 7%, var(--color-surface-1))'
                                  : 'var(--color-surface-1)',
                            }}
                          >
                            <div className="flex items-center justify-between w-full gap-0.5">
                              <span
                                className="text-xs font-bold leading-none"
                                style={{
                                  color: d.isSunday
                                    ? 'var(--color-status-error)'
                                    : 'var(--color-text-primary)',
                                }}
                              >
                                {d.dayNumber}
                              </span>
                              <div className="flex items-center gap-0.5">
                                {d.chandraRasi?.symbol && (
                                  <span
                                    className="hidden sm:inline text-[10px]"
                                    title={`${d.chandraRasi.name} (${d.chandraRasi.nameHi})`}
                                    style={{ color: 'var(--color-text-secondary)' }}
                                  >
                                    {d.chandraRasi.symbol}
                                  </span>
                                )}
                                <span className="text-[11px] sm:text-xs" aria-hidden="true">
                                  {d.moonPhase?.icon}
                                </span>
                              </div>
                            </div>

                            {artwork?.srcThumb && (
                              <div className="hidden sm:block w-full h-9 rounded overflow-hidden my-1 bg-black/5">
                                <img
                                  src={artwork.srcThumb}
                                  alt={artwork.label || d.tithi?.name || 'Daily Panchang artwork'}
                                  className="w-full h-full object-cover"
                                  loading="lazy"
                                />
                              </div>
                            )}

                            {/* Compact indicator on narrow mobile so labels never wrap into illegible fragments */}
                            <div className="sm:hidden flex items-center justify-between w-full mt-1">
                              <span
                                className="text-[9px] font-medium truncate"
                                style={{ color: 'var(--color-text-secondary)' }}
                              >
                                {d.tithi?.index ? `T${d.tithi.index}` : ''}
                              </span>
                              {hasFestival && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ background: 'var(--color-brand-primary)' }}
                                  aria-label={d.festivals[0].name}
                                />
                              )}
                            </div>

                            {/* Full bilingual labels on sm+ screens */}
                            <div className="hidden sm:block space-y-0.5 w-full min-w-0">
                              <div
                                className="text-[10px] leading-tight truncate"
                                style={{ color: 'var(--color-text-secondary)' }}
                                title={bilingual && d.tithi?.nameHi ? d.tithi.nameHi : d.tithi?.name}
                              >
                                {bilingual && d.tithi?.nameHi ? d.tithi.nameHi : d.tithi?.name}
                              </div>
                              {hasFestival && (
                                <div
                                  className="text-[10px] font-semibold leading-tight truncate"
                                  style={{ color: 'var(--color-brand-primary)' }}
                                  title={d.festivals[0].name}
                                >
                                  {bilingual && d.festivals[0].nameHi
                                    ? d.festivals[0].nameHi
                                    : d.festivals[0].name}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </ChitiCard.Body>
                </ChitiCard>
              </div>

              <div className="lg:col-span-5">
                {activeDay && (
                  <ChitiCard variant="elevated" padding="md">
                    {activeDay.artwork?.src && (
                      <div
                        className="mb-4 rounded-xl overflow-hidden relative border"
                        style={{ borderColor: 'var(--color-border-subtle)' }}
                      >
                        <img
                          src={activeDay.artwork.src}
                          alt={activeDay.artwork.label || activeDay.tithi?.name || 'Daily Artwork'}
                          className="w-full h-40 object-cover"
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          style={{
                            background: 'linear-gradient(180deg, transparent 0%, rgba(23, 8, 38, 0.88) 100%)',
                            color: '#FFFFFF',
                          }}
                        >
                          <span className="font-semibold truncate">
                            {bilingual && activeDay.artwork.labelHi
                              ? `${activeDay.artwork.labelHi} · ${activeDay.artwork.label}`
                              : activeDay.artwork.label}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/15 shrink-0">
                            {activeDay.artwork.isFestivalDay ? 'Festival Edition' : 'Tithi Symbol'}
                          </span>
                        </div>
                      </div>
                    )}

                    <ChitiCard.Header
                      title={`${activeDay.dateString} · ${activeDay.dayName} (${activeDay.dayNameHi})`}
                      description={`${activeDay.lunarMonthHi || data.lunarMonthHi} · ${activeDay.tithi?.paksha}`}
                      action={<span className="text-2xl">{activeDay.moonPhase?.icon}</span>}
                    />
                    <ChitiCard.Body>
                      <div className="space-y-4 text-sm">
                        <div className="flex flex-wrap gap-2">
                          {(activeDay.shubhYogas ?? []).map((y: any) => (
                            <ChitiBadge key={y.type} variant="success">
                              {y.name}
                            </ChitiBadge>
                          ))}
                          {activeDay.isPanchak && <ChitiBadge variant="warning">Panchak</ChitiBadge>}
                          {activeDay.isBhadra && <ChitiBadge variant="warning">Bhadra (Vishti)</ChitiBadge>}
                        </div>

                        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                          <div>
                            <dt style={{ color: 'var(--color-text-secondary)' }}>Tithi</dt>
                            <dd className="font-semibold">
                              {activeDay.tithi?.name}
                              {bilingual && activeDay.tithi?.nameHi ? ` (${activeDay.tithi.nameHi})` : ''}
                              {activeDay.tithi?.endTime ? ` · upto ${activeDay.tithi.endTime}` : ''}
                            </dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--color-text-secondary)' }}>Nakshatra</dt>
                            <dd className="font-semibold">
                              {activeDay.nakshatra?.name} (P{activeDay.nakshatra?.pada ?? 1})
                              {activeDay.nakshatra?.endTime ? ` · upto ${activeDay.nakshatra.endTime}` : ''}
                            </dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--color-text-secondary)' }}>Yoga / Karana</dt>
                            <dd className="font-semibold">
                              {activeDay.yoga?.name} / {activeDay.karana?.name}
                            </dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--color-text-secondary)' }}>Chandra Rasi</dt>
                            <dd className="font-semibold">
                              {activeDay.chandraRasi?.symbol} {activeDay.chandraRasi?.nameHi} ({activeDay.chandraRasi?.name})
                            </dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--color-text-secondary)' }}>Sunrise / Sunset</dt>
                            <dd className="font-semibold">
                              {activeDay.timings?.sunrise} – {activeDay.timings?.sunset}
                            </dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--color-text-secondary)' }}>Rahu Kaal</dt>
                            <dd className="font-semibold" style={{ color: 'var(--color-status-warning)' }}>
                              {activeDay.timings?.rahuKaal?.start} – {activeDay.timings?.rahuKaal?.end}
                            </dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--color-text-secondary)' }}>Abhijit Muhurat</dt>
                            <dd className="font-semibold" style={{ color: 'var(--color-status-success)' }}>
                              {activeDay.timings?.abhijitMuhurat
                                ? `${activeDay.timings.abhijitMuhurat.start} – ${activeDay.timings.abhijitMuhurat.end}`
                                : 'None (Wednesday)'}
                            </dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--color-text-secondary)' }}>Brahma Muhurat</dt>
                            <dd className="font-semibold">
                              {activeDay.timings?.brahmaMuhurat?.start} – {activeDay.timings?.brahmaMuhurat?.end}
                            </dd>
                          </div>
                        </dl>

                        {(activeDay.festivals?.length ?? 0) > 0 && (
                          <div
                            className="p-3 rounded-lg space-y-2"
                            style={{
                              background: 'var(--color-surface-2)',
                              border: '1px solid var(--color-border-subtle)',
                            }}
                          >
                            <div
                              className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                              style={{ color: 'var(--color-brand-primary)' }}
                            >
                              <Sparkles size={13} />
                              <span>Observances &amp; Puja Vidhi</span>
                            </div>
                            {activeDay.festivals.map((f: any) => (
                              <div key={f.name} className="text-xs font-semibold">
                                {f.name} ({f.nameHi}) —{' '}
                                <span style={{ color: 'var(--color-text-secondary)' }}>{f.type}</span>
                              </div>
                            ))}
                            {activeDay.significanceHi && (
                              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                                {activeDay.significanceHi}
                              </p>
                            )}
                            {(activeDay.pujaVidhi?.length ?? 0) > 0 && (
                              <ol
                                className="list-decimal pl-4 space-y-1 text-xs"
                                style={{ color: 'var(--color-text-secondary)' }}
                              >
                                {activeDay.pujaVidhi.slice(0, 4).map((step: string, idx: number) => (
                                  <li key={idx}>{step}</li>
                                ))}
                              </ol>
                            )}
                          </div>
                        )}

                        {(() => {
                          const festNames = (activeDay.festivals ?? [])
                            .map((f: any) => String(f.name || '').toLowerCase())
                            .join(' ');
                          const tithiName = String(activeDay.tithi?.name || '').toLowerCase();
                          const dayName = String(activeDay.dayName || '').toLowerCase();

                          let primaryHref = '/aarti-stotra?item=gayatri-mantra';
                          let primaryTitle = 'Gayatri Mantra & Morning Aarti';
                          let pairingReason = `${activeDay.dayName} Nitya Upasana`;

                          if (/shiv|pradosh|somvar/i.test(festNames) || dayName === 'monday') {
                            primaryHref = '/aarti-stotra?item=shiv-chalisa';
                            primaryTitle = 'Shri Shiv Chalisa, Kaal Bhairav Ashtakam & Shiva Aarti';
                            pairingReason = /shiv|pradosh/i.test(festNames)
                              ? 'Festival Pairing · Shiva Vrat'
                              : 'Somvar Devotional Pairing';
                          } else if (/ekadashi|janmashtami|rama/i.test(festNames) || /ekadashi/i.test(tithiName) || dayName === 'thursday') {
                            primaryHref = '/granth/bhagavad-gita/read?section=gita-ch-12';
                            primaryTitle = 'Bhagavad Gita Ch. 12 (Bhakti Yoga) & Satyanarayan Aarti';
                            pairingReason = /ekadashi/i.test(festNames + ' ' + tithiName)
                              ? 'Vrat Parayana Pairing'
                              : 'Guruvar Svadhyaya Pairing';
                          } else if (/purnima/i.test(festNames) || /purnima/i.test(tithiName)) {
                            primaryHref = '/aarti-stotra?item=satyanarayan-aarti';
                            primaryTitle = 'Shri Satyanarayan Aarti & Ganga Aarti';
                            pairingReason = 'Purnima Vrat Pairing';
                          } else if (/navaratri|durga|navami|ashtami/i.test(festNames) || dayName === 'friday') {
                            primaryHref = /navaratri|durga/i.test(festNames)
                              ? '/aarti-stotra?item=durga-chalisa'
                              : '/aarti-stotra?item=shri-suktam';
                            primaryTitle = /navaratri|durga/i.test(festNames)
                              ? 'Shri Durga Chalisa & Jai Ambe Gauri Aarti'
                              : 'Complete 16-Rik Shri Suktam & Lakshmi Aarti';
                            pairingReason = /navaratri|durga/i.test(festNames)
                              ? 'Devi Paksha Pairing'
                              : 'Shukravar Shakti & Lakshmi Pairing';
                          } else if (/diwali|deepavali|dhanteras|lakshmi/i.test(festNames)) {
                            primaryHref = '/aarti-stotra?item=shri-suktam';
                            primaryTitle = 'Complete 16-Rik Shri Suktam & Mahalakshmi Aarti';
                            pairingReason = 'Festival Pairing · Deepavali / Lakshmi Puja';
                          } else if (/hanuman|mangal/i.test(festNames) || dayName === 'tuesday') {
                            primaryHref = '/aarti-stotra?item=hanuman-chalisa';
                            primaryTitle = 'Shri Hanuman Chalisa & Sankat Mochan Hanumanashtak';
                            pairingReason = 'Mangalvar Devotional Pairing';
                          } else if (dayName === 'wednesday' || /ganesh|chaturthi/i.test(festNames)) {
                            primaryHref = '/aarti-stotra?item=sukhakarta-dukhaharta';
                            primaryTitle = 'Sukhakarta Dukhaharta & Jai Ganesh Deva Aarti';
                            pairingReason = 'Budhvar / Ganesh Vandana Pairing';
                          } else if (dayName === 'saturday' || /shani/i.test(festNames)) {
                            primaryHref = '/aarti-stotra?item=shani-aarti';
                            primaryTitle = 'Shanidev Aarti & Kaal Bhairav Ashtakam';
                            pairingReason = 'Shanivar Devotional Pairing';
                          } else if (dayName === 'sunday' || /surya|chhath|makar/i.test(festNames)) {
                            primaryHref = '/aarti-stotra?item=aditya-hridaya';
                            primaryTitle = 'Aditya Hridaya Stotram & Navagraha Stotram';
                            pairingReason = 'Ravivar Surya Upasana Pairing';
                          }

                          return (
                            <div
                              className="p-3 rounded-lg space-y-2"
                              style={{
                                background: 'var(--color-surface-2)',
                                border: '1px solid rgba(142, 111, 29, 0.25)',
                              }}
                            >
                              <div className="flex flex-col items-start gap-1.5">
                                <span
                                  className="text-[11px] font-bold uppercase tracking-wider"
                                  style={{ color: 'var(--color-brand-primary)' }}
                                >
                                  Daily Stotra &amp; Scripture Pairing
                                </span>
                                <ChitiBadge variant="info">{pairingReason}</ChitiBadge>
                              </div>
                              <div className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                                {primaryTitle}
                              </div>
                              <div className="flex flex-wrap gap-2 pt-0.5">
                                <ChitiLinkButton href={primaryHref} variant="primary" size="sm">
                                  Recite / Read Today&apos;s Path →
                                </ChitiLinkButton>
                                <ChitiLinkButton href="/granth" variant="outline" size="sm">
                                  Granth Library
                                </ChitiLinkButton>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </ChitiCard.Body>
                  </ChitiCard>
                )}
              </div>
            </div>
          </ChitiTabs.Panel>

          <ChitiTabs.Panel value="festivals">
            <div className="space-y-4 pt-4">
              <div className="flex flex-wrap gap-2">
                {FESTIVAL_FILTERS.map((f) => (
                  <ChitiButton
                    key={f}
                    variant={festivalFilter === f ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setFestivalFilter(f)}
                  >
                    {f}
                  </ChitiButton>
                ))}
              </div>

              {monthlyFestivals.length === 0 ? (
                <ChitiCard variant="outlined" padding="lg">
                  <ChitiCard.Header
                    title="No festivals match this filter"
                    description="Try selecting All or navigating to another month."
                  />
                </ChitiCard>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {monthlyFestivals.map(({ day, festival }, idx) => (
                    <ChitiCard
                      key={`${day.dateString}-${festival.name}-${idx}`}
                      variant="outlined"
                      padding="md"
                      className="overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        {day.artwork?.src && (
                          <div
                            className="mb-3 rounded-lg overflow-hidden border"
                            style={{ borderColor: 'var(--color-border-subtle)' }}
                          >
                            <img
                              src={day.artwork.src}
                              alt={`${festival.name} artwork`}
                              className="w-full h-36 object-cover"
                              loading="lazy"
                            />
                          </div>
                        )}
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <h3
                            className="text-base font-bold leading-snug"
                            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                          >
                            {festival.name}
                          </h3>
                          <ChitiBadge variant="info">{festival.type}</ChitiBadge>
                        </div>
                        <p className="text-xs font-medium mb-1" style={{ color: 'var(--color-brand-primary)' }}>
                          {festival.nameHi}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                          {day.dateString} ({day.dayName}) · {day.tithi?.name} · {day.nakshatra?.name}
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t flex justify-end" style={{ borderColor: 'var(--color-border-subtle)' }}>
                        <ChitiButton
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedDayNum(day.dayNumber);
                            setActiveTab('calendar');
                          }}
                        >
                          Inspect Day &amp; Vidhi →
                        </ChitiButton>
                      </div>
                    </ChitiCard>
                  ))}
                </div>
              )}
            </div>
          </ChitiTabs.Panel>
        </ChitiTabs>
      ) : null}
    </div>
  );
}
