'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame, MapPin, Search, ShieldCheck, Sparkles } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

const DEITY_FILTERS = ['All', 'Shiva', 'Vishnu', 'Devi', 'Ganesha', 'Hanuman', 'Rama'] as const;

export default function TemplesDirectoryPage() {
  const [loading, setLoading] = useState(true);
  const [temples, setTemples] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [deity, setDeity] = useState<string>('All');
  const [error, setError] = useState<string | null>(null);

  const loadTemples = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (deity && deity !== 'All') params.set('deity', deity);
      const res = await fetch(`/api/v2/temples?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not load verified temples.');
        return;
      }
      setTemples(json.temples ?? []);
    } catch {
      setError('Network error loading temples.');
    } finally {
      setLoading(false);
    }
  }, [deity, query]);

  useEffect(() => {
    void loadTemples();
  }, [loadTemples]);

  return (
    <div className="space-y-6">
      <section
        className="rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
        style={{
          background: 'linear-gradient(135deg, #F8EFE2 0%, #EFE1C8 100%)',
          border: '1px solid rgba(142, 111, 29, 0.38)',
          color: '#2B1636',
        }}
      >
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-center gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <ChitiBadge variant="warning">Verified Temples · Sankalpa to Proof</ChitiBadge>
            </div>
            <h1
              className="text-2xl sm:text-4xl font-bold"
              style={{ fontFamily: 'var(--font-editorial)', color: '#2B1636' }}
            >
              Authentic Temple Pujas &amp; Sacred Sankalpa
            </h1>
            <p className="text-sm sm:text-base" style={{ color: '#5A465F' }}>
              Every listed shrine passes trust and priest authorization review. Book personalized
              Sankalpa rituals and receive priest completion proof directly in your bookings.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <ChitiLinkButton href="/partner/apply" variant="primary" size="md">
              Register Your Temple
            </ChitiLinkButton>
            <ChitiLinkButton href="/reports" variant="outline" size="md">
              Paid Reports →
            </ChitiLinkButton>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-4 relative min-h-[220px]">
          <img
            src="/images/darshan/kashi-vishwanath.jpg"
            alt="Kashi Temple Shrine"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(90deg, #EFE1C8 0%, rgba(239, 225, 200, 0.15) 45%, transparent 100%)',
            }}
          />
        </div>
      </section>

      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="flex-1 flex items-center gap-2">
              <div className="flex-1">
                <ChitiInput
                  placeholder="Search temple, city (Varanasi, Ujjain), or tradition..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <ChitiButton variant="secondary" size="md" onClick={() => void loadTemples()}>
                <Search size={16} />
              </ChitiButton>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEITY_FILTERS.map((item) => (
                <ChitiButton
                  key={item}
                  size="sm"
                  variant={deity === item ? 'primary' : 'outline'}
                  onClick={() => setDeity(item)}
                >
                  {item}
                </ChitiButton>
              ))}
            </div>
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {error && <ChitiAlert variant="error" title="Error Loading Temples" description={error} />}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <ChitiSkeleton variant="rectangular" height={280} />
          <ChitiSkeleton variant="rectangular" height={280} />
          <ChitiSkeleton variant="rectangular" height={280} />
        </div>
      ) : temples.length === 0 ? (
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="No Approved Temples Matching Filter"
            description="Only temples that complete Admin Trust & Priest KYC verification appear here publicly."
          />
          <ChitiCard.Body>
            <div className="flex flex-wrap gap-3">
              <ChitiButton
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setDeity('All');
                }}
              >
                Reset Filters
              </ChitiButton>
              <ChitiLinkButton href="/partner/apply" variant="primary" size="sm">
                Onboard a Temple Partner
              </ChitiLinkButton>
            </div>
          </ChitiCard.Body>
        </ChitiCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {temples.map((temple) => {
            const minPrice = temple.services?.length
              ? Math.min(...temple.services.map((s: { priceInr: number }) => s.priceInr))
              : null;
            return (
              <ChitiCard key={temple.id} variant="outlined" padding="none" className="overflow-hidden flex flex-col">
                <div className="relative h-44 w-full">
                  <img
                    src={temple.imageUrl || '/images/darshan/kashi-vishwanath.jpg'}
                    alt={temple.templeName}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    <ChitiBadge variant="success">Verified Temple</ChitiBadge>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--color-brand-secondary)' }}>
                      <Flame size={13} />
                      <span>{temple.deity}</span>
                    </div>
                    <h2
                      className="text-lg font-bold"
                      style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                    >
                      {temple.templeName}
                    </h2>
                    <div className="text-xs flex items-center gap-1" style={{ color: 'var(--color-text-secondary)' }}>
                      <MapPin size={13} />
                      <span>
                        {temple.city}, {temple.state} · Pt. {temple.priestName}
                      </span>
                    </div>
                    {temple.description && (
                      <p className="text-xs line-clamp-2" style={{ color: 'var(--color-text-secondary)' }}>
                        {temple.description}
                      </p>
                    )}
                  </div>

                  <div
                    className="pt-3 flex items-center justify-between gap-3"
                    style={{ borderTop: '1px solid var(--color-border-subtle)' }}
                  >
                    <div className="text-xs">
                      <div className="font-bold text-sm" style={{ color: 'var(--color-brand-primary)' }}>
                        {minPrice ? `From ₹${minPrice}` : 'Catalog Ready'}
                      </div>
                      <div style={{ color: 'var(--color-text-secondary)' }}>
                        {temple.services?.length ?? 0} ritual(s)
                      </div>
                    </div>
                    <Link href={`/temples/${temple.id}`} className="text-xs font-semibold underline" style={{ color: 'var(--color-brand-primary)' }}>
                      Book Sankalpa →
                    </Link>
                  </div>
                </div>
              </ChitiCard>
            );
          })}
        </div>
      )}

      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            <ShieldCheck size={16} style={{ color: 'var(--color-status-success)' }} />
            <span>
              Temple Trust &amp; Priest Verification: Only approved temple partners appear in search or accept paid Sankalpa bookings.
            </span>
            <Sparkles size={14} style={{ color: 'var(--color-brand-primary)' }} />
          </div>
        </ChitiCard.Body>
      </ChitiCard>
    </div>
  );
}
