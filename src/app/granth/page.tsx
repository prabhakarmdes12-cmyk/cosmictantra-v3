'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BookOpen, BookmarkCheck, Compass, Flame, Search, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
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
import {
  CONTENT_TYPE_LABELS,
  PLANNED_TRADITIONS,
  getGranthCatalog,
  migrateLegacyAartiStorage,
  readGranthNotesMap,
  readGranthProgressMap,
  searchGranthCatalog,
  type GranthCatalogWork,
  type GranthContentType,
  type GranthTraditionKey,
  type LocalPassageNote,
  type LocalReadingProgress,
} from '@/lib/granth/catalog';

const TRADITION_TABS: Array<{ key: 'ALL' | GranthTraditionKey; label: string; labelHi: string }> = [
  { key: 'ALL', label: 'All Traditions', labelHi: 'समग्र' },
  { key: 'UPANISHADS', label: 'Upanishads', labelHi: 'उपनिषद्' },
  { key: 'DARSHANA', label: 'Darshana', labelHi: 'दर्शन' },
  { key: 'ITIHASA', label: 'Itihasa', labelHi: 'इतिहास' },
  { key: 'BHAKTI', label: 'Bhakti & Chalisas', labelHi: 'भक्ति' },
  { key: 'STOTRA', label: 'Stotra & Aarti', labelHi: 'स्तोत्र एवं आरती' },
  { key: 'VEDAS', label: 'Vedas & Suktas', labelHi: 'वेद' },
  { key: 'PURANAS', label: 'Puranas (Excerpts)', labelHi: 'पुराण' },
];

const COMPLETENESS_FILTERS = [
  { key: 'ALL', label: 'All Works' },
  { key: 'COMPLETE_FOR_EDITION', label: 'Complete for Edition' },
  { key: 'CURATED_HYMN', label: 'Daily Hymns & Stotras' },
  { key: 'FRAGMENTARY', label: 'Selected Excerpts (Fragmentary)' },
] as const;

const CONTENT_TYPE_FILTERS: Array<'ALL' | GranthContentType> = [
  'ALL',
  'SCRIPTURE',
  'AARTI',
  'STOTRA',
  'CHALISA',
  'STUTI',
  'SUKTA',
  'MANTRA',
  'BHAJAN',
];

function parseQuickVerseQuery(q: string): { bookId: string; chapter?: number; verse?: number } | null {
  const norm = q
    .trim()
    .replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
  const gitaMatch = /^(?:gita|geeta|bhagavad[- ]?gita|गीता|श्रीमद्भगवद्गीता)\s+(\d{1,2})\s*[.:]\s*(\d{1,3})$/i.exec(norm);
  if (gitaMatch) {
    return { bookId: 'bhagavad-gita', chapter: Number(gitaMatch[1]), verse: Number(gitaMatch[2]) };
  }
  const chOnly = /^(?:gita|geeta|गीता)\s+(?:ch(?:apter)?|अध्याय)?\s*(\d{1,2})$/i.exec(norm);
  if (chOnly) {
    return { bookId: 'bhagavad-gita', chapter: Number(chOnly[1]) };
  }
  return null;
}

function completenessBadgeVariant(w: GranthCatalogWork): 'success' | 'info' | 'warning' {
  if (w.completeness === 'COMPLETE_FOR_EDITION') return 'success';
  if (w.completeness === 'CURATED_HYMN') return 'info';
  return 'warning';
}

function GranthLibraryInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTradition = (searchParams.get('tradition') as GranthTraditionKey | null) || 'ALL';
  const initialType = (searchParams.get('type') as GranthContentType | null) || 'ALL';

  const catalog = useMemo(() => getGranthCatalog(), []);
  const [tradition, setTradition] = useState<'ALL' | GranthTraditionKey>(
    TRADITION_TABS.some((t) => t.key === initialTradition) ? initialTradition : 'ALL'
  );
  const [contentType, setContentType] = useState<'ALL' | GranthContentType>(
    CONTENT_TYPE_FILTERS.includes(initialType) ? initialType : 'ALL'
  );
  const [completenessFilter, setCompletenessFilter] = useState<(typeof COMPLETENESS_FILTERS)[number]['key']>('ALL');
  const [query, setQuery] = useState('');
  const [progressItems, setProgressItems] = useState<LocalReadingProgress[]>([]);
  const [savedNotes, setSavedNotes] = useState<LocalPassageNote[]>([]);

  useEffect(() => {
    migrateLegacyAartiStorage();
    const pMap = readGranthProgressMap();
    const sortedProgress = Object.values(pMap).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    setProgressItems(sortedProgress);

    const nMap = readGranthNotesMap();
    const sortedNotes = Object.values(nMap).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    setSavedNotes(sortedNotes);
  }, []);

  const quickJump = useMemo(() => parseQuickVerseQuery(query), [query]);

  const filteredWorks = useMemo(
    () =>
      searchGranthCatalog({
        query,
        tradition,
        contentType,
        completeness: completenessFilter,
      }),
    [completenessFilter, contentType, query, tradition]
  );

  return (
    <div className="space-y-8">
      {/* Sacred Editorial Library Masthead */}
      <section
        className="rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
        style={{
          background: 'linear-gradient(135deg, var(--ct-ivory-soft) 0%, var(--ct-sandstone) 100%)',
          border: '1px solid rgba(142, 111, 29, 0.36)',
          color: 'var(--color-text-primary)',
        }}
      >
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <ChitiBadge variant="warning">ग्रन्थ २.० · Verified Scripture &amp; Stotra Library</ChitiBadge>
            <ChitiBadge variant="info">{catalog.length} Source-Audited Works</ChitiBadge>
          </div>
          <h1
            className="text-2xl sm:text-4xl font-bold leading-tight"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Canonical Granths, Nitya Stotras &amp; Guided Study
          </h1>
          <p className="text-sm sm:text-base max-w-2xl" style={{ color: 'var(--color-text-secondary)' }}>
            Every text clearly separates original Sanskrit or Awadhi mūla from translations and discloses
            edition scope, verse count, and licensing honestly—zero fabricated verses.
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <ChitiLinkButton href="/granth/bhagavad-gita/read" variant="primary" size="md">
              Read Shrimad Bhagavad Gita →
            </ChitiLinkButton>
            <ChitiLinkButton href="/aarti-stotra" variant="secondary" size="md">
              <Flame size={15} className="mr-1.5" />
              Open Aarti &amp; Stotra Sanctuary →
            </ChitiLinkButton>
            <ChitiLinkButton href="/granth/adhyayan" variant="ghost" size="sm">
              Adhyayan Paths
            </ChitiLinkButton>
            <ChitiLinkButton href="/granth/my-study" variant="ghost" size="sm">
              My Study Vault
            </ChitiLinkButton>
            <ChitiLinkButton href="/kashi" variant="ghost" size="sm">
              Ask Kashi Sahayak →
            </ChitiLinkButton>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-4 relative min-h-[240px]">
          <img
            src="/images/darshan/ganga-aarti.jpg"
            alt="Sacred Lamps and Vedic Tradition in Kashi"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(90deg, var(--ct-sandstone) 0%, rgba(239, 231, 216, 0.15) 45%, transparent 100%)',
            }}
          />
        </div>
      </section>

      {/* Search & Quick Verse Reference Jump */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-8">
                <ChitiInput
                  label="Search Scripture or Jump by Reference (e.g. गीता 2.47, Ramcharitmanas, Chalisa)"
                  placeholder="Try: गीता 2.47, Gita 18.66, Hanuman Chalisa, Shiva Tandava..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="md:col-span-4">
                <ChitiSelect
                  label="Edition Scope"
                  value={completenessFilter}
                  onChange={(val) =>
                    setCompletenessFilter(val as (typeof COMPLETENESS_FILTERS)[number]['key'])
                  }
                  options={COMPLETENESS_FILTERS.map((cf) => ({
                    value: cf.key,
                    label: cf.label,
                  }))}
                />
              </div>
              {quickJump && (
                <div className="md:col-span-12">
                  <ChitiButton
                    variant="primary"
                    size="md"
                    onClick={() => {
                      const params = new URLSearchParams();
                      if (quickJump.chapter) params.set('section', `gita-ch-${quickJump.chapter}`);
                      if (quickJump.chapter && quickJump.verse) params.set('shloka', `${quickJump.chapter}.${quickJump.verse}`);
                      router.push(`/granth/${quickJump.bookId}/read?${params.toString()}`);
                    }}
                  >
                    <Search size={15} className="mr-1.5" />
                    Open Gita {quickJump.chapter}
                    {quickJump.verse ? `.${quickJump.verse}` : ''}
                  </ChitiButton>
                </div>
              )}
            </div>

            <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto pb-1 sm:pb-0 gap-2">
              {TRADITION_TABS.map((tab) => (
                <ChitiButton
                  key={tab.key}
                  size="sm"
                  className="shrink-0"
                  variant={tradition === tab.key ? 'primary' : 'secondary'}
                  onClick={() => setTradition(tab.key)}
                >
                  {tab.labelHi} · {tab.label}
                </ChitiButton>
              ))}
            </div>

            <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto pb-1 sm:pb-0 items-center gap-2 pt-0.5">
              <span className="text-xs font-medium shrink-0" style={{ color: 'var(--color-text-secondary)' }}>
                Type:
              </span>
              {CONTENT_TYPE_FILTERS.map((ct) => (
                <ChitiButton
                  key={ct}
                  size="sm"
                  className="shrink-0"
                  variant={contentType === ct ? 'primary' : 'outline'}
                  onClick={() => setContentType(ct)}
                >
                  {ct === 'ALL' ? 'All Types' : `${CONTENT_TYPE_LABELS[ct].hi} · ${CONTENT_TYPE_LABELS[ct].en}`}
                </ChitiButton>
              ))}
            </div>
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {/* Personal Reading Resume & Bookmarks Shelf */}
      {(progressItems.length > 0 || savedNotes.length > 0) && (
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="Continue Your Study"
            description="Locally preserved reading cursors, bookmarks, and personal study reflections."
            action={<ChitiBadge variant="info">{savedNotes.length} Saved Notes</ChitiBadge>}
          />
          <ChitiCard.Body>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {progressItems.slice(0, 3).map((item) => (
                <div
                  key={item.slug}
                  className="p-3.5 rounded-xl border flex flex-col justify-between gap-2"
                  style={{
                    background: 'var(--color-surface-2)',
                    borderColor: 'var(--color-border-subtle)',
                  }}
                >
                  <div>
                    <div className="text-xs font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                      Resume Reading
                    </div>
                    <div className="text-sm font-semibold mt-0.5">{item.title}</div>
                    <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                      {item.sectionTitle}
                      {item.shlokaNo ? ` · ${item.shlokaNo}` : ''}
                    </div>
                  </div>
                  <ChitiLinkButton
                    href={`/granth/${item.slug}/read?section=${encodeURIComponent(item.sectionId)}`}
                    variant="outline"
                    size="sm"
                  >
                    Resume →
                  </ChitiLinkButton>
                </div>
              ))}
              {savedNotes.slice(0, Math.max(0, 3 - progressItems.length)).map((note) => (
                <div
                  key={note.id}
                  className="p-3.5 rounded-xl border flex flex-col justify-between gap-2"
                  style={{
                    background: 'var(--color-surface-2)',
                    borderColor: 'var(--color-border-subtle)',
                  }}
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                      <BookmarkCheck size={13} />
                      <span>Saved Passage</span>
                    </div>
                    <div className="text-sm font-semibold mt-0.5 line-clamp-1">{note.bookTitle}</div>
                    <p className="text-xs line-clamp-2 mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                      {note.note || note.excerpt}
                    </p>
                  </div>
                  <ChitiLinkButton
                    href={`/granth/${note.slug}/read?section=${encodeURIComponent(note.sectionId)}`}
                    variant="outline"
                    size="sm"
                  >
                    Open Passage →
                  </ChitiLinkButton>
                </div>
              ))}
            </div>
          </ChitiCard.Body>
        </ChitiCard>
      )}

      {/* Main Corpus Catalog */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            className="text-xl sm:text-2xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Available Scriptures &amp; Devotional Canon ({filteredWorks.length})
          </h2>
          <ChitiLinkButton href="/panchang" variant="ghost" size="sm">
            <Sparkles size={14} className="mr-1" />
            Check Today&apos;s Panchang Vrat Readings
          </ChitiLinkButton>
        </div>

        {filteredWorks.length === 0 ? (
          <ChitiCard variant="outlined" padding="lg">
            <ChitiCard.Header
              title="No works match your current filter"
              description="Clear the search box or switch tradition filters to inspect all verified editions."
              action={
                <ChitiButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setTradition('ALL');
                    setContentType('ALL');
                    setCompletenessFilter('ALL');
                  }}
                >
                  Reset Filters
                </ChitiButton>
              }
            />
          </ChitiCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {filteredWorks.map((work) => (
              <ChitiCard key={work.slug} variant="outlined" padding="md" className="h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <ChitiBadge variant={completenessBadgeVariant(work)}>
                      {work.completeness === 'COMPLETE_FOR_EDITION'
                        ? 'Complete Edition'
                        : work.completeness === 'CURATED_HYMN'
                          ? 'Curated Hymn'
                          : 'Fragmentary Excerpt'}
                    </ChitiBadge>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ChitiBadge variant="info">{CONTENT_TYPE_LABELS[work.contentType].en}</ChitiBadge>
                      <ChitiBadge variant="default">{work.tradition}</ChitiBadge>
                      {work.videoId && <ChitiBadge variant="warning">Sacred Voice</ChitiBadge>}
                    </div>
                  </div>

                  <div>
                    <h3
                      className="text-lg font-bold leading-snug"
                      style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                    >
                      {work.title}
                    </h3>
                    <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                      {work.subtitle}
                    </p>
                  </div>

                  <div
                    className="p-2.5 rounded-lg text-[11px] space-y-1 border"
                    style={{
                      background: 'var(--color-surface-2)',
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                      {work.completenessLabel}
                    </div>
                    <div>
                      <strong>Translation:</strong>{' '}
                      {work.hasHindi ? 'Original Mūla + Hindi Meaning' : 'Original Mūla Only (No Hindi stored yet)'}
                    </div>
                    <div className="flex items-center gap-1">
                      <Volume2 size={12} />
                      <span>Device Read-Aloud Available (Web Speech)</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t flex flex-wrap gap-2" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  <ChitiLinkButton href={`/granth/${work.slug}/read`} variant="primary" size="sm" className="flex-1">
                    <BookOpen size={14} className="mr-1.5" />
                    Read Now
                  </ChitiLinkButton>
                  <ChitiLinkButton href={`/granth/${work.slug}`} variant="outline" size="sm">
                    Edition &amp; Rights
                  </ChitiLinkButton>
                </div>
              </ChitiCard>
            ))}
          </div>
        )}
      </div>

      {/* Honest Roadmap Preview for Queued Traditions (Zero Placeholder Scriptures) */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Planned Granth 2.0 Traditions (Verification Roadmap)"
          description="Only source-verified, rights-cleared works enter the live library above. These classical traditions are scheduled for controlled editorial ingestion."
          action={<ChitiBadge variant="info">Quality-First Curation</ChitiBadge>}
        />
        <ChitiCard.Body>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {PLANNED_TRADITIONS.map((pt) => (
              <div
                key={pt.key}
                className="p-3 rounded-xl border space-y-1"
                style={{
                  background: 'var(--color-surface-2)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                    {pt.labelHi} · {pt.labelEn}
                  </span>
                  <Compass size={13} style={{ color: 'var(--color-text-secondary)' }} />
                </div>
                <p style={{ color: 'var(--color-text-secondary)' }}>{pt.queuedWorks}</p>
              </div>
            ))}
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {/* Provenance & Licensing Integrity Note */}
      <ChitiAlert
        variant="info"
        title="Scripture Provenance & Commercial Rights Integrity"
        description="Unlicensed contemporary collections remain quarantined until signed rights records exist, and incomplete Purana excerpts display explicit Fragmentary badges rather than claiming completeness."
      />
      <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
        <ShieldCheck size={14} style={{ color: 'var(--color-status-success)' }} />
        <span>
          Citation-grounded lookups powered deterministically by CosmicTantra Granth Registry (`src/lib/granth`).
        </span>
      </div>
    </div>
  );
}

export default function GranthLibraryPage() {
  return (
    <Suspense fallback={<ChitiSkeleton variant="rectangular" height={340} />}>
      <GranthLibraryInner />
    </Suspense>
  );
}
