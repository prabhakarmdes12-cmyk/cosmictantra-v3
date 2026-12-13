'use client';

import React, { useEffect, useState } from 'react';
import { BookmarkCheck, FolderPlus, RefreshCw, Trash2 } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiCard,
  ChitiInput,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';
import { readGranthNotesMap, readGranthProgressMap } from '@/lib/granth/catalog';
import type {
  AccountAnnotationDTO,
  AccountProgressDTO,
  StudyCollectionDTO,
} from '@/server/granth/repo';

export default function MyStudyVaultPage() {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [progress, setProgress] = useState<AccountProgressDTO[]>([]);
  const [annotations, setAnnotations] = useState<AccountAnnotationDTO[]>([]);
  const [collections, setCollections] = useState<StudyCollectionDTO[]>([]);
  const [guestCount, setGuestCount] = useState({ progress: 0, notes: 0 });
  const [newCollectionTitle, setNewCollectionTitle] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadVault = async () => {
    setLoading(true);
    const localProg = Object.values(readGranthProgressMap());
    const localNotes = Object.values(readGranthNotesMap());
    setGuestCount({ progress: localProg.length, notes: localNotes.length });

    try {
      const res = await fetch('/api/v2/granth/vault', { cache: 'no-store' });
      if (res.status === 401) {
        setSignedIn(false);
        setProgress(
          localProg.map((p) => ({
            workSlug: p.slug,
            editionId: `${p.slug}-local`,
            sectionId: p.sectionId,
            sectionTitle: p.sectionTitle,
            passageKey: p.passageKey,
            shlokaNo: p.shlokaNo ?? null,
            percentComplete: 0,
            updatedAt: p.updatedAt,
          }))
        );
        setAnnotations(
          localNotes.map((n) => ({
            id: n.id,
            workSlug: n.slug,
            bookTitle: n.bookTitle,
            sectionId: n.sectionId,
            passageKey: n.passageKey,
            shlokaNo: n.shlokaNo ?? null,
            kind: n.note.trim() ? 'NOTE' : 'BOOKMARK',
            highlightColor: null,
            excerpt: n.excerpt,
            note: n.note,
            collectionId: null,
            isPrivate: true,
            updatedAt: n.updatedAt,
          }))
        );
        setCollections([]);
        return;
      }

      const data = await res.json();
      setSignedIn(true);
      setProgress(data.progress ?? []);
      setAnnotations(data.annotations ?? []);
      setCollections(data.collections ?? []);
    } catch {
      setError('Unable to reach your Study Vault.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadVault();
  }, []);

  const handleSyncLocalToCloud = async () => {
    setSyncing(true);
    setError(null);
    setNotice(null);
    try {
      const localProg = Object.values(readGranthProgressMap()).map((p) => ({
        workSlug: p.slug,
        sectionId: p.sectionId,
        sectionTitle: p.sectionTitle,
        passageKey: p.passageKey,
        shlokaNo: p.shlokaNo ?? null,
      }));
      const localNotes = Object.values(readGranthNotesMap()).map((n) => ({
        workSlug: n.slug,
        bookTitle: n.bookTitle,
        sectionId: n.sectionId,
        passageKey: n.passageKey,
        shlokaNo: n.shlokaNo ?? null,
        excerpt: n.excerpt,
        note: n.note,
      }));
      const res = await fetch('/api/v2/granth/vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ progressItems: localProg, annotations: localNotes }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Sync failed.');
        return;
      }
      setProgress(json.progress ?? []);
      setAnnotations(json.annotations ?? []);
      setNotice(
        `Synced ${json.synced?.syncedProgress ?? 0} reading cursors and ${json.synced?.syncedAnnotations ?? 0} bookmarks/notes into your private account vault.`
      );
    } catch {
      setError('Failed to sync browser study records.');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionTitle.trim()) return;
    setError(null);
    const res = await fetch('/api/v2/granth/vault', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'COLLECTION', title: newCollectionTitle.trim() }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Unable to create collection.');
      return;
    }
    setCollections((prev) => [json.collection, ...prev]);
    setNewCollectionTitle('');
    setNotice('Created private study collection.');
  };

  const handleDeleteAnnotation = async (id: string) => {
    const res = await fetch(`/api/v2/granth/vault?annotationId=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setAnnotations((prev) => prev.filter((a) => a.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ChitiBadge variant={signedIn ? 'success' : 'warning'}>
              {signedIn ? 'Private Account Cloud Vault' : 'Guest Browser Storage'}
            </ChitiBadge>
            <ChitiBadge variant="info">Never Shared Without Explicit Handover</ChitiBadge>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            My Study Vault — Bookmarks, Reflections &amp; Collections
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <ChitiLinkButton href="/granth/adhyayan" variant="secondary" size="sm">
            Adhyayan Journeys
          </ChitiLinkButton>
          <ChitiLinkButton href="/granth" variant="outline" size="sm">
            ← Granth Library
          </ChitiLinkButton>
        </div>
      </div>

      {!loading && !signedIn && (
        <ChitiAlert
          variant="info"
          title="Notes Are Currently Stored Locally in This Browser"
          description="Sign in with OTP to isolate and sync your personal bookmarks, reflections, and custom verse shelves across devices."
          action={
            <ChitiLinkButton href="/login?next=/granth/my-study" variant="primary" size="sm">
              Sign In &amp; Sync
            </ChitiLinkButton>
          }
        />
      )}

      {signedIn && (guestCount.progress > 0 || guestCount.notes > 0) && (
        <ChitiCard variant="outlined" padding="sm">
          <ChitiCard.Body>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <span>
                Found {guestCount.progress} local reading positions and {guestCount.notes} local notes in this browser.
              </span>
              <ChitiButton size="sm" variant="primary" loading={syncing} onClick={() => void handleSyncLocalToCloud()}>
                <RefreshCw size={13} className="mr-1.5" />
                Merge Browser Study to Account Vault
              </ChitiButton>
            </div>
          </ChitiCard.Body>
        </ChitiCard>
      )}

      {notice && <ChitiAlert variant="success" title="Updated" description={notice} />}
      {error && <ChitiAlert variant="error" title="Vault Notice" description={error} />}

      {loading ? (
        <ChitiSkeleton variant="rectangular" height={280} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Reading Cursors + Custom Collections */}
          <div className="lg:col-span-5 space-y-5">
            <ChitiCard variant="outlined" padding="md">
              <ChitiCard.Header
                title={`Resume Reading (${progress.length})`}
                description="Your most recently opened chapters and sections."
              />
              <ChitiCard.Body>
                {progress.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    Open any text in Granth Library or Aarti &amp; Stotra to save your reading cursor.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {progress.map((p) => (
                      <div
                        key={p.workSlug}
                        className="p-3 rounded-lg border flex items-center justify-between gap-3"
                        style={{ background: 'var(--color-surface-2)', borderColor: 'var(--color-border-subtle)' }}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{p.workSlug}</div>
                          <div className="text-xs truncate" style={{ color: 'var(--color-text-secondary)' }}>
                            {p.sectionTitle} {p.shlokaNo ? `· ${p.shlokaNo}` : ''}
                          </div>
                        </div>
                        <ChitiLinkButton
                          href={`/granth/${encodeURIComponent(p.workSlug)}/read?section=${encodeURIComponent(p.sectionId)}`}
                          variant="outline"
                          size="sm"
                        >
                          Resume →
                        </ChitiLinkButton>
                      </div>
                    ))}
                  </div>
                )}
              </ChitiCard.Body>
            </ChitiCard>

            {signedIn && (
              <ChitiCard variant="outlined" padding="md">
                <ChitiCard.Header
                  title={`Personal Collections (${collections.length})`}
                  description="Organize themes like Morning Stotras or Study Verses."
                />
                <ChitiCard.Body>
                  <form onSubmit={(e) => void handleCreateCollection(e)} className="flex gap-2 mb-3 items-end">
                    <div className="flex-1">
                      <ChitiInput
                        label="New Collection Name"
                        placeholder="e.g., Morning Sandhya Stotras"
                        value={newCollectionTitle}
                        onChange={(e) => setNewCollectionTitle(e.target.value)}
                      />
                    </div>
                    <ChitiButton type="submit" variant="primary" size="sm">
                      <FolderPlus size={14} className="mr-1" />
                      Create
                    </ChitiButton>
                  </form>
                  {collections.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                      No custom shelves yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {collections.map((c) => (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between"
                          style={{ background: 'var(--color-surface-2)', borderColor: 'var(--color-border-subtle)' }}
                        >
                          <span>{c.title}</span>
                          <ChitiBadge variant="info">{c.passageRefs.length} items</ChitiBadge>
                        </div>
                      ))}
                    </div>
                  )}
                </ChitiCard.Body>
              </ChitiCard>
            )}
          </div>

          {/* Right: Private Bookmarks & Reflection Notes */}
          <div className="lg:col-span-7">
            <ChitiCard variant="outlined" padding="md">
              <ChitiCard.Header
                title={`Private Bookmarks & Reflection Notes (${annotations.length})`}
                description="Visible only to your account."
              />
              <ChitiCard.Body>
                {annotations.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    Tap Bookmark or Note beside any verse in the reader to store it here privately.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {annotations.map((a) => (
                      <div
                        key={a.id}
                        className="p-3.5 rounded-xl border space-y-2"
                        style={{ background: 'var(--color-surface-2)', borderColor: 'var(--color-border-subtle)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--color-brand-primary)' }}>
                            <BookmarkCheck size={14} />
                            <span>
                              {a.bookTitle} {a.shlokaNo ? `· ${a.shlokaNo}` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <ChitiBadge variant="default">{a.kind}</ChitiBadge>
                            {signedIn && (
                              <button
                                type="button"
                                aria-label="Delete private note"
                                onClick={() => void handleDeleteAnnotation(a.id)}
                                className="p-1 rounded hover:bg-black/5"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs italic" style={{ color: 'var(--color-text-primary)' }}>
                          “{a.excerpt}”
                        </p>
                        {a.note && (
                          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                            <strong>Note:</strong> {a.note}
                          </p>
                        )}
                        <ChitiLinkButton
                          href={`/granth/${encodeURIComponent(a.workSlug)}/read?section=${encodeURIComponent(a.sectionId)}`}
                          variant="outline"
                          size="sm"
                        >
                          Open in Reader →
                        </ChitiLinkButton>
                      </div>
                    ))}
                  </div>
                )}
              </ChitiCard.Body>
            </ChitiCard>
          </div>
        </div>
      )}
    </div>
  );
}
