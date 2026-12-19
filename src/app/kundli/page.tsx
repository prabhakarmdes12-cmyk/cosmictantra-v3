'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSelect,
  ChitiSkeleton,
  ChitiStatCard,
  ChitiTable,
  ChitiTabs,
} from '@chiti/ui';
import { CityLookupField, type CityHit } from '@/components/jyotish/CityLookupField';
import { NorthIndianKundliSvg, type KundliHouseCell } from '@/components/jyotish/NorthIndianKundliSvg';
import {
  fetchAuthenticatedProfiles,
  readStoredBirthProfile,
  saveStoredBirthProfile,
} from '@/lib/jyotish/birthMemory';

interface SavedProfileOption {
  id: string;
  displayName: string;
  birthDate: string | null;
  birthTime: string | null;
  birthPlace: string | null;
  birthLat?: number | null;
  birthLon?: number | null;
}

const VARGA_LIST = [
  { value: '1', label: 'D1 — Rashi (Natal)' },
  { value: '2', label: 'D2 — Hora (Wealth)' },
  { value: '3', label: 'D3 — Drekkana (Siblings)' },
  { value: '4', label: 'D4 — Chaturthamsha (Property)' },
  { value: '7', label: 'D7 — Saptamsha (Progeny)' },
  { value: '9', label: 'D9 — Navamsha (Dharma & Marriage)' },
  { value: '10', label: 'D10 — Dashamsha (Career)' },
  { value: '12', label: 'D12 — Dwadashamsha (Parents)' },
  { value: '16', label: 'D16 — Shodashamsha (Vehicles)' },
  { value: '20', label: 'D20 — Vimshamsha (Upasana)' },
  { value: '24', label: 'D24 — Chaturvimshamsha (Education)' },
  { value: '27', label: 'D27 — Nakshatramsha (Strength)' },
  { value: '30', label: 'D30 — Trimshamsha (Misfortune)' },
  { value: '40', label: 'D40 — Khavedamsha' },
  { value: '45', label: 'D45 — Akshavedamsha' },
  { value: '60', label: 'D60 — Shashtiamsha' },
];

const PDF_MODES = [
  { value: 'CLIENT', label: 'Client Edition (~8p)' },
  { value: 'PANDIT', label: 'Pandit Edition (~18p)' },
  { value: 'SCHOLAR', label: 'Scholar Edition (~38p)' },
];

const PDF_LOCALES = [
  { value: 'en', label: 'English' },
  { value: 'hi-en', label: 'Bilingual (HI + EN)' },
  { value: 'hi', label: 'Hindi' },
];

function KundliPortalInner() {
  const searchParams = useSearchParams();
  const initialPersonId = searchParams.get('personId') || '';

  const [profiles, setProfiles] = useState<SavedProfileOption[]>([]);
  const [selectedPersonId, setSelectedPersonId] = useState(initialPersonId);

  const [name, setName] = useState('Prabhakar Sharma');
  const [birthDate, setBirthDate] = useState('1994-08-30');
  const [birthTime, setBirthTime] = useState('06:45');
  const [locationName, setLocationName] = useState('Varanasi, Uttar Pradesh');
  const [latitude, setLatitude] = useState(25.3176);
  const [longitude, setLongitude] = useState(82.9739);
  const [timezone, setTimezone] = useState(5.5);
  const [timezoneId, setTimezoneId] = useState<string | undefined>('Asia/Kolkata');

  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const [selectedVarga, setSelectedVarga] = useState('1');
  const [selectedMahadashaIdx, setSelectedMahadashaIdx] = useState(0);
  const [pdfMode, setPdfMode] = useState('CLIENT');
  const [pdfLocale, setPdfLocale] = useState('en');

  const computeKundli = useCallback(
    async (overrides?: { personId?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const payload = overrides?.personId
          ? { personId: overrides.personId }
          : { name, birthDate, birthTime, latitude, longitude, timezone, timezoneId, locationName };

        const res = await fetch('/api/v2/jyotish/kundli', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          setError(json.message || 'Unable to generate Kundli.');
          return;
        }
        setData(json);
        if (json.input) {
          const resolvedName = json.name || name;
          const resolvedDate = json.input.birthDate || birthDate;
          const resolvedTime = json.input.birthTime || birthTime;
          const resolvedPlace = json.input.locationName || locationName;
          const resolvedLat = typeof json.input.latitude === 'number' ? json.input.latitude : latitude;
          const resolvedLng = typeof json.input.longitude === 'number' ? json.input.longitude : longitude;
          const resolvedTz = typeof json.input.timezone === 'number' ? json.input.timezone : timezone;
          const resolvedTimezoneId = typeof json.input.timezoneId === 'string' ? json.input.timezoneId : timezoneId;
          setName(resolvedName);
          setBirthDate(resolvedDate);
          setBirthTime(resolvedTime);
          setLocationName(resolvedPlace);
          setLatitude(resolvedLat);
          setLongitude(resolvedLng);
          setTimezone(resolvedTz);
          setTimezoneId(resolvedTimezoneId);
          saveStoredBirthProfile({
            name: resolvedName,
            birthDate: resolvedDate,
            birthTime: resolvedTime,
            locationName: resolvedPlace,
            latitude: resolvedLat,
            longitude: resolvedLng,
            timezone: resolvedTz,
            timezoneId: resolvedTimezoneId,
          });
        }
        const mds = json.snapshot?.dasha?.mahadashas ?? [];
        const currIdx = mds.findIndex((m: any) => m.isCurrent);
        setSelectedMahadashaIdx(currIdx >= 0 ? currIdx : 0);
      } catch {
        setError('Network error while computing Kundli.');
      } finally {
        setLoading(false);
      }
    },
    [birthDate, birthTime, latitude, locationName, longitude, name, timezone, timezoneId]
  );

  // Load saved family profiles only when user has an active session (avoids guest 401 calls)
  useEffect(() => {
    let active = true;
    fetchAuthenticatedProfiles().then(({ profiles: loaded }) => {
      if (active && loaded.length > 0) {
        setProfiles(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-load initial personId, stored cross-tool birth profile, or sample chart once
  useEffect(() => {
    if (initialPersonId) {
      void computeKundli({ personId: initialPersonId });
      return;
    }
    const stored = readStoredBirthProfile();
    if (stored) {
      setName(stored.name);
      setBirthDate(stored.birthDate);
      setBirthTime(stored.birthTime);
      setLocationName(stored.locationName);
      setLatitude(stored.latitude);
      setLongitude(stored.longitude);
      setTimezone(stored.timezone);
      setTimezoneId(stored.timezoneId);
      void (async () => {
        setLoading(true);
        try {
          const res = await fetch('/api/v2/jyotish/kundli', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(stored),
          });
          const json = await res.json();
          if (res.ok && json.ok) {
            setData(json);
            const mds = json.snapshot?.dasha?.mahadashas ?? [];
            const currIdx = mds.findIndex((m: any) => m.isCurrent);
            setSelectedMahadashaIdx(currIdx >= 0 ? currIdx : 0);
          }
        } finally {
          setLoading(false);
        }
      })();
      return;
    }
    void computeKundli();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPersonId]);

  const handleCitySelect = (city: CityHit) => {
    setLocationName(`${city.name}, ${city.state}`);
    setLatitude(city.lat);
    setLongitude(city.lng);
    setTimezone(city.tz ?? 5.5);
    setTimezoneId(city.timezoneId);
  };

  const handleProfileChange = (val: string) => {
    setSelectedPersonId(val);
    if (val) {
      void computeKundli({ personId: val });
    }
  };

  const handleDownloadPdf = async () => {
    setPdfLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/kundli/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: pdfMode,
          locale: pdfLocale,
          birth: {
            name,
            birthDate,
            birthTime,
            latitude,
            longitude,
            utcOffsetHours: timezone,
            timezoneId,
            locationName,
          },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setError(err?.message || 'PDF export failed.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Kundli_${name.replace(/[^A-Za-z0-9]+/g, '_')}_${birthDate}_${pdfMode}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download Kundli PDF.');
    } finally {
      setPdfLoading(false);
    }
  };

  const snapshot = data?.snapshot;
  const shodashavarga = snapshot?.vargas?.shodashavarga ?? {};
  const moonPlanet = useMemo(() => {
    const arr: any[] = snapshot?.planetsArray ?? [];
    return (
      arr.find((p) => p.name === 'Moon' || p.id === 'moon') ??
      snapshot?.planets?.Moon ??
      snapshot?.planets?.moon ??
      null
    );
  }, [snapshot]);
  const moonNakshatraName =
    typeof moonPlanet?.nakshatra === 'string'
      ? moonPlanet.nakshatra
      : moonPlanet?.nakshatra?.name ?? snapshot?.birthPanchang?.nakshatra?.name ?? '';
  const moonPada = moonPlanet?.pada ?? moonPlanet?.nakshatra?.pada ?? '';

  const toHouses = useCallback((chart: any): KundliHouseCell[] => {
    if (!chart?.houses) return [];
    return chart.houses.map((h: any) => ({
      houseNumber: h.houseNumber,
      rashiId: h.rashiId,
      rashiName: h.rashiName,
      planets: h.planetsInHouse ?? [],
    }));
  }, []);

  const d1Houses = useMemo(() => toHouses(shodashavarga['1']), [shodashavarga, toHouses]);
  const d9Houses = useMemo(() => toHouses(shodashavarga['9']), [shodashavarga, toHouses]);
  const activeVargaChart = shodashavarga[selectedVarga] ?? shodashavarga['1'];
  const activeVargaHouses = useMemo(() => toHouses(activeVargaChart), [activeVargaChart, toHouses]);

  const mahadashas: any[] = snapshot?.dasha?.mahadashas ?? [];
  const activeMahadasha = mahadashas[selectedMahadashaIdx] ?? mahadashas[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Janma Kundli, Shodashavarga &amp; Vimshottari Dasha
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Lahiri Sidereal calculations powered by CosmicTantra&apos;s deterministic astronomy engine.
          </p>
        </div>
        {snapshot?.meta?.astronomyProvider && (
          <ChitiBadge variant="success" title={`${snapshot.meta.astronomyProvider.kernel} · ${snapshot.meta.ayanamshaName}`}>
            Lahiri Sidereal · Verified Ephemeris
          </ChitiBadge>
        )}
      </div>

      {error && (
        <ChitiAlert variant="error" title="Calculation Issue" description={error} onDismiss={() => setError(null)} />
      )}

      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void computeKundli();
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            {profiles.length > 0 && (
              <div className="lg:col-span-2">
                <ChitiSelect
                  label="Saved Profile"
                  value={selectedPersonId}
                  onChange={handleProfileChange}
                  placeholder="Custom birth input"
                  options={profiles.map((p) => ({
                    value: p.id,
                    label: p.displayName,
                  }))}
                />
              </div>
            )}

            <div className={profiles.length > 0 ? 'lg:col-span-3' : 'lg:col-span-3'}>
              <ChitiInput
                label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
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
            <div className={profiles.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
              <CityLookupField
                label="Birth City"
                value={locationName}
                onValueChange={setLocationName}
                onSelectCity={handleCitySelect}
              />
            </div>
            <div className={profiles.length > 0 ? 'lg:col-span-1' : 'lg:col-span-2'}>
              <ChitiButton type="submit" variant="primary" size="md" loading={loading} className="w-full">
                Calculate
              </ChitiButton>
            </div>
          </form>
        </ChitiCard.Body>
      </ChitiCard>

      {loading && !snapshot ? (
        <div className="space-y-4">
          <ChitiSkeleton variant="rectangular" height={120} />
          <ChitiSkeleton variant="rectangular" height={320} />
        </div>
      ) : snapshot ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <ChitiStatCard
              label="Lagna (Ascendant)"
              value={`${snapshot.lagna.rashiName} (${snapshot.lagna.rashiEn})`}
              helperText={`${snapshot.lagna.degreeStr} · ${snapshot.lagna.nakshatra?.name ?? ''}`}
            />
            <ChitiStatCard
              label="Chandra Rashi (Moon)"
              value={
                moonPlanet?.rashiName
                  ? `${moonPlanet.rashiName} (${moonPlanet.rashiEn ?? ''})`
                  : '—'
              }
              helperText={
                moonNakshatraName
                  ? `${moonNakshatraName}${moonPada ? ` · Pada ${moonPada}` : ''}`
                  : 'Sidereal Moon Placement'
              }
            />
            <ChitiStatCard
              label="Active Dasha (MD / AD)"
              value={snapshot.dasha.currentPeriodString}
              trend="neutral"
              helperText={(() => {
                const currentMdObj = mahadashas.find((m: any) => m.isCurrent);
                const currentAdObj = currentMdObj?.antardashas?.find((a: any) => a.isCurrent);
                if (currentAdObj) {
                  return `MD: ${snapshot.dasha.currentDateRange} · AD: ${currentAdObj.startFormatted} – ${currentAdObj.endFormatted}`;
                }
                return `Mahadasha: ${snapshot.dasha.currentDateRange}`;
              })()}
            />
            <ChitiStatCard
              label="Ayanamsha (Lahiri)"
              value={`${Number(snapshot.meta.ayanamshaValue).toFixed(4)}°`}
              helperText={`Birth Tithi: ${snapshot.birthPanchang?.udayaTithi?.fullName ?? ''}`}
            />
          </div>

          {/* PDF Export Toolbar */}
          <ChitiCard variant="outlined" padding="sm">
            <ChitiCard.Body>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-52">
                    <ChitiSelect
                      label="PDF Edition"
                      value={pdfMode}
                      onChange={setPdfMode}
                      options={PDF_MODES}
                      size="sm"
                    />
                  </div>
                  <div className="w-44">
                    <ChitiSelect
                      label="Report Language"
                      value={pdfLocale}
                      onChange={setPdfLocale}
                      options={PDF_LOCALES}
                      size="sm"
                    />
                  </div>
                </div>
                <ChitiButton
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={pdfLoading}
                  onClick={handleDownloadPdf}
                >
                  Download Kundli PDF
                </ChitiButton>
              </div>
            </ChitiCard.Body>
          </ChitiCard>

          <ChitiTabs defaultValue="overview" variant="segmented">
            <ChitiTabs.List aria-label="Kundli Sections">
              <ChitiTabs.Tab value="overview">D1 / D9 Charts &amp; Grahas</ChitiTabs.Tab>
              <ChitiTabs.Tab value="dasha">Vimshottari Dasha</ChitiTabs.Tab>
              <ChitiTabs.Tab value="vargas">Shodashavarga (D1–D60)</ChitiTabs.Tab>
              <ChitiTabs.Tab value="yogas">Yogas &amp; Doshas</ChitiTabs.Tab>
            </ChitiTabs.List>

            <ChitiTabs.Panel value="overview">
              <div className="space-y-6 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Body>
                      <NorthIndianKundliSvg
                        houses={d1Houses}
                        title="Lagna Chart (D1 Rashi)"
                        subtitle={`${snapshot.lagna.rashiName} Ascendant`}
                      />
                    </ChitiCard.Body>
                  </ChitiCard>
                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Body>
                      <NorthIndianKundliSvg
                        houses={d9Houses}
                        title="Navamsha Chart (D9)"
                        subtitle="Dharma, Marriage & Inner Strength"
                      />
                    </ChitiCard.Body>
                  </ChitiCard>
                </div>

                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Header title="Planetary Positions (Sidereal Lahiri)" />
                  <ChitiCard.Body>
                    <ChitiTable striped hoverable>
                      <ChitiTable.Header>
                        <ChitiTable.Row>
                          <ChitiTable.Head>Graha</ChitiTable.Head>
                          <ChitiTable.Head>Rashi</ChitiTable.Head>
                          <ChitiTable.Head>Degree</ChitiTable.Head>
                          <ChitiTable.Head>Nakshatra (Pada)</ChitiTable.Head>
                          <ChitiTable.Head>House</ChitiTable.Head>
                          <ChitiTable.Head>Status / Dignity</ChitiTable.Head>
                        </ChitiTable.Row>
                      </ChitiTable.Header>
                      <ChitiTable.Body>
                        {(snapshot.planetsArray ?? []).map((p: any) => (
                          <ChitiTable.Row key={p.name}>
                            <ChitiTable.Cell>
                              <span className="font-semibold">{p.name}</span>
                              {p.isRetrograde && (
                                <ChitiBadge variant="warning" size="sm" className="ml-2">
                                  R
                                </ChitiBadge>
                              )}
                            </ChitiTable.Cell>
                            <ChitiTable.Cell>
                              {p.rashiName} ({p.rashiEn})
                            </ChitiTable.Cell>
                            <ChitiTable.Cell>{p.degreeStr}</ChitiTable.Cell>
                            <ChitiTable.Cell>
                              {typeof p.nakshatra === 'string' ? p.nakshatra : p.nakshatra?.name ?? '—'} ({p.pada ?? p.nakshatra?.pada ?? '—'})
                            </ChitiTable.Cell>
                            <ChitiTable.Cell>H{p.house}</ChitiTable.Cell>
                            <ChitiTable.Cell>{p.dignity}</ChitiTable.Cell>
                          </ChitiTable.Row>
                        ))}
                      </ChitiTable.Body>
                    </ChitiTable>
                  </ChitiCard.Body>
                </ChitiCard>
              </div>
            </ChitiTabs.Panel>

            <ChitiTabs.Panel value="dasha">
              <div className="space-y-6 pt-4">
                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Header
                    title={`Active Period: ${snapshot.dasha.currentPeriodString}`}
                    description={`Dasha Balance at Birth: ${snapshot.dasha.startingBalance}`}
                  />
                  <ChitiCard.Body>
                    <div className="flex flex-wrap gap-2">
                      {mahadashas.map((md: any, idx: number) => (
                        <ChitiButton
                          key={`${md.lord}-${idx}`}
                          variant={idx === selectedMahadashaIdx ? 'primary' : 'secondary'}
                          size="sm"
                          onClick={() => setSelectedMahadashaIdx(idx)}
                        >
                          {md.lord} ({String(md.startDate).slice(0, 4)}–{String(md.endDate).slice(0, 4)})
                          {md.isCurrent ? ' ★' : ''}
                        </ChitiButton>
                      ))}
                    </div>
                  </ChitiCard.Body>
                </ChitiCard>

                {activeMahadasha && (
                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Header
                      title={`${activeMahadasha.lord} Mahadasha — Antardashas`}
                      description={`${String(activeMahadasha.startDate).slice(0, 10)} to ${String(activeMahadasha.endDate).slice(0, 10)}`}
                    />
                    <ChitiCard.Body>
                      <ChitiTable striped>
                        <ChitiTable.Header>
                          <ChitiTable.Row>
                            <ChitiTable.Head>Antardasha Lord</ChitiTable.Head>
                            <ChitiTable.Head>Start Date</ChitiTable.Head>
                            <ChitiTable.Head>End Date</ChitiTable.Head>
                            <ChitiTable.Head>State</ChitiTable.Head>
                          </ChitiTable.Row>
                        </ChitiTable.Header>
                        <ChitiTable.Body>
                          {(activeMahadasha.antardashas ?? []).map((ad: any, idx: number) => (
                            <ChitiTable.Row key={`${ad.lord}-${idx}`}>
                              <ChitiTable.Cell>{ad.lord}</ChitiTable.Cell>
                              <ChitiTable.Cell>{String(ad.startDate).slice(0, 10)}</ChitiTable.Cell>
                              <ChitiTable.Cell>{String(ad.endDate).slice(0, 10)}</ChitiTable.Cell>
                              <ChitiTable.Cell>
                                {ad.isCurrent ? (
                                  <ChitiBadge variant="success">Active Now</ChitiBadge>
                                ) : (
                                  <ChitiBadge variant="default">Scheduled</ChitiBadge>
                                )}
                              </ChitiTable.Cell>
                            </ChitiTable.Row>
                          ))}
                        </ChitiTable.Body>
                      </ChitiTable>
                    </ChitiCard.Body>
                  </ChitiCard>
                )}
              </div>
            </ChitiTabs.Panel>

            <ChitiTabs.Panel value="vargas">
              <div className="space-y-6 pt-4">
                <div className="max-w-xs">
                  <ChitiSelect
                    label="Select Divisional Chart"
                    value={selectedVarga}
                    onChange={setSelectedVarga}
                    options={VARGA_LIST}
                  />
                </div>

                {activeVargaChart && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <ChitiCard variant="outlined" padding="md">
                      <ChitiCard.Body>
                        <NorthIndianKundliSvg
                          houses={activeVargaHouses}
                          title={`D${activeVargaChart.division} ${activeVargaChart.name} (${activeVargaChart.sanskritName})`}
                          subtitle={activeVargaChart.significance}
                        />
                      </ChitiCard.Body>
                    </ChitiCard>

                    <ChitiCard variant="outlined" padding="md">
                      <ChitiCard.Header
                        title={`D${activeVargaChart.division} Planetary Placements`}
                        description={
                          activeVargaChart.vargottamaPlanets?.length
                            ? `Vargottama: ${activeVargaChart.vargottamaPlanets.join(', ')}`
                            : 'Divisional sign lords and placements'
                        }
                      />
                      <ChitiCard.Body>
                        <ChitiTable striped>
                          <ChitiTable.Header>
                            <ChitiTable.Row>
                              <ChitiTable.Head>Graha</ChitiTable.Head>
                              <ChitiTable.Head>Varga Rashi</ChitiTable.Head>
                              <ChitiTable.Head>Sign Lord</ChitiTable.Head>
                            </ChitiTable.Row>
                          </ChitiTable.Header>
                          <ChitiTable.Body>
                            {(activeVargaChart.planetsArray ?? []).map((vp: any) => (
                              <ChitiTable.Row key={vp.planet}>
                                <ChitiTable.Cell>{vp.planet}</ChitiTable.Cell>
                                <ChitiTable.Cell>
                                  {vp.vargaRashiName} ({vp.vargaRashiEn})
                                </ChitiTable.Cell>
                                <ChitiTable.Cell>{vp.vargaRashiLord}</ChitiTable.Cell>
                              </ChitiTable.Row>
                            ))}
                          </ChitiTable.Body>
                        </ChitiTable>
                      </ChitiCard.Body>
                    </ChitiCard>
                  </div>
                )}
              </div>
            </ChitiTabs.Panel>

            <ChitiTabs.Panel value="yogas">
              <div className="space-y-6 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Header
                      title="Manglik (Kuja) Dosha Analysis"
                      action={
                        <ChitiBadge
                          variant={
                            snapshot.yogasAndDoshas?.manglik?.isManglik &&
                            !snapshot.yogasAndDoshas?.manglik?.isCancelled
                              ? 'warning'
                              : 'success'
                          }
                        >
                          {snapshot.yogasAndDoshas?.manglik?.severity ?? 'NONE'}
                        </ChitiBadge>
                      }
                    />
                    <ChitiCard.Body>
                      <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                        {snapshot.yogasAndDoshas?.manglik?.description}
                      </p>
                      {snapshot.yogasAndDoshas?.manglik?.cancellationReason && (
                        <p className="text-xs mt-2" style={{ color: 'var(--color-status-success)' }}>
                          {snapshot.yogasAndDoshas.manglik.cancellationReason}
                        </p>
                      )}
                    </ChitiCard.Body>
                  </ChitiCard>

                  <ChitiCard variant="outlined" padding="md">
                    <ChitiCard.Header
                      title="Shani Sade Sati Status"
                      action={
                        <ChitiBadge
                          variant={snapshot.yogasAndDoshas?.sadeSati?.isActive ? 'warning' : 'success'}
                        >
                          {snapshot.yogasAndDoshas?.sadeSati?.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </ChitiBadge>
                      }
                    />
                    <ChitiCard.Body>
                      <p className="text-sm font-medium">{snapshot.yogasAndDoshas?.sadeSati?.phase}</p>
                      <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                        {snapshot.yogasAndDoshas?.sadeSati?.description}
                      </p>
                    </ChitiCard.Body>
                  </ChitiCard>
                </div>

                <ChitiCard variant="outlined" padding="md">
                  <ChitiCard.Header
                    title="Rule-Evaluated Classical Yogas"
                    description="Only yogas whose exact planetary conditions evaluated cleanly are marked PRESENT."
                  />
                  <ChitiCard.Body>
                    <ChitiTable striped>
                      <ChitiTable.Header>
                        <ChitiTable.Row>
                          <ChitiTable.Head>Yoga</ChitiTable.Head>
                          <ChitiTable.Head>Status</ChitiTable.Head>
                          <ChitiTable.Head>Evidence</ChitiTable.Head>
                        </ChitiTable.Row>
                      </ChitiTable.Header>
                      <ChitiTable.Body>
                        {(snapshot.yogasAndDoshas?.yogas ?? []).map((y: any, idx: number) => (
                          <ChitiTable.Row key={`${y.id ?? y.name}-${idx}`}>
                            <ChitiTable.Cell>{y.name}</ChitiTable.Cell>
                            <ChitiTable.Cell>
                              <ChitiBadge variant={y.status === 'PRESENT' ? 'success' : 'default'}>
                                {y.status}
                              </ChitiBadge>
                            </ChitiTable.Cell>
                            <ChitiTable.Cell>
                              <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                                {y.conditions?.flatMap((c: any) => c.evidence ?? []).join(' · ') ||
                                  y.notCalculatedReason ||
                                  y.rule ||
                                  '—'}
                              </span>
                            </ChitiTable.Cell>
                          </ChitiTable.Row>
                        ))}
                      </ChitiTable.Body>
                    </ChitiTable>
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

export default function KundliPage() {
  return (
    <Suspense fallback={<ChitiSkeleton variant="rectangular" height={300} />}>
      <KundliPortalInner />
    </Suspense>
  );
}
