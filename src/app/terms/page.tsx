import React from 'react';
import type { Metadata } from 'next';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export const metadata: Metadata = {
  title: 'Terms & Ethical Consultation Pledge',
  description:
    'Consultation booking rules, server-verified Razorpay checkout, unapproved practitioner restrictions, and ethical safeguards.',
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1
          className="text-3xl font-bold"
          style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-brand-primary)' }}
        >
          Terms of Service &amp; Ethical Safeguards
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          Clear rules protecting seekers, identity-verified practitioners, and responsible spiritual
          guidance.
        </p>
      </div>

      {[
        {
          title: '1. Verified Consultations & Payment Authority',
          body: 'Only practitioners who pass Admin identity and lineage verification may appear publicly or accept paid consultations. Consultation states move to confirmed payment only after cryptographic server-side Razorpay verification.',
        },
        {
          title: '2. Authentic Reviews & Ethical Non-Coercion',
          body: 'Seeker reviews are strictly limited to completed, paid consultations. CosmicTantra does not permit fear-based upsells, fabricated remedies, or medical/legal diagnosis. Seekers experiencing emotional distress are guided directly to Tele-MANAS (14416).',
        },
      ].map((section) => (
        <section
          key={section.title}
          className="rounded-xl p-6 space-y-2"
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
            {section.title}
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
            {section.body}
          </p>
        </section>
      ))}

      <div className="flex flex-wrap gap-3">
        <ChitiLinkButton href="/" variant="outline" size="sm">
          Back to Home
        </ChitiLinkButton>
        <ChitiLinkButton href="/astrologers" variant="primary" size="sm">
          Browse Verified Astrologers
        </ChitiLinkButton>
      </div>
    </div>
  );
}
