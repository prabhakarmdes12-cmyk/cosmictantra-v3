'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Bell,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  Copy,
  Flame,
  Play,
  Repeat,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { useShravan, type RepeatLoopTarget } from '@/components/granth/ShravanContext';
import { KashiGranthDrawer, type KashiCompanionTarget } from '@/components/granth/KashiGranthDrawer';
import { SacredVocalRenditionCard } from '@/components/granth/SacredVocalRenditionCard';
import { playBell, playConch, playTick } from '@/lib/chitiAudio';
import {
  CONTENT_TYPE_LABELS,
  loadCatalogWorkContent,
  migrateLegacyAartiStorage,
  readGranthNotesMap,
  saveGranthProgress,
  searchGranthCatalog,
  upsertGranthNote,
  type DeityGroup,
  type GranthContentType,
  type LoadedGranthWork,
  type LocalPassageNote,
} from '@/lib/granth/catalog';

const DEVOTIONAL_TYPE_FILTERS: Array<{ key: 'ALL' | GranthContentType; label: string }> = [
  { key: 'ALL', label: 'All Devotional' },
  { key: 'AARTI', label: 'आरती · Aarti' },
  { key: 'STOTRA', label: 'स्तोत्र · Stotra' },
  { key: 'CHALISA', label: 'चालीसा · Chalisa' },
  { key: 'STUTI', label: 'स्तुति · Stuti' },
  { key: 'SUKTA', label: 'सूक्त · Sukta' },
  { key: 'MANTRA', label: 'मन्त्र · Mantra' },
  { key: 'BHAJAN', label: 'भजन · Bhajan' },
];

const DEITY_FILTERS: Array<'ALL' | DeityGroup> = [
  'ALL',
  'Shiva',
  'Vishnu & Krishna',
  'Rama',
  'Hanuman',
  'Devi & Shakti',
  'Ganesha',
  'Surya',
  'Shani',
];

const REPEAT_COUNTS: RepeatLoopTarget[] = [1, 3, 11, 21, 108];

function AartiStotraSanctuaryInner() {
  const searchParams = useSearchParams();
  const initialSlugParam = searchParams.get('item') || '';

  const [typeFilter, setTypeFilter] = useState<'ALL' | GranthContentType>('ALL');
  const [deityFilter, setDeityFilter] = useState<'ALL' | DeityGroup>('ALL');
  const [query, setQuery] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlugParam || 'hanuman-chalisa');

  const [loadingWork, setLoadingWork] = useState(true);
  const [activeWork, setActiveWork] = useState<LoadedGranthWork | null>(null);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [readingMode, setReadingMode] = useState<'full' | 'paginated'>('full');
  const [showHindi, setShowHindi] = useState(true);
  const [fontScale, setFontScale] = useState<'normal' | 'large' | 'xlarge'>('large');
  const [japaRepeat, setJapaRepeat] = useState<RepeatLoopTarget>(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notesMap, setNotesMap] = useState<Record<string, LocalPassageNote>>({});
  const [companionTarget, setCompanionTarget] = useState<KashiCompanionTarget | null>(null);

  const shravan = useShravan();

  useEffect(() => {
    migrateLegacyAartiStorage();
    setNotesMap(readGranthNotesMap());
  }, []);

  const filteredList = useMemo(() => {
    const items = searchGranthCatalog({
      devotionalOnly: true,
      contentType: typeFilter,
      deityGroup: deityFilter,
      query,
    });
    return [...items].sort((a, b) => {
      if (a.slug === 'hanuman-chalisa' && b.slug !== 'hanuman-chalisa') return -1;
      if (b.slug === 'hanuman-chalisa' && a.slug !== 'hanuman-chalisa') return 1;
      const rank = (w: typeof a) =>
        w.completeness === 'FRAGMENTARY' ? 2 : w.contentType === 'SCRIPTURE' ? 1 : 0;
      return rank(a) - rank(b);
    });
  }, [deityFilter, query, typeFilter]);

  useEffect(() => {
    if (initialSlugParam) {
      setSelectedSlug(initialSlugParam);
    }
  }, [initialSlugParam]);

  useEffect(() => {
    if (filteredList.length > 0 && !filteredList.some((w) => w.slug === selectedSlug)) {
      setSelectedSlug(filteredList[0].slug);
    }
  }, [filteredList, selectedSlug]);

  useEffect(() => {
    if (!selectedSlug) return;
    let active = true;
    setLoadingWork(true);
    loadCatalogWorkContent(selectedSlug)
      .then((loaded) => {
        if (!active) return;
        setActiveWork(loaded);
        setActiveSectionIdx(0);
        if (loaded && loaded.sections.length > 0 && loaded.sections[0].passages.length > 0) {
          saveGranthProgress({
            slug: loaded.meta.slug,
            title: loaded.meta.title,
            sectionId: loaded.sections[0].id,
            sectionTitle: loaded.sections[0].title,
            passageKey: loaded.sections[0].passages[0].key,
            shlokaNo: loaded.sections[0].passages[0].shlokaNo,
            updatedAt: new Date().toISOString(),
          });
        }
      })
      .finally(() => {
        if (active) setLoadingWork(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSlug]);

  const sectionsToRender = useMemo(() => {
    if (!activeWork) return [];
    if (readingMode === 'full') return activeWork.sections;
    const single = activeWork.sections[activeSectionIdx] ?? activeWork.sections[0];
    return single ? [single] : [];
  }, [activeSectionIdx, activeWork, readingMode]);

  const handleCopyFullComposition = () => {
    if (!activeWork) return;
    const lines: string[] = [activeWork.meta.title, `${activeWork.meta.source}\n`];
    for (const sec of activeWork.sections) {
      lines.push(`\n--- ${sec.title} ---\n`);
      for (const p of sec.passages) {
        if (p.shlokaNo) lines.push(`[${p.shlokaNo}]`);
        lines.push(p.original);
        if (showHindi && p.hindi) lines.push(`भावार्थ: ${p.hindi}`);
        lines.push('');
      }
    }
    lines.push(`— Edition: ${activeWork.meta.editionId}`);
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopiedKey(`full:${activeWork.meta.slug}`);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleToggleBookmark = (sectionId: string, key: string, shlokaNo: string | undefined, original: string) => {
    if (!activeWork) return;
    const noteId = `${activeWork.meta.slug}:${key}`;
    const existing = notesMap[noteId];
    const next = upsertGranthNote({
      id: noteId,
      slug: activeWork.meta.slug,
      bookTitle: activeWork.meta.title,
      sectionId,
      passageKey: key,
      shlokaNo,
      excerpt: original.slice(0, 140),
      bookmarked: !(existing?.bookmarked ?? false),
      note: existing?.note ?? '',
      updatedAt: new Date().toISOString(),
    });
    setNotesMap({ ...next });
  };

  const handlePlayComposition = (startSectionId?: string, startKey?: string) => {
    if (!activeWork) return;
    const flatItems = activeWork.sections.flatMap((sec) =>
      sec.passages.map((p) => ({
        key: p.key,
        label: p.shlokaNo || sec.title,
        original: p.original,
        hindi: p.hindi,
      }))
    );
    const idx = startKey ? Math.max(0, flatItems.findIndex((i) => i.key === startKey)) : 0;
    shravan.playQueue(
      {
        slug: activeWork.meta.slug,
        title: activeWork.meta.title,
        sectionId: startSectionId || activeWork.sections[0]?.id || '',
        sectionTitle: activeWork.sections[0]?.title || activeWork.meta.titleEn,
        editionId: activeWork.meta.editionId,
      },
      flatItems,
      idx,
      { includeMeaning: showHindi, repeatTarget: japaRepeat }
    );
  };

  const fontPx = fontScale === 'normal' ? 16 : fontScale === 'xlarge' ? 23 : 19;

  return (
    <div className="space-y-6 pb-16">
      {/* Devotional Sanctuary Header */}
      <section
        className="rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
        style={{
          background: 'linear-gradient(135deg, #FAF1E2 0%, #EFE2C8 100%)',
          border: '1px solid rgba(142, 111, 29, 0.36)',
          color: '#2B1636',
        }}
      >
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-center space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <ChitiBadge variant="warning">आरती, चालीसा व स्तोत्र साधना · Devotional Sanctuary</ChitiBadge>
            <ChitiBadge variant="info">Unified with Granth 2.0 Catalog</ChitiBadge>
          </div>
          <h1
            className="text-2xl sm:text-4xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: '#2B1636' }}
          >
            Aarti, Stotra, Chalisa &amp; Daily Worship Reader
          </h1>
          <p className="text-sm sm:text-base max-w-2xl" style={{ color: '#5A465F' }}>
            Search devotional hymns by deity, read uninterrupted in Akhanda scroll or verse focus,
            toggle clean chanting lyrics, repeat mantras up to 108 times, and trace scriptural roots with Kashi.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <ChitiLinkButton href="/granth" variant="outline" size="sm">
              <BookOpen size={14} className="mr-1.5" />
              All Scriptures &amp; Granths
            </ChitiLinkButton>
            <ChitiButton
              variant="secondary"
              size="sm"
              onClick={() => playBell()}
              title="Sound Opening Temple Bell"
            >
              <Bell size={14} className="mr-1" />
              Bell
            </ChitiButton>
            <ChitiButton
              variant="secondary"
              size="sm"
              onClick={() => playConch()}
              title="Sound Sacred Shankh"
            >
              <Flame size={14} className="mr-1" />
              Shankh
            </ChitiButton>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-4 relative min-h-[210px]">
          <img
            src="/images/darshan/ganga-aarti.jpg"
            alt="Evening Ganga Aarti Lamps"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(90deg, #EFE2C8 0%, rgba(239, 226, 200, 0.15) 45%, transparent 100%)',
            }}
          />
        </div>
      </section>

      {/* Search & Faceted Discovery Filters */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <div className="space-y-3">
            <ChitiInput
              label="Search Aarti, Stotra, Deity, Festival or Lyrics"
              placeholder="Search Hanuman Chalisa, Shiva Tandava, Lakshmi Aarti, Makar Sankranti..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <div className="flex flex-wrap gap-1.5">
              {DEVOTIONAL_TYPE_FILTERS.map((tf) => (
                <ChitiButton
                  key={tf.key}
                  size="sm"
                  variant={typeFilter === tf.key ? 'primary' : 'secondary'}
                  onClick={() => {
                    playTick();
                    setTypeFilter(tf.key);
                  }}
                >
                  {tf.label}
                </ChitiButton>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-medium mr-1" style={{ color: 'var(--color-text-secondary)' }}>
                Deity:
              </span>
              {DEITY_FILTERS.map((df) => (
                <ChitiButton
                  key={df}
                  size="sm"
                  variant={deityFilter === df ? 'primary' : 'outline'}
                  onClick={() => setDeityFilter(df)}
                >
                  {df === 'ALL' ? 'All Deities' : df}
                </ChitiButton>
              ))}
            </div>
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {/* Master-Detail Devotional Picker + Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Rail: Filtered Compositions */}
        <div className="lg:col-span-4 space-y-2">
          <div className="flex items-center justify-between text-xs px-1" style={{ color: 'var(--color-text-secondary)' }}>
            <span className="font-semibold uppercase tracking-wider">
              Select Composition ({filteredList.length})
            </span>
          </div>

          {filteredList.length === 0 ? (
            <ChitiCard variant="outlined" padding="md">
              <ChitiCard.Header
                title="No compositions found"
                description="Reset search or choose All Deities."
              />
            </ChitiCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 max-h-[540px] overflow-y-auto pr-1">
              {filteredList.map((item) => {
                const isSelected = item.slug === selectedSlug;
                const typeMeta = CONTENT_TYPE_LABELS[item.contentType];
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => {
                      playTick();
                      setSelectedSlug(item.slug);
                    }}
                    className="p-3 rounded-xl border text-left transition-all space-y-1"
                    style={{
                      background: isSelected
                        ? 'color-mix(in srgb, var(--color-brand-primary) 10%, var(--color-surface-1))'
                        : 'var(--color-surface-1)',
                      borderColor: isSelected ? 'var(--color-brand-primary)' : 'var(--color-border-subtle)',
                      borderWidth: isSelected ? '2px' : '1px',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: 'var(--ct-gold-accent)' }}
                      >
                        {typeMeta.hi} · {item.deityGroup}
                      </span>
                      {item.completeness === 'FRAGMENTARY' && (
                        <ChitiBadge variant="warning" size="sm">
                          Excerpts
                        </ChitiBadge>
                      )}
                    </div>
                    <div
                      className="text-sm font-bold leading-snug"
                      style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                    >
                      {item.title}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Stage: Devotional Worship Reader */}
        <div className="lg:col-span-8 space-y-4">
          {loadingWork ? (
            <ChitiSkeleton variant="rectangular" height={420} />
          ) : activeWork ? (
            <ChitiCard variant="elevated" padding="md">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ChitiBadge variant="info">{activeWork.meta.contentType}</ChitiBadge>
                      <ChitiBadge variant="default">{activeWork.meta.deityGroup}</ChitiBadge>
                      {activeWork.meta.completeness === 'FRAGMENTARY' && (
                        <ChitiBadge variant="warning">Selected Excerpts Only</ChitiBadge>
                      )}
                    </div>
                    <h2
                      className="text-xl sm:text-3xl font-bold"
                      style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                    >
                      {activeWork.meta.title}
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                      {activeWork.meta.source}
                    </p>
                  </div>

                  <ChitiLinkButton href={`/granth/${encodeURIComponent(activeWork.meta.slug)}`} variant="outline" size="sm">
                    Edition &amp; Provenance
                  </ChitiLinkButton>
                </div>

                {activeWork.description && (
                  <p
                    className="p-3 rounded-xl text-xs leading-relaxed border"
                    style={{
                      background: 'var(--color-surface-2)',
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    {activeWork.description}
                  </p>
                )}

                <SacredVocalRenditionCard
                  videoId={activeWork.meta.videoId}
                  title={activeWork.meta.title}
                  source={activeWork.meta.source}
                />

                {/* Devotional Toolbar: Chant Loop, Playback, Akhanda Scroll, Lyrics Only, Copy Full */}
                <div
                  className="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3"
                  style={{
                    background: 'var(--color-surface-2)',
                    borderColor: 'var(--color-border-subtle)',
                  }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <ChitiButton
                      variant="primary"
                      size="sm"
                      onClick={() => handlePlayComposition()}
                    >
                      <Play size={13} className="mr-1" />
                      Chant Full Hymn
                    </ChitiButton>

                    <div className="inline-flex items-center rounded-lg border px-1.5 py-1 gap-1 text-xs" style={{ borderColor: 'var(--color-border-subtle)', background: 'var(--color-surface-1)' }}>
                      <Repeat size={12} style={{ color: 'var(--ct-gold-accent)' }} />
                      {REPEAT_COUNTS.map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => {
                            setJapaRepeat(cnt);
                            shravan.setRepeatTarget(cnt);
                          }}
                          className="px-1.5 py-0.5 rounded text-[11px] font-semibold"
                          style={{
                            background: japaRepeat === cnt ? 'var(--color-brand-primary)' : 'transparent',
                            color: japaRepeat === cnt ? '#FFFFFF' : 'var(--color-text-secondary)',
                          }}
                        >
                          {cnt}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <ChitiButton
                      size="sm"
                      variant={showHindi ? 'secondary' : 'outline'}
                      onClick={() => setShowHindi((s) => !s)}
                    >
                      {showHindi ? 'Meaning ON' : 'Lyrics Only'}
                    </ChitiButton>
                    <ChitiButton
                      size="sm"
                      variant={readingMode === 'full' ? 'secondary' : 'outline'}
                      onClick={() => setReadingMode((m) => (m === 'full' ? 'paginated' : 'full'))}
                    >
                      {readingMode === 'full' ? 'Akhanda Scroll' : 'By Section'}
                    </ChitiButton>
                    <div className="inline-flex rounded-lg border p-0.5" style={{ borderColor: 'var(--color-border-subtle)' }}>
                      {(['normal', 'large', 'xlarge'] as const).map((sz, i) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setFontScale(sz)}
                          className="px-2 py-0.5 rounded text-xs font-bold"
                          style={{
                            background: fontScale === sz ? 'var(--color-brand-primary)' : 'transparent',
                            color: fontScale === sz ? '#FFFFFF' : 'var(--color-text-secondary)',
                          }}
                        >
                          {i === 0 ? 'A' : i === 1 ? 'A+' : 'A++'}
                        </button>
                      ))}
                    </div>
                    <ChitiButton size="sm" variant="outline" onClick={handleCopyFullComposition}>
                      {copiedKey === `full:${activeWork.meta.slug}` ? (
                        <>
                          <Check size={13} className="mr-1" />
                          Copied All
                        </>
                      ) : (
                        <>
                          <Copy size={13} className="mr-1" />
                          Copy Full Text
                        </>
                      )}
                    </ChitiButton>
                  </div>
                </div>

                {/* Section Switcher when in paginated mode */}
                {readingMode === 'paginated' && activeWork.sections.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeWork.sections.map((sec, idx) => (
                      <ChitiButton
                        key={sec.id}
                        size="sm"
                        variant={activeSectionIdx === idx ? 'primary' : 'outline'}
                        onClick={() => setActiveSectionIdx(idx)}
                      >
                        {sec.title}
                      </ChitiButton>
                    ))}
                  </div>
                )}

                {/* Verses / Stanzas */}
                <div className="space-y-4">
                  {sectionsToRender.map((sec) => (
                    <div key={sec.id} className="space-y-3">
                      <h3
                        className="text-base font-bold pb-1 border-b"
                        style={{
                          fontFamily: 'var(--font-editorial)',
                          color: 'var(--color-brand-primary)',
                          borderColor: 'var(--color-border-subtle)',
                        }}
                      >
                        {sec.title}
                      </h3>

                      {sec.passages.map((p) => {
                        const isActiveInShravan = shravan.currentItem?.key === p.key && shravan.isPlaying;
                        const noteId = `${activeWork.meta.slug}:${p.key}`;
                        const isBookmarked = Boolean(notesMap[noteId]?.bookmarked);

                        return (
                          <div
                            key={p.key}
                            className="p-4 rounded-xl border space-y-2.5 transition-all"
                            style={{
                              background: 'var(--color-surface-2)',
                              borderColor: isActiveInShravan
                                ? 'var(--color-brand-primary)'
                                : 'var(--color-border-subtle)',
                              borderWidth: isActiveInShravan ? '2px' : '1px',
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <ChitiBadge variant={isActiveInShravan ? 'success' : 'info'}>
                                {p.shlokaNo || sec.title}
                              </ChitiBadge>

                              <div className="flex items-center gap-1">
                                <ChitiButton
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handlePlayComposition(sec.id, p.key)}
                                  title="Listen from this stanza"
                                >
                                  <Volume2 size={14} />
                                </ChitiButton>
                                <ChitiButton
                                  size="sm"
                                  variant={isBookmarked ? 'secondary' : 'ghost'}
                                  onClick={() => handleToggleBookmark(sec.id, p.key, p.shlokaNo, p.original)}
                                  aria-label="Toggle Devotional Bookmark"
                                >
                                  {isBookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                                </ChitiButton>
                                <ChitiButton
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    setCompanionTarget({
                                      bookId: activeWork.meta.slug,
                                      bookTitle: activeWork.meta.title,
                                      editionId: activeWork.meta.editionId,
                                      sectionId: sec.id,
                                      sectionTitle: sec.title,
                                      passageKey: p.key,
                                      shlokaNo: p.shlokaNo,
                                      original: p.original,
                                      hindi: p.hindi,
                                    })
                                  }
                                >
                                  <Sparkles size={13} className="mr-1" />
                                  Ask Kashi
                                </ChitiButton>
                              </div>
                            </div>

                            <div
                              className="whitespace-pre-line leading-relaxed font-semibold"
                              style={{
                                fontFamily: "'Noto Serif Devanagari Local', var(--font-editorial)",
                                fontSize: `${fontPx}px`,
                                color: 'var(--color-text-primary)',
                              }}
                            >
                              {p.original}
                            </div>

                            {showHindi && p.hindi?.trim() && (
                              <div
                                className="text-sm leading-relaxed pt-2 border-t"
                                style={{
                                  borderColor: 'var(--color-border-subtle)',
                                  color: 'var(--color-text-secondary)',
                                }}
                              >
                                <span
                                  className="block text-[10px] font-bold uppercase tracking-wider mb-0.5"
                                  style={{ color: 'var(--ct-gold-accent)' }}
                                >
                                  भावार्थ / Meaning
                                </span>
                                {p.hindi}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Variants & Cross-References to Canonical Granths */}
                {(activeWork.meta.variants?.length || activeWork.meta.crossReferences?.length) && (
                  <div
                    className="pt-4 mt-4 border-t grid grid-cols-1 md:grid-cols-2 gap-4 text-xs"
                    style={{ borderColor: 'var(--color-border-subtle)' }}
                  >
                    {activeWork.meta.variants && activeWork.meta.variants.length > 0 && (
                      <div className="space-y-2">
                        <div className="font-bold uppercase tracking-wider" style={{ color: 'var(--ct-gold-accent)' }}>
                          Preserved Textual Variants (Never Merged)
                        </div>
                        {activeWork.meta.variants.map((v) => (
                          <div key={v.witnessLabel} className="p-2.5 rounded-lg border" style={{ background: 'var(--color-surface-2)', borderColor: 'var(--color-border-subtle)' }}>
                            <div className="font-semibold">{v.witnessLabel}</div>
                            <div className="italic mt-0.5">{v.openingLine}</div>
                            <div className="mt-1" style={{ color: 'var(--color-text-secondary)' }}>{v.differenceNote}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeWork.meta.crossReferences && activeWork.meta.crossReferences.length > 0 && (
                      <div className="space-y-2">
                        <div className="font-bold uppercase tracking-wider" style={{ color: 'var(--ct-gold-accent)' }}>
                          Connected Scriptures &amp; Worship
                        </div>
                        {activeWork.meta.crossReferences.map((cr) => (
                          <Link
                            key={cr.targetSlug}
                            href={`/granth/${encodeURIComponent(cr.targetSlug)}/read`}
                            className="block p-2.5 rounded-lg border hover:opacity-90"
                            style={{ background: 'var(--color-surface-2)', borderColor: 'var(--color-border-subtle)' }}
                          >
                            <div className="font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
                              {cr.targetTitle} →
                            </div>
                            <div style={{ color: 'var(--color-text-secondary)' }}>{cr.note}</div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </ChitiCard>
          ) : (
            <ChitiAlert variant="warning" title="Select a devotional composition" description="Choose an Aarti, Stotra, or Chalisa from the list." />
          )}
        </div>
      </div>

      <KashiGranthDrawer target={companionTarget} onClose={() => setCompanionTarget(null)} />
    </div>
  );
}

export default function AartiStotraSanctuaryPage() {
  return (
    <Suspense fallback={<ChitiSkeleton variant="rectangular" height={360} />}>
      <AartiStotraSanctuaryInner />
    </Suspense>
  );
}
