import React from 'react';
import type { Metadata } from 'next';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export const metadata: Metadata = {
  title: 'Privacy & Family Birth Profile Consent',
  description:
    'How CosmicTantra protects birth profiles, private KYC verification documents, consultation notes, and explicit seeker consent.',
};

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1
          className="text-3xl font-bold"
          style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-brand-primary)' }}
        >
          Privacy, Family Birth Vaults &amp; Revocable Consent
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          CosmicTantra isolates every seeker&apos;s birth profiles, practitioner verification documents,
          and consultation deliverables by strict server-side ownership checks.
        </p>
      </div>

      {[
        {
          title: '1. Personal Jyotish Ownership (PJOS)',
          body: 'Birth dates, exact times, places, and calculated Kundli snapshots are scoped to your verified account. Cross-account access is rejected at the API layer (403 Forbidden), and family profiles may only be shared with an astrologer via explicit, revocable consent.',
        },
        {
          title: '2. Practitioner Verification Documents',
          body: 'Government ID and lineage certificates uploaded by astrologers reside in private server storage outside public static directories and are accessible only to the submitting applicant and authorized reviewers.',
        },
        {
          title: '3. Kashi Handover & Session Notes',
          body: 'When booking a scholar from Kashi Sahayak, conversation context is only attached if you explicitly approve handover—and you may revoke consent at any time. Private practitioner session notes remain confidential unless explicitly published as seeker deliverables.',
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
        <ChitiLinkButton href="/profiles" variant="primary" size="sm">
          Manage Birth Profiles
        </ChitiLinkButton>
      </div>
    </div>
  );
}
