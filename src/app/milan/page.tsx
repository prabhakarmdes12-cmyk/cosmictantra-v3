'use client';

import React, { useEffect, useState } from 'react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSelect,
  ChitiStatCard,
  ChitiTable,
} from '@chiti/ui';
import { CityLookupField, type CityHit } from '@/components/jyotish/CityLookupField';
import { readStoredBirthProfile } from '@/lib/jyotish/birthMemory';

interface PartnerBirth {
  name: string;
  birthDate: string;
  birthTime: string;
  locationName: string;
  latitude: number;
  longitude: number;
  timezone: number;
  timezoneId?: string;
}

const PDF_MODES = [
  { value: 'CLIENT', label: 'Client Edition' },
  { value: 'PANDIT', label: 'Pandit Edition' },
  { value: 'SCHOLAR', label: 'Scholar Edition' },
];

const PDF_LOCALES = [
  { value: 'en', label: 'English' },
  { value: 'hi-en', label: 'Bilingual (HI + EN)' },
  { value: 'hi', label: 'Hindi' },
];

export default function MilanPage() {
  const [bride, setBride] = useState<PartnerBirth>({
    name: 'Ananya Verma',
    birthDate: '1996-05-14',
    birthTime: '08:20',
    locationName: 'Lucknow, Uttar Pradesh',
    latitude: 26.8467,
    longitude: 80.9462,
    timezone: 5.5,
    timezoneId: 'Asia/Kolkata',
  });

  const [groom, setGroom] = useState<PartnerBirth>({
    name: 'Rohan Kulkarni',
    birthDate: '1994-11-22',
    birthTime: '14:15',
    locationName: 'Pune, Maharashtra',
    latitude: 18.5204,
    longitude: 73.8567,
    timezone: 5.5,
    timezoneId: 'Asia/Kolkata',
  });

  const [pdfMode, setPdfMode] = useState('CLIENT');
  const [pdfLocale, setPdfLocale] = useState('en');
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    const stored = readStoredBirthProfile();
    if (stored) {
      setBride({
        name: stored.name,
        birthDate: stored.birthDate,
        birthTime: stored.birthTime,
        locationName: stored.locationName,
        latitude: stored.latitude,
        longitude: stored.longitude,
        timezone: stored.timezone,
        timezoneId: stored.timezoneId,
      });
    }
  }, []);

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/kundli/milan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inspect: true,
          mode: pdfMode,
          locale: pdfLocale,
          brideBirth: bride,
          groomBirth: groom,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.message || 'Milan calculation failed.');
        return;
      }
      setResult(json);
    } catch {
      setError('Network error while running Ashtakoota Milan.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    setPdfLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/kundli/milan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inspect: false,
          mode: pdfMode,
          locale: pdfLocale,
          brideBirth: bride,
          groomBirth: groom,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        setError(err?.message || 'Milan PDF export failed.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Kundli_Milan_${pdfMode}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download Milan PDF.');
    } finally {
      setPdfLoading(false);
    }
  };

  const updateCity = (setter: React.Dispatch<React.SetStateAction<PartnerBirth>>, city: CityHit) => {
    setter((prev) => ({
      ...prev,
      locationName: `${city.name}, ${city.state}`,
      latitude: city.lat,
      longitude: city.lng,
      timezone: city.tz ?? 5.5,
      timezoneId: city.timezoneId,
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1
          className="text-2xl sm:text-3xl font-bold"
          style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
        >
          Kundli Milan (Ashtakoota 36-Guna)
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          Classical Parashari Gun Milan with Nadi &amp; Bhakoot cancellation checks and PDF report export.
        </p>
      </div>

      {error && (
        <ChitiAlert variant="error" title="Compatibility Error" description={error} onDismiss={() => setError(null)} />
      )}

      <form onSubmit={handleCalculate} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ChitiCard variant="elevated" padding="md">
            <ChitiCard.Header title="Partner 1 (Bride)" description="Enter birth date, time & place" />
            <ChitiCard.Body>
              <div className="space-y-3">
                <ChitiInput
                  label="Full Name"
                  value={bride.name}
                  onChange={(e) => setBride((p) => ({ ...p, name: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <ChitiInput
                    label="Birth Date"
                    type="date"
                    value={bride.birthDate}
                    onChange={(e) => setBride((p) => ({ ...p, birthDate: e.target.value }))}
                    required
                  />
                  <ChitiInput
                    label="Birth Time"
                    type="time"
                    value={bride.birthTime}
                    onChange={(e) => setBride((p) => ({ ...p, birthTime: e.target.value }))}
                    required
                  />
                </div>
                <CityLookupField
                  label="Birth City"
                  value={bride.locationName}
                  onValueChange={(val) => setBride((p) => ({ ...p, locationName: val }))}
                  onSelectCity={(c) => updateCity(setBride, c)}
                />
              </div>
            </ChitiCard.Body>
          </ChitiCard>

          <ChitiCard variant="elevated" padding="md">
            <ChitiCard.Header title="Partner 2 (Groom)" description="Enter birth date, time & place" />
            <ChitiCard.Body>
              <div className="space-y-3">
                <ChitiInput
                  label="Full Name"
                  value={groom.name}
                  onChange={(e) => setGroom((p) => ({ ...p, name: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <ChitiInput
                    label="Birth Date"
                    type="date"
                    value={groom.birthDate}
                    onChange={(e) => setGroom((p) => ({ ...p, birthDate: e.target.value }))}
                    required
                  />
                  <ChitiInput
                    label="Birth Time"
                    type="time"
                    value={groom.birthTime}
                    onChange={(e) => setGroom((p) => ({ ...p, birthTime: e.target.value }))}
                    required
                  />
                </div>
                <CityLookupField
                  label="Birth City"
                  value={groom.locationName}
                  onValueChange={(val) => setGroom((p) => ({ ...p, locationName: val }))}
                  onSelectCity={(c) => updateCity(setGroom, c)}
                />
              </div>
            </ChitiCard.Body>
          </ChitiCard>
        </div>

        <ChitiCard variant="outlined" padding="sm">
          <ChitiCard.Body>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-44">
                  <ChitiSelect label="PDF Mode" value={pdfMode} onChange={setPdfMode} options={PDF_MODES} size="sm" />
                </div>
                <div className="w-44">
                  <ChitiSelect label="Language" value={pdfLocale} onChange={setPdfLocale} options={PDF_LOCALES} size="sm" />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <ChitiButton type="submit" variant="primary" size="md" loading={loading}>
                  Calculate Ashtakoota Match
                </ChitiButton>
                <ChitiButton
                  type="button"
                  variant="secondary"
                  size="md"
                  loading={pdfLoading}
                  onClick={handleDownloadPdf}
                >
                  Download Milan PDF
                </ChitiButton>
              </div>
            </div>
          </ChitiCard.Body>
        </ChitiCard>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <ChitiStatCard
              label="Total Ashtakoota"
              value={`${result.total} / ${result.maxTotal}`}
              delta={result.verdict?.title || result.verdict?.totalBand || ''}
              trend={result.total >= 18 ? 'up' : 'down'}
            />
            <ChitiStatCard
              label="Nadi Dosha"
              value={result.nadiDoshaActive ? 'Active' : result.nadiCancelled ? 'Cancelled' : 'Clear'}
              trend={result.nadiDoshaActive ? 'down' : 'up'}
            />
            <ChitiStatCard
              label="Bhakoot Dosha"
              value={result.bhakootDoshaActive ? 'Active' : result.bhakootCancelled ? 'Cancelled' : 'Clear'}
              trend={result.bhakootDoshaActive ? 'down' : 'up'}
            />
            <ChitiStatCard
              label="Tradition & Ayanamsha"
              value="Parashari · Lahiri"
              helperText={`${result.mode} PDF Ready`}
            />
          </div>

          {result.verdict?.summary && (
            <ChitiAlert variant="info" title={result.verdict?.title || 'Ashtakoota Verdict'} description={result.verdict.summary} />
          )}

          <ChitiCard variant="outlined" padding="md">
            <ChitiCard.Header title="8-Koota Breakdown" />
            <ChitiCard.Body>
              <ChitiTable striped hoverable>
                <ChitiTable.Header>
                  <ChitiTable.Row>
                    <ChitiTable.Head>Koota</ChitiTable.Head>
                    <ChitiTable.Head>Points / Max</ChitiTable.Head>
                    <ChitiTable.Head>Verdict</ChitiTable.Head>
                    <ChitiTable.Head>Details</ChitiTable.Head>
                  </ChitiTable.Row>
                </ChitiTable.Header>
                <ChitiTable.Body>
                  {(result.kootas ?? []).map((k: any) => (
                    <ChitiTable.Row key={k.id || k.name}>
                      <ChitiTable.Cell>
                        <span className="font-semibold">{k.name}</span>
                        {k.sanskrit && (
                          <span className="text-xs ml-1.5" style={{ color: 'var(--color-text-secondary)' }}>
                            {' '}({k.sanskrit})
                          </span>
                        )}
                      </ChitiTable.Cell>
                      <ChitiTable.Cell>
                        {k.points} / {k.maxPoints}
                      </ChitiTable.Cell>
                      <ChitiTable.Cell>
                        <ChitiBadge
                          variant={
                            k.verdict === 'Dosha'
                              ? 'error'
                              : k.verdict === 'Low'
                                ? 'warning'
                                : 'success'
                          }
                        >
                          {k.verdict}
                        </ChitiBadge>
                      </ChitiTable.Cell>
                      <ChitiTable.Cell>
                        <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                          {k.detail}
                        </span>
                      </ChitiTable.Cell>
                    </ChitiTable.Row>
                  ))}
                </ChitiTable.Body>
              </ChitiTable>
            </ChitiCard.Body>
          </ChitiCard>
        </div>
      )}
    </div>
  );
}
