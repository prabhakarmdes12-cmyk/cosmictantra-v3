'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, BookOpen, ShieldCheck } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiCard,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import {
  loadCatalogWorkContent,
  readGranthProgressMap,
  type LoadedGranthWork,
  type LocalReadingProgress,
} from '@/lib/granth/catalog';

export default function GranthWorkOverviewPage() {
  const params = useParams<{ bookId: string }>();
  const bookId = decodeURIComponent(params.bookId || '');

  const [loading, setLoading] = useState(true);
  const [work, setWork] = useState<LoadedGranthWork | null>(null);
  const [progress, setProgress] = useState<LocalReadingProgress | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadCatalogWorkContent(bookId)
      .then((res) => {
        if (!active) return;
        setWork(res);
        const pMap = readGranthProgressMap();
        setProgress(pMap[bookId] ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <ChitiSkeleton variant="rectangular" height={180} />
        <ChitiSkeleton variant="rectangular" height={280} />
      </div>
    );
  }

  if (!work) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <ChitiAlert
          variant="warning"
          title="Scripture Edition Not Stored"
          description={`"${bookId}" is not in the active verified Granth catalog. Quarantined or unverified manuscripts are not served publicly.`}
        />
        <ChitiLinkButton href="/granth" variant="primary" size="sm">
          ← Back to Granth Library
        </ChitiLinkButton>
      </div>
    );
  }

  const { meta, sections } = work;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/granth"
          className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
          style={{ color: 'var(--color-brand-primary)' }}
        >
          <ArrowLeft size={15} />
          <span>Back to Granth Library</span>
        </Link>
        <div className="flex flex-wrap gap-2">
          <ChitiBadge variant={meta.completeness === 'FRAGMENTARY' ? 'warning' : 'success'}>
            {meta.completenessLabel}
          </ChitiBadge>
          <ChitiBadge variant="info">{meta.tradition}</ChitiBadge>
        </div>
      </div>

      {/* Overview Header */}
      <ChitiCard variant="elevated" padding="lg">
        <div className="space-y-4">
          <div className="space-y-2">
            <h1
              className="text-2xl sm:text-4xl font-bold"
              style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
            >
              {meta.title}
            </h1>
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
              <strong>Attribution:</strong> {meta.source}
            </p>
            {work.description && (
              <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                {work.description}
              </p>
            )}
          </div>

          {meta.completeness === 'FRAGMENTARY' && (
            <ChitiAlert
              variant="warning"
              title="Fragmentary Excerpt Edition (Not Full Text)"
              description={meta.rightsSummary}
            />
          )}

          {meta.completeness !== 'FRAGMENTARY' && (
            <div
              className="p-3.5 rounded-xl border text-xs space-y-1.5"
              style={{
                background: 'var(--color-surface-2)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-text-secondary)',
              }}
            >
              <div className="flex flex-wrap items-center gap-2 font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                <ShieldCheck size={14} style={{ color: 'var(--color-status-success)' }} />
                <span>Edition Provenance &amp; Rights Disclosure</span>
              </div>
              <div>
                <strong>Edition ID:</strong> <code className="font-mono">{meta.editionId}</code>
              </div>
              <div>
                <strong>Rights &amp; Completeness Note:</strong> {meta.rightsSummary}
              </div>
              <div>
                <strong>Available Text Layers:</strong> Original Devanagari Mūla
                {meta.hasHindi ? ' + Hindi Translation (Anuvāda)' : ' only (no Hindi translation stored)'}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            {progress ? (
              <ChitiLinkButton
                href={`/granth/${meta.slug}/read?section=${encodeURIComponent(progress.sectionId)}`}
                variant="primary"
                size="md"
              >
                <BookOpen size={15} className="mr-1.5" />
                Resume: {progress.sectionTitle}
              </ChitiLinkButton>
            ) : (
              <ChitiLinkButton href={`/granth/${meta.slug}/read`} variant="primary" size="md">
                <BookOpen size={15} className="mr-1.5" />
                Start Reading
              </ChitiLinkButton>
            )}
            <ChitiLinkButton href="/kashi" variant="outline" size="md">
              Ask Kashi Sahayak
            </ChitiLinkButton>
          </div>
        </div>
      </ChitiCard>

      {/* Chapters / Kandas / Sections Table of Contents */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title={`Chapters & Sections (${sections.length})`}
          description={`Total stored entries: ${meta.rows}`}
        />
        <ChitiCard.Body>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sections.map((sec, idx) => (
              <Link
                key={sec.id}
                href={`/granth/${meta.slug}/read?section=${encodeURIComponent(sec.id)}`}
                className="p-3.5 rounded-xl border flex items-center justify-between gap-3 hover:opacity-95 transition-all"
                style={{
                  background: 'var(--color-surface-1)',
                  borderColor: 'var(--color-border-subtle)',
                  textDecoration: 'none',
                }}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
                    Section {idx + 1}
                  </div>
                  <div
                    className="text-sm font-bold truncate"
                    style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                  >
                    {sec.title}
                  </div>
                  {sec.subtitle && (
                    <div className="text-xs truncate" style={{ color: 'var(--color-text-secondary)' }}>
                      {sec.subtitle}
                    </div>
                  )}
                </div>
                <ChitiBadge variant="default">{sec.passages.length} rows</ChitiBadge>
              </Link>
            ))}
          </div>
        </ChitiCard.Body>
      </ChitiCard>
    </div>
  );
}
