'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BookOpen, ExternalLink, ShieldAlert, Sparkles } from 'lucide-react';
import {
  ChitiAlert,
  ChitiBadge,
  ChitiButton,
  ChitiInput,
  ChitiModal,
  ChitiSkeleton,
} from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export interface KashiCompanionTarget {
  bookId: string;
  bookTitle: string;
  editionId: string;
  sectionId: string;
  sectionTitle: string;
  passageKey: string;
  shlokaNo?: string;
  original: string;
  hindi?: string;
}

const PRESET_QUESTIONS = [
  'इस श्लोक / स्तुति का मुख्य सार क्या है?',
  'इससे जुड़े अन्य ग्रन्थ या स्तोत्र संदर्भ बताइए',
  'What commentary exists on this passage?',
];

export function KashiGranthDrawer({
  target,
  onClose,
}: {
  target: KashiCompanionTarget | null;
  onClose: () => void;
}) {
  const [question, setQuestion] = useState(PRESET_QUESTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<any>(null);

  const askKashi = async (customQ?: string) => {
    if (!target) return;
    const qText = (customQ ?? question).trim();
    if (!qText) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v2/granth/kashi-explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: target.bookId,
          sectionId: target.sectionId,
          passageKey: target.passageKey,
          shlokaNo: target.shlokaNo,
          question: qText,
          lang: /[a-zA-Z]/.test(qText) && !/[\u0900-\u097F]/.test(qText) ? 'en' : 'hi',
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || 'Could not resolve passage guidance.');
        return;
      }
      setAnswer(json);
    } catch {
      setError('Network error reaching Kashi Sahayak.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ChitiModal open={Boolean(target)} onClose={onClose} size="lg">
      <ChitiModal.Header
        title="Kashi Granth Companion"
        description={
          target
            ? `${target.bookTitle} · ${target.sectionTitle}${target.shlokaNo ? ` (${target.shlokaNo})` : ''}`
            : ''
        }
        onClose={onClose}
      />
      <ChitiModal.Body>
        {target && (
          <div className="space-y-4">
            {/* Canonical Locked Passage Card */}
            <div
              className="p-3.5 rounded-xl border space-y-2"
              style={{
                background: 'var(--color-surface-2)',
                borderColor: 'rgba(142, 111, 29, 0.3)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ChitiBadge variant="info">
                  Stored Source · {target.shlokaNo || target.passageKey}
                </ChitiBadge>
                <span className="text-[11px] font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                  {target.editionId}
                </span>
              </div>
              <div
                className="text-sm font-semibold whitespace-pre-line leading-relaxed"
                style={{ fontFamily: "'Noto Serif Devanagari Local', var(--font-editorial)" }}
              >
                {target.original}
              </div>
              {target.hindi && (
                <div className="text-xs pt-2 border-t" style={{ borderColor: 'var(--color-border-subtle)', color: 'var(--color-text-secondary)' }}>
                  {target.hindi}
                </div>
              )}
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5">
              {PRESET_QUESTIONS.map((pq) => (
                <button
                  key={pq}
                  type="button"
                  onClick={() => {
                    setQuestion(pq);
                    void askKashi(pq);
                  }}
                  className="px-2.5 py-1 rounded-full text-xs border transition-colors"
                  style={{
                    borderColor: 'var(--color-border-subtle)',
                    background: 'var(--color-surface-1)',
                    color: 'var(--color-brand-primary)',
                  }}
                >
                  {pq}
                </button>
              ))}
            </div>

            {/* Question Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askKashi();
              }}
              className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end"
            >
              <div className="flex-1">
                <ChitiInput
                  label="Ask Kashi About This Passage"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask meaning, daily practice, or related scriptures..."
                />
              </div>
              <ChitiButton type="submit" variant="primary" size="md" loading={loading}>
                <Sparkles size={14} className="mr-1.5" />
                Ask Kashi
              </ChitiButton>
            </form>

            {error && <ChitiAlert variant="error" title="Companion Error" description={error} />}
            {loading && <ChitiSkeleton variant="rectangular" height={130} />}

            {answer && !loading && (
              <div className="space-y-3">
                {answer.safetyTriggered ? (
                  <ChitiAlert
                    variant="error"
                    title="Safety Safeguard Active — Immediate Support"
                    description={answer.explanation}
                  />
                ) : (
                  <>
                    <div
                      className="p-4 rounded-xl border space-y-2.5"
                      style={{
                        background: 'var(--color-surface-1)',
                        borderColor: 'var(--color-border-subtle)',
                      }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <ChitiBadge variant="warning">AI-Assisted Reflection</ChitiBadge>
                        <ChitiBadge variant="success">Citation-Grounded</ChitiBadge>
                      </div>
                      <p className="text-sm whitespace-pre-line leading-relaxed" style={{ color: 'var(--color-text-primary)' }}>
                        {answer.explanation}
                      </p>
                      {answer.uncertaintyNote && (
                        <div
                          className="p-2.5 rounded-lg text-xs flex items-start gap-2"
                          style={{ background: 'var(--color-surface-2)', color: 'var(--color-text-secondary)' }}
                        >
                          <ShieldAlert size={14} className="shrink-0 mt-0.5" />
                          <span>{answer.uncertaintyNote}</span>
                        </div>
                      )}
                    </div>

                    {/* Citations */}
                    {answer.citations?.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--ct-gold-accent)' }}>
                          Resolvable Passage Citations
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {answer.citations.map((c: any, idx: number) => (
                            <Link
                              key={`${c.passageKey}-${idx}`}
                              href={c.href}
                              onClick={onClose}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium hover:underline"
                              style={{
                                borderColor: 'var(--color-border-subtle)',
                                background: 'var(--color-surface-2)',
                                color: 'var(--color-brand-primary)',
                              }}
                            >
                              <BookOpen size={12} />
                              <span>
                                {c.title.split('(')[0].trim()} · {c.shlokaNo}
                              </span>
                              <ExternalLink size={11} />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Devotional & Scriptural Cross-References */}
                    {answer.crossReferences?.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--ct-gold-accent)' }}>
                          Related Scriptures &amp; Devotional Hymns
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {answer.crossReferences.map((cr: any) => (
                            <Link
                              key={cr.targetSlug}
                              href={`/granth/${encodeURIComponent(cr.targetSlug)}/read`}
                              onClick={onClose}
                              className="p-2.5 rounded-xl border text-xs block hover:opacity-90"
                              style={{
                                borderColor: 'var(--color-border-subtle)',
                                background: 'var(--color-surface-2)',
                              }}
                            >
                              <div className="font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
                                {cr.targetTitle}
                              </div>
                              <div style={{ color: 'var(--color-text-secondary)' }}>{cr.note}</div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </ChitiModal.Body>
      <ChitiModal.Footer>
        {!answer?.suppressCommercial && (
          <ChitiLinkButton href="/astrologers" variant="outline" size="sm">
            Discuss with Verified Scholar →
          </ChitiLinkButton>
        )}
        <ChitiButton variant="secondary" size="sm" onClick={onClose}>
          Close
        </ChitiButton>
      </ChitiModal.Footer>
    </ChitiModal>
  );
}
