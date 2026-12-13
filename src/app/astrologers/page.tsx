'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSelect,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

const LANGUAGE_FILTERS = [
  { value: '', label: 'All Languages' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'English', label: 'English' },
  { value: 'Sanskrit', label: 'Sanskrit' },
  { value: 'Tamil', label: 'Tamil' },
  { value: 'Marathi', label: 'Marathi' },
];

const EXPERTISE_FILTERS = [
  { value: '', label: 'All Specialties' },
  { value: 'Kundali', label: 'Kundali' },
  { value: 'Marriage / Milan', label: 'Marriage / Milan' },
  { value: 'Career & Finance', label: 'Career & Finance' },
  { value: 'Muhurat', label: 'Muhurat' },
  { value: 'Vastu', label: 'Vastu' },
  { value: 'Remedies / Upaya', label: 'Remedies / Upaya' },
];

export default function AstrologersDirectoryPage() {
  const [loading, setLoading] = useState(true);
  const [astrologers, setAstrologers] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('');
  const [expertise, setExpertise] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [availableNowOnly, setAvailableNowOnly] = useState(false);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (language) params.set('language', language);
      if (expertise) params.set('expertise', expertise);
      if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
      if (availableNowOnly) params.set('availableNow', 'true');
      const res = await fetch(`/api/v2/astrologers?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      setAstrologers(json.astrologers ?? []);
    } catch {
      setError('Unable to load verified astrologers.');
    } finally {
      setLoading(false);
    }
  }, [availableNowOnly, expertise, language, maxPrice, query]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadDirectory();
    }, 150);
    return () => clearTimeout(t);
  }, [loadDirectory]);

  return (
    <div className="space-y-6">
      {/* Sacred Editorial Discovery Masthead */}
      <section
        className="rounded-2xl overflow-hidden p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4"
        style={{
          background: 'linear-gradient(135deg, var(--ct-ivory-soft) 0%, var(--ct-sandstone) 100%)',
          border: '1px solid rgba(142, 111, 29, 0.32)',
          color: 'var(--color-text-primary)',
        }}
      >
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <ChitiBadge variant="warning">Identity-Verified Scholars</ChitiBadge>
            <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              Video · Audio · Structured Chat · Post-Session Remedies
            </span>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Verified Vedic Astrologers
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            Explore identity-verified scholars available for live video, audio, and chat consultations.
          </p>
        </div>

        <ChitiLinkButton href="/astrologers/join" variant="outline" size="sm">
          Become an Astrologer
        </ChitiLinkButton>
      </section>

      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <ChitiInput
                label="Search Name / City"
                placeholder="Varanasi, Raghuveer..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <ChitiSelect
                label="Language"
                value={language}
                onChange={setLanguage}
                options={LANGUAGE_FILTERS}
              />
              <ChitiSelect
                label="Expertise"
                value={expertise}
                onChange={setExpertise}
                options={EXPERTISE_FILTERS}
              />
              <ChitiInput
                label="Max Fee (INR)"
                type="number"
                placeholder="1500"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>

            {/* Quick Specialty & Available Now Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <ChitiButton
                size="sm"
                variant={availableNowOnly ? 'primary' : 'secondary'}
                onClick={() => setAvailableNowOnly((prev) => !prev)}
              >
                ⚡ Available Now
              </ChitiButton>
              {EXPERTISE_FILTERS.map((opt) => (
                <ChitiButton
                  key={opt.value || 'all'}
                  size="sm"
                  variant={expertise === opt.value ? 'primary' : 'outline'}
                  onClick={() => setExpertise(opt.value)}
                >
                  {opt.label}
                </ChitiButton>
              ))}
            </div>
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {error && <ChitiAlert variant="error" title="Directory Error" description={error} />}

      {loading ? (
        <ChitiSkeleton variant="rectangular" height={180} />
      ) : astrologers.length === 0 ? (
        <ChitiCard variant="outlined" padding="lg">
          <ChitiCard.Header
            title="No verified astrologers match"
            description="No verified scholars currently match your active filters, or onboarding review is in progress."
            action={
              (query || language || expertise || maxPrice || availableNowOnly) ? (
                <ChitiButton
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setQuery('');
                    setLanguage('');
                    setExpertise('');
                    setMaxPrice('');
                    setAvailableNowOnly(false);
                  }}
                >
                  Reset Filters
                </ChitiButton>
              ) : undefined
            }
          />
        </ChitiCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {astrologers.map((a) => (
            <ChitiCard key={a.id} variant="elevated" padding="md">
              <ChitiCard.Header
                title={a.displayName}
                description={`${a.city}, ${a.state} · ${a.yearsExperience} yrs`}
                action={
                  <div className="flex flex-wrap gap-1 justify-end">
                    {a.isAvailableNow && <ChitiBadge variant="warning">Available Now</ChitiBadge>}
                    <ChitiBadge variant="success">Verified</ChitiBadge>
                  </div>
                }
              />
              <ChitiCard.Body>
                <div className="space-y-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                  <div><strong>Qualifications:</strong> {a.qualifications || '—'}</div>
                  <div><strong>Languages:</strong> {(a.languages ?? []).join(', ')}</div>
                  <div><strong>Expertise:</strong> {(a.expertise ?? []).join(', ')}</div>
                  {a.reviewCount > 0 && (
                    <div className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                      ★ {a.rating} ({a.reviewCount} verified {a.reviewCount === 1 ? 'review' : 'reviews'})
                    </div>
                  )}
                  <div className="text-sm font-semibold pt-1" style={{ color: 'var(--color-text-primary)' }}>
                    ₹{a.pricePerSession} / {a.durationMinutes} min
                  </div>
                </div>
              </ChitiCard.Body>
              <ChitiCard.Footer>
                <ChitiLinkButton href={`/astrologers/${a.id}`} variant="primary" size="sm" className="w-full">
                  View Profile &amp; Book
                </ChitiLinkButton>
              </ChitiCard.Footer>
            </ChitiCard>
          ))}
        </div>
      )}
    </div>
  );
}
