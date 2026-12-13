'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiSelect,
  ChitiSkeleton,
  ChitiTextarea,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { useShravan } from '@/components/granth/ShravanContext';
import { KashiGranthDrawer, type KashiCompanionTarget } from '@/components/granth/KashiGranthDrawer';
import { SacredVocalRenditionCard } from '@/components/granth/SacredVocalRenditionCard';
import {
  loadCatalogWorkContent,
  migrateLegacyAartiStorage,
  readGranthNotesMap,
  saveGranthProgress,
  upsertGranthNote,
  type LoadedGranthWork,
  type LocalPassageNote,
} from '@/lib/granth/catalog';

const FONT_SIZES = [
  { key: 'sm', label: 'Compact', px: 16 },
  { key: 'md', label: 'Editorial', px: 19 },
  { key: 'lg', label: 'Large', px: 23 },
] as const;

function GranthReaderInner() {
  const params = useParams<{ bookId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();

  const bookId = decodeURIComponent(params.bookId || '');
  const initialSectionParam = searchParams.get('section') || '';
  const targetShlokaParam = searchParams.get('shloka') || '';

  const [loading, setLoading] = useState(true);
  const [work, setWork] = useState<LoadedGranthWork | null>(null);
  const [activeSectionId, setActiveSectionId] = useState('');
  const [readingMode, setReadingMode] = useState<'scroll' | 'focus'>('scroll');
  const [focusIndex, setFocusIndex] = useState(0);
  const [fontSizeKey, setFontSizeKey] = useState<(typeof FONT_SIZES)[number]['key']>('md');
  const [showOriginal, setShowOriginal] = useState(true);
  const [showHindi, setShowHindi] = useState(true);
  const [companionTarget, setCompanionTarget] = useState<KashiCompanionTarget | null>(null);

  const [notesMap, setNotesMap] = useState<Record<string, LocalPassageNote>>({});
  const [editingNoteKey, setEditingNoteKey] = useState<string | null>(null);
  const [draftNoteText, setDraftNoteText] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const shravan = useShravan();

  useEffect(() => {
    migrateLegacyAartiStorage();
    setNotesMap(readGranthNotesMap());
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadCatalogWorkContent(bookId)
      .then((loaded) => {
        if (!active) return;
        setWork(loaded);
        if (loaded && loaded.sections.length > 0) {
          const matchedSection = initialSectionParam
            ? loaded.sections.find((s) => s.id === initialSectionParam)
            : loaded.sections[0];
          const chosen = matchedSection ?? loaded.sections[0];
          setActiveSectionId(chosen.id);

          if (targetShlokaParam) {
            const devTarget = targetShlokaParam
              .replace(/\./g, '-')
              .replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)]);
            const idx = chosen.passages.findIndex(
              (p) =>
                (p.shlokaNo ?? '').includes(devTarget) ||
                (p.shlokaNo ?? '').includes(targetShlokaParam)
            );
            if (idx >= 0) {
              setFocusIndex(idx);
            }
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [bookId, initialSectionParam, targetShlokaParam]);

  const activeSection = useMemo(() => {
    if (!work || work.sections.length === 0) return null;
    return work.sections.find((s) => s.id === activeSectionId) ?? work.sections[0];
  }, [activeSectionId, work]);

  const activeSectionIdx = useMemo(() => {
    if (!work || !activeSection) return 0;
    return Math.max(
      0,
      work.sections.findIndex((s) => s.id === activeSection.id)
    );
  }, [activeSection, work]);

  // Save reading cursor cleanly whenever activeSection changes
  useEffect(() => {
    if (!work || !activeSection || activeSection.passages.length === 0) return;
    const first = activeSection.passages[focusIndex] ?? activeSection.passages[0];
    saveGranthProgress({
      slug: work.meta.slug,
      title: work.meta.title,
      sectionId: activeSection.id,
      sectionTitle: activeSection.title,
      passageKey: first.key,
      shlokaNo: first.shlokaNo,
      updatedAt: new Date().toISOString(),
    });
    fetch('/api/v2/granth/vault', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'PROGRESS',
        workSlug: work.meta.slug,
        editionId: work.meta.editionId,
        sectionId: activeSection.id,
        sectionTitle: activeSection.title,
        passageKey: first.key,
        shlokaNo: first.shlokaNo,
      }),
    }).catch(() => {});
  }, [activeSection, focusIndex, work]);

  const selectSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    setFocusIndex(0);
    router.replace(`/granth/${encodeURIComponent(bookId)}/read?section=${encodeURIComponent(sectionId)}`, {
      scroll: true,
    });
  };

  const handleTogglePlayPassage = (passageKey: string) => {
    if (!work || !activeSection) return;
    if (shravan.currentItem?.key === passageKey && shravan.isPlaying) {
      shravan.pauseOrResume();
      return;
    }
    const items = activeSection.passages.map((p) => ({
      key: p.key,
      label: p.shlokaNo || p.key,
      original: p.original,
      hindi: p.hindi,
    }));
    const idx = Math.max(0, items.findIndex((i) => i.key === passageKey));
    shravan.playQueue(
      {
        slug: work.meta.slug,
        title: work.meta.title,
        sectionId: activeSection.id,
        sectionTitle: activeSection.title,
        editionId: work.meta.editionId,
      },
      items,
      idx,
      { includeMeaning: showHindi }
    );
  };

  const handleCopyCitation = (passageKey: string, shlokaNo: string | undefined, original: string, hindi: string) => {
    if (!work) return;
    const parts = [original];
    if (showHindi && hindi.trim()) {
      parts.push(`\nभावार्थ: ${hindi}`);
    }
    parts.push(`\n— ${work.meta.title}${shlokaNo ? ` (${shlokaNo})` : ''} [Edition: ${work.meta.editionId}]`);
    navigator.clipboard?.writeText(parts.join('\n')).catch(() => {});
    setCopiedKey(passageKey);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleToggleBookmark = (passageKey: string, shlokaNo: string | undefined, original: string) => {
    if (!work || !activeSection) return;
    const noteId = `${work.meta.slug}:${passageKey}`;
    const existing = notesMap[noteId];
    const nextBookmarked = !(existing?.bookmarked ?? false);
    const next = upsertGranthNote({
      id: noteId,
      slug: work.meta.slug,
      bookTitle: work.meta.title,
      sectionId: activeSection.id,
      passageKey,
      shlokaNo,
      excerpt: original.slice(0, 140),
      bookmarked: nextBookmarked,
      note: existing?.note ?? '',
      updatedAt: new Date().toISOString(),
    });
    setNotesMap({ ...next });
    fetch('/api/v2/granth/vault', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'ANNOTATION',
        workSlug: work.meta.slug,
        bookTitle: work.meta.title,
        sectionId: activeSection.id,
        passageKey,
        shlokaNo,
        kind: 'BOOKMARK',
        excerpt: original.slice(0, 140),
        note: existing?.note ?? '',
      }),
    }).catch(() => {});
  };

  const handleSaveNote = (passageKey: string, shlokaNo: string | undefined, original: string) => {
    if (!work || !activeSection) return;
    const noteId = `${work.meta.slug}:${passageKey}`;
    const existing = notesMap[noteId];
    const next = upsertGranthNote({
      id: noteId,
      slug: work.meta.slug,
      bookTitle: work.meta.title,
      sectionId: activeSection.id,
      passageKey,
      shlokaNo,
      excerpt: original.slice(0, 140),
      bookmarked: existing?.bookmarked || Boolean(draftNoteText.trim()),
      note: draftNoteText.trim(),
      updatedAt: new Date().toISOString(),
    });
    setNotesMap({ ...next });
    setEditingNoteKey(null);
    fetch('/api/v2/granth/vault', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'ANNOTATION',
        workSlug: work.meta.slug,
        bookTitle: work.meta.title,
        sectionId: activeSection.id,
        passageKey,
        shlokaNo,
        kind: 'NOTE',
        excerpt: original.slice(0, 140),
        note: draftNoteText.trim(),
      }),
    }).catch(() => {});
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <ChitiSkeleton variant="rectangular" height={120} />
        <ChitiSkeleton variant="rectangular" height={380} />
      </div>
    );
  }

  if (!work || !activeSection) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <ChitiAlert
          variant="warning"
          title="Scripture Not Available in Verified Reader"
          description={`"${bookId}" is either not stored or quarantined pending commercial rights verification.`}
        />
        <ChitiLinkButton href="/granth" variant="primary" size="sm">
          ← Browse Granth Library
        </ChitiLinkButton>
      </div>
    );
  }

  const { meta, sections } = work;
  const activeFontPx = FONT_SIZES.find((f) => f.key === fontSizeKey)?.px ?? 19;
  const visiblePassages =
    readingMode === 'focus'
      ? activeSection.passages.slice(focusIndex, focusIndex + 1)
      : activeSection.passages;

  return (
    <div className="space-y-6">
      {/* Top Reader Breadcrumb & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/granth/${encodeURIComponent(meta.slug)}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            <ArrowLeft size={15} />
            <span>Work Overview</span>
          </Link>
          <span className="hidden sm:inline text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            /
          </span>
          <h1
            className="w-full sm:w-auto text-xl sm:text-2xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            {meta.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ChitiBadge variant={meta.completeness === 'FRAGMENTARY' ? 'warning' : 'success'}>
            {meta.completeness === 'FRAGMENTARY' ? 'Fragmentary Excerpt' : meta.completenessLabel}
          </ChitiBadge>
          <ChitiLinkButton href="/kashi" variant="outline" size="sm">
            <Sparkles size={14} className="mr-1" />
            Ask Kashi
          </ChitiLinkButton>
        </div>
      </div>

      {meta.completeness === 'FRAGMENTARY' && (
        <ChitiAlert
          variant="warning"
          title="Selected Excerpts Only — Not Full Purana"
          description={meta.rightsSummary}
        />
      )}

      {!meta.hasHindi && (
        <ChitiAlert
          variant="info"
          title="Original Mūla Edition (ODbL-1.0)"
          description="This edition stores the Awadhi & Sanskrit original entries from DharmicData (ODbL-1.0). Hindi commentary/translation is intentionally omitted rather than AI-fabricated."
        />
      )}

      <SacredVocalRenditionCard
        videoId={meta.videoId}
        title={meta.title}
        source={meta.source}
      />

      {/* Typography, Layer & Shravan Bar */}
      <ChitiCard variant="outlined" padding="sm">
        <ChitiCard.Body>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-4">
              <ChitiSelect
                label="Chapter / Section"
                value={activeSection.id}
                onChange={selectSection}
                options={sections.map((s, idx) => ({
                  value: s.id,
                  label: `${idx + 1}. ${s.title}`,
                }))}
              />
            </div>

            <div className="lg:col-span-4 flex flex-wrap gap-2">
              <ChitiButton
                size="sm"
                variant={showOriginal ? 'primary' : 'outline'}
                onClick={() => setShowOriginal((v) => !v)}
              >
                Original Mūla
              </ChitiButton>
              {meta.hasHindi && (
                <ChitiButton
                  size="sm"
                  variant={showHindi ? 'primary' : 'outline'}
                  onClick={() => setShowHindi((v) => !v)}
                >
                  Hindi Anuvāda
                </ChitiButton>
              )}
              <ChitiButton
                size="sm"
                variant={readingMode === 'focus' ? 'primary' : 'secondary'}
                onClick={() => {
                  setReadingMode((m) => (m === 'scroll' ? 'focus' : 'scroll'));
                  setFocusIndex(0);
                }}
              >
                {readingMode === 'focus' ? 'Single Focus On' : 'Full Scroll'}
              </ChitiButton>
            </div>

            <div className="lg:col-span-4 flex flex-wrap items-center justify-between lg:justify-end gap-2">
              <div className="inline-flex items-center gap-1 rounded-lg p-1 border" style={{ borderColor: 'var(--color-border-subtle)' }}>
                {FONT_SIZES.map((fs) => (
                  <button
                    key={fs.key}
                    type="button"
                    onClick={() => setFontSizeKey(fs.key)}
                    className="px-2 py-1 rounded text-xs font-medium"
                    style={{
                      background: fontSizeKey === fs.key ? 'var(--color-brand-primary)' : 'transparent',
                      color: fontSizeKey === fs.key ? '#FFFFFF' : 'var(--color-text-secondary)',
                    }}
                  >
                    {fs.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1">
                {[0.85, 1.0, 1.25].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => shravan.setRate(sp)}
                    className="px-2 py-1 rounded text-xs border"
                    style={{
                      borderColor: shravan.rate === sp ? 'var(--color-brand-primary)' : 'var(--color-border-subtle)',
                      color: shravan.rate === sp ? 'var(--color-brand-primary)' : 'var(--color-text-secondary)',
                      fontWeight: shravan.rate === sp ? 700 : 500,
                    }}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            className="mt-3 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
            style={{ borderTop: '1px solid var(--color-border-subtle)', color: 'var(--color-text-secondary)' }}
          >
            <span>
              <strong>Active Audio Mode:</strong> Persistent Shravan Mini-Player (Device Read-Aloud — Not Traditional Vedic Recording; word-level karaoke disabled).
            </span>
            <div className="flex items-center gap-2">
              <ChitiButton
                size="sm"
                variant="outline"
                onClick={() => handleTogglePlayPassage(activeSection.passages[0]?.key || '')}
              >
                <Volume2 size={12} className="mr-1" />
                Play Chapter
              </ChitiButton>
              {shravan.isPlaying && (
                <ChitiButton
                  size="sm"
                  variant="outline"
                  onClick={() => shravan.stop()}
                >
                  <Square size={12} className="mr-1" />
                  Stop Audio
                </ChitiButton>
              )}
            </div>
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {/* Active Section Banner & Prev/Next Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className="text-lg sm:text-xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-brand-primary)' }}
          >
            {activeSection.title}
          </h2>
          {activeSection.subtitle && (
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              {activeSection.subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <ChitiButton
            size="sm"
            variant="outline"
            disabled={activeSectionIdx === 0}
            onClick={() => selectSection(sections[activeSectionIdx - 1].id)}
          >
            <ChevronLeft size={15} className="mr-1" />
            Prev Section
          </ChitiButton>
          <ChitiButton
            size="sm"
            variant="outline"
            disabled={activeSectionIdx >= sections.length - 1}
            onClick={() => selectSection(sections[activeSectionIdx + 1].id)}
          >
            Next Section
            <ChevronRight size={15} className="ml-1" />
          </ChitiButton>
        </div>
      </div>

      {/* Focused Mode Pager */}
      {readingMode === 'focus' && activeSection.passages.length > 1 && (
        <div className="flex items-center justify-between gap-3">
          <ChitiButton
            size="sm"
            variant="secondary"
            disabled={focusIndex === 0}
            onClick={() => setFocusIndex((i) => Math.max(0, i - 1))}
          >
            ← Previous Verse
          </ChitiButton>
          <span className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
            Entry {focusIndex + 1} of {activeSection.passages.length}
          </span>
          <ChitiButton
            size="sm"
            variant="secondary"
            disabled={focusIndex >= activeSection.passages.length - 1}
            onClick={() => setFocusIndex((i) => Math.min(activeSection.passages.length - 1, i + 1))}
          >
            Next Verse →
          </ChitiButton>
        </div>
      )}

      {/* Passages List */}
      <div className="space-y-4">
        {visiblePassages.map((p) => {
          const noteId = `${meta.slug}:${p.key}`;
          const savedNote = notesMap[noteId];
          const isBookmarked = Boolean(savedNote?.bookmarked);
          const isPlayingThis = shravan.currentItem?.key === p.key && shravan.isPlaying;
          const isEditingThis = editingNoteKey === p.key;

          return (
            <ChitiCard
              key={p.key}
              variant="outlined"
              padding="md"
              style={{
                borderColor: isPlayingThis ? 'var(--color-brand-primary)' : undefined,
                borderWidth: isPlayingThis ? '2px' : undefined,
              }}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ChitiBadge variant={isPlayingThis ? 'success' : 'info'}>
                      {p.shlokaNo || p.key}
                    </ChitiBadge>
                    {isBookmarked && <ChitiBadge variant="warning">Bookmarked</ChitiBadge>}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <ChitiButton
                      size="sm"
                      variant={isPlayingThis ? 'primary' : 'outline'}
                      onClick={() => handleTogglePlayPassage(p.key)}
                    >
                      <Volume2 size={14} className="mr-1" />
                      {isPlayingThis ? 'Pause' : 'Listen'}
                    </ChitiButton>
                    <ChitiButton
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setCompanionTarget({
                          bookId: meta.slug,
                          bookTitle: meta.title,
                          editionId: meta.editionId,
                          sectionId: activeSection.id,
                          sectionTitle: activeSection.title,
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
                    <ChitiButton
                      size="sm"
                      variant={isBookmarked ? 'secondary' : 'ghost'}
                      onClick={() => handleToggleBookmark(p.key, p.shlokaNo, p.original)}
                      aria-label="Toggle Bookmark"
                    >
                      {isBookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                    </ChitiButton>
                    <ChitiButton
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (isEditingThis) {
                          setEditingNoteKey(null);
                        } else {
                          setDraftNoteText(savedNote?.note ?? '');
                          setEditingNoteKey(p.key);
                        }
                      }}
                      aria-label="Reflection Note"
                    >
                      <FileText size={14} className="mr-1" />
                      Note
                    </ChitiButton>
                    <ChitiButton
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopyCitation(p.key, p.shlokaNo, p.original, p.hindi)}
                      aria-label="Copy with Citation"
                    >
                      {copiedKey === p.key ? <Check size={14} /> : <Copy size={14} />}
                    </ChitiButton>
                  </div>
                </div>

                {/* Layer 1: Original Mūla */}
                {showOriginal && p.original && (
                  <div
                    className="whitespace-pre-line leading-relaxed font-semibold"
                    style={{
                      fontFamily: "'Noto Serif Devanagari Local', var(--font-editorial)",
                      fontSize: `${activeFontPx}px`,
                      color: 'var(--color-text-primary)',
                    }}
                  >
                    {p.original}
                  </div>
                )}

                {/* Layer 3: Attributed Hindi Translation */}
                {showHindi && (
                  <div
                    className="pt-2.5 border-t text-sm leading-relaxed"
                    style={{
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    {p.hindi?.trim() ? (
                      <>
                        <span
                          className="block text-[10px] uppercase tracking-wider font-bold mb-1"
                          style={{ color: 'var(--ct-gold-accent)' }}
                        >
                          भावार्थ / Hindi Meaning
                        </span>
                        {p.hindi}
                      </>
                    ) : (
                      <span className="text-xs italic">
                        No Hindi translation stored in this edition (`{meta.editionId}`).
                      </span>
                    )}
                  </div>
                )}

                {/* Saved Private Note Preview */}
                {savedNote?.note && !isEditingThis && (
                  <div
                    className="p-2.5 rounded-lg text-xs border"
                    style={{
                      background: 'var(--color-surface-2)',
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-text-primary)',
                    }}
                  >
                    <strong style={{ color: 'var(--color-brand-primary)' }}>Personal Note:</strong> {savedNote.note}
                  </div>
                )}

                {/* Inline Note Editor */}
                {isEditingThis && (
                  <div className="pt-2 space-y-2 border-t" style={{ borderColor: 'var(--color-border-subtle)' }}>
                    <ChitiTextarea
                      label="Personal Reflection Note (Saved Privately on Device)"
                      value={draftNoteText}
                      onChange={(e) => setDraftNoteText(e.target.value)}
                      rows={3}
                      placeholder="Write your reflection or question for Kashi / scholar session..."
                    />
                    <div className="flex gap-2">
                      <ChitiButton
                        size="sm"
                        variant="primary"
                        onClick={() => handleSaveNote(p.key, p.shlokaNo, p.original)}
                      >
                        Save Note
                      </ChitiButton>
                      <ChitiButton size="sm" variant="ghost" onClick={() => setEditingNoteKey(null)}>
                        Cancel
                      </ChitiButton>
                    </div>
                  </div>
                )}
              </div>
            </ChitiCard>
          );
        })}
      </div>

      {/* Bottom Provenance Disclosure Footer */}
      <div
        className="p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2"
        style={{
          background: 'var(--color-surface-2)',
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-text-secondary)',
        }}
      >
        <span>
          <strong>Source Edition:</strong> {meta.editionId} · {meta.source}
        </span>
        <span>{meta.rightsSummary}</span>
      </div>

      <KashiGranthDrawer target={companionTarget} onClose={() => setCompanionTarget(null)} />
    </div>
  );
}

export default function GranthReaderPage() {
  return (
    <Suspense fallback={<ChitiSkeleton variant="rectangular" height={360} />}>
      <GranthReaderInner />
    </Suspense>
  );
}
