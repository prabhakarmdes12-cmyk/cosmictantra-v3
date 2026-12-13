import React from 'react';
import type { Metadata } from 'next';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export const metadata: Metadata = {
  title: 'Deterministic Jyotish Methodology & Granth Provenance',
  description:
    'Learn how CosmicTantra computes Lahiri Sidereal longitudes, Shodashavarga charts, Vimshottari Dasha, and Ashtakoota Milan deterministically.',
};

export default function MethodologyPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1
          className="text-3xl font-bold"
          style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-brand-primary)' }}
        >
          Deterministic Calculation &amp; Granth Provenance
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          CosmicTantra never lets conversational AI guess planetary degrees, Tithi boundaries, or
          Dasha dates. All astronomy runs deterministically and reproduces identically across checks.
        </p>
      </div>

      <section
        className="rounded-xl p-6 space-y-3"
        style={{
          background: 'var(--color-surface-1)',
          border: '1px solid var(--color-border-subtle)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        <h2
          className="text-lg font-bold"
          style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
        >
          Astronomical &amp; Classical Basis
        </h2>
        <ul className="space-y-2 text-sm list-disc pl-5" style={{ color: 'var(--color-text-secondary)' }}>
          <li>Sidereal Zodiac with Lahiri (Chitrapaksha) Ayanamsha over certified ephemeris spans.</li>
          <li>Whole-sign and classical Shodashavarga (D1–D60) harmonic divisions calibrated with Varga certification fixtures.</li>
          <li>True local sunrise-anchored Drik &amp; Thakur Prasad Panchang rules with Tithi, Nakshatra, Yoga, Karana, and Rahu Kaal intervals.</li>
          <li>Classical 36-Guna Ashtakoota Milan scoring and verbatim Sanskrit/Hindi Granth references in Kashi Sahayak.</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <ChitiLinkButton href="/" variant="outline" size="sm">
          Back to Home
        </ChitiLinkButton>
        <ChitiLinkButton href="/kundli" variant="primary" size="sm">
          Open Janma Kundli Studio
        </ChitiLinkButton>
      </div>
    </div>
  );
}
