'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileCheck2, RotateCcw, ShieldAlert, Upload } from 'lucide-react';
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
import type { GranthEditorialEditionDTO } from '@/server/granth/repo';

const SAMPLE_VALID_PAYLOAD = JSON.stringify(
  {
    sections: [
      {
        id: 'isha-mantras',
        title: 'ईशावास्योपनिषद् (Opening Mantras)',
        passages: [
          {
            key: 'isha-1',
            shlokaNo: 'मन्त्र १',
            original: 'ईशा वास्यमिदं सर्वं यत्किञ्च जगत्यां जगत् ।\nतेन त्यक्तेन भुञ्जीथा मा गृधः कस्यस्विद्धनम् ॥ १ ॥',
            hindi: 'इस परिवर्तनशील संसार में जो कुछ भी है, वह सब ईश्वर से व्याप्त है; अतः त्यागभाव से उसका उपयोग करो, किसी के धन का लोभ मत करो।',
          },
        ],
      },
    ],
  },
  null,
  2
);

export default function AdminGranthEditorialPage() {
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState<'UNAUTH' | 'FORBIDDEN' | null>(null);
  const [editions, setEditions] = useState<GranthEditorialEditionDTO[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [workSlug, setWorkSlug] = useState('isha-upanishad');
  const [title, setTitle] = useState('ईशावास्योपनिषद् (Isha Upanishad — Selected)');
  const [editionSlug, setEditionSlug] = useState(`isha-upanishad-v${Date.now().toString().slice(-4)}`);
  const [completenessStatus, setCompletenessStatus] = useState('FRAGMENTARY');
  const [rightsStatus, setRightsStatus] = useState('PUBLIC_DOMAIN');
  const [licenseSpdx, setLicenseSpdx] = useState('CC0-1.0');
  const [attributionText, setAttributionText] = useState('Shukla Yajurveda Madhyandina Samhita Ch. 40 (Public Domain)');
  const [expectedVerseCount, setExpectedVerseCount] = useState('18');
  const [payloadJson, setPayloadJson] = useState(SAMPLE_VALID_PAYLOAD);

  const loadEditions = async () => {
    setLoading(true);
    setForbidden(null);
    try {
      const res = await fetch('/api/v2/granth/admin/editions', { cache: 'no-store' });
      if (res.status === 401) {
        setForbidden('UNAUTH');
        return;
      }
      if (res.status === 403) {
        setForbidden('FORBIDDEN');
        return;
      }
      const data = await res.json();
      setEditions(data.editions ?? []);
    } catch {
      setError('Failed to load Granth Editorial pipeline.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEditions();
  }, []);

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('create');
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/v2/granth/admin/editions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workSlug,
          title,
          titleEn: title,
          tradition: 'VEDAS',
          contentType: 'SCRIPTURE',
          editionSlug,
          editionLabel: completenessStatus === 'COMPLETE_FOR_EDITION' ? 'Complete Verified Edition' : 'Editorial Excerpt',
          completenessStatus,
          rightsStatus,
          licenseSpdx,
          attributionText,
          expectedVerseCount: Number(expectedVerseCount) || 0,
          payloadJson,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not create editorial draft.');
        return;
      }
      setEditions((prev) => [json.edition, ...prev]);
      setEditionSlug(`isha-upanishad-v${Date.now().toString().slice(-4)}`);
      setNotice(`Draft "${json.edition.editionSlug}" staged. Run QA Validation next.`);
    } finally {
      setBusyId(null);
    }
  };

  const runTransition = async (id: string, action: 'VALIDATE' | 'SCHOLAR_REVIEW' | 'PUBLISH' | 'ROLLBACK') => {
    setBusyId(`${id}:${action}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/v2/granth/admin/editions/${encodeURIComponent(id)}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || `Action ${action} blocked.`);
        await loadEditions();
        return;
      }
      setEditions((prev) => prev.map((ed) => (ed.id === id ? json.edition : ed)));
      setNotice(`Edition "${json.edition.editionSlug}" transitioned to ${json.edition.state}.`);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={340} />;

  if (forbidden === 'UNAUTH') {
    return (
      <ChitiAlert
        variant="warning"
        title="Admin Authentication Required"
        description="Sign in with an ADMIN or SUPPORT_OPERATOR account to ingest, validate, and publish Granth editions."
        action={
          <ChitiLinkButton href="/login?next=/admin/granth" variant="primary" size="sm">
            Sign In
          </ChitiLinkButton>
        }
      />
    );
  }

  if (forbidden === 'FORBIDDEN') {
    return (
      <ChitiAlert
        variant="error"
        title="Permission Denied (G5 Editorial Role Required)"
        description="Only ADMIN or SUPPORT_OPERATOR accounts can access Granth publication and rollback controls."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <ChitiBadge variant="warning">G5 · Controlled Granth Ingestion &amp; Rights Gate</ChitiBadge>
          <h1
            className="text-2xl sm:text-3xl font-bold mt-1"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Granth Editorial &amp; Provenance Pipeline
          </h1>
        </div>
        <ChitiLinkButton href="/granth" variant="outline" size="sm">
          ← Public Granth Library
        </ChitiLinkButton>
      </div>

      {notice && <ChitiAlert variant="success" title="Pipeline Updated" description={notice} />}
      {error && <ChitiAlert variant="error" title="Validation / Gate Blocked" description={error} />}

      {/* Ingestion Form */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Stage New Edition Draft"
          description="Automated QA verifies UTF-8 Devanagari integrity, duplicate passage keys, rights status, and edition verse counts."
        />
        <ChitiCard.Body>
          <form onSubmit={(e) => void handleCreateDraft(e)} className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3">
              <ChitiInput label="Work Slug" value={workSlug} onChange={(e) => setWorkSlug(e.target.value)} required />
            </div>
            <div className="md:col-span-5">
              <ChitiInput label="Display Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="md:col-span-4">
              <ChitiInput label="Edition Slug" value={editionSlug} onChange={(e) => setEditionSlug(e.target.value)} required />
            </div>

            <div className="md:col-span-3">
              <ChitiSelect
                label="Completeness Claim"
                value={completenessStatus}
                onChange={setCompletenessStatus}
                options={[
                  { value: 'FRAGMENTARY', label: 'FRAGMENTARY (Honest Excerpts)' },
                  { value: 'COMPLETE_FOR_EDITION', label: 'COMPLETE_FOR_EDITION' },
                ]}
              />
            </div>
            <div className="md:col-span-3">
              <ChitiSelect
                label="Rights Status"
                value={rightsStatus}
                onChange={setRightsStatus}
                options={[
                  { value: 'PUBLIC_DOMAIN', label: 'PUBLIC_DOMAIN' },
                  { value: 'OPEN_LICENSE_ODBL', label: 'OPEN_LICENSE_ODBL' },
                  { value: 'OPEN_LICENSE_CC', label: 'OPEN_LICENSE_CC' },
                  { value: 'CHITI_COMMISSIONED', label: 'CHITI_COMMISSIONED' },
                  { value: 'RIGHTS_PENDING', label: 'RIGHTS_PENDING (Blocked)' },
                ]}
              />
            </div>
            <div className="md:col-span-3">
              <ChitiInput label="SPDX / License Ref" value={licenseSpdx} onChange={(e) => setLicenseSpdx(e.target.value)} />
            </div>
            <div className="md:col-span-3">
              <ChitiInput
                label="Expected Verse Count"
                type="number"
                value={expectedVerseCount}
                onChange={(e) => setExpectedVerseCount(e.target.value)}
              />
            </div>
            <div className="md:col-span-12">
              <ChitiInput label="Source Attribution" value={attributionText} onChange={(e) => setAttributionText(e.target.value)} />
            </div>
            <div className="md:col-span-12 space-y-1">
              <label className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                Structured Sections JSON
              </label>
              <textarea
                rows={6}
                value={payloadJson}
                onChange={(e) => setPayloadJson(e.target.value)}
                className="w-full p-3 rounded-lg border font-mono text-xs"
                style={{
                  background: 'var(--color-surface-2)',
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-text-primary)',
                }}
              />
            </div>
            <div className="md:col-span-12 flex justify-end">
              <ChitiButton type="submit" variant="primary" size="md" loading={busyId === 'create'}>
                <Upload size={14} className="mr-1.5" />
                Stage Editorial Draft
              </ChitiButton>
            </div>
          </form>
        </ChitiCard.Body>
      </ChitiCard>

      {/* Editions Queue */}
      <div className="space-y-4">
        {editions.map((ed) => (
          <ChitiCard key={ed.id} variant="outlined" padding="md">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ChitiBadge
                      variant={
                        ed.state === 'PUBLISHED'
                          ? 'success'
                          : ed.state === 'ROLLED_BACK'
                            ? 'error'
                            : ed.rightsStatus === 'RIGHTS_PENDING'
                              ? 'warning'
                              : 'info'
                      }
                    >
                      {ed.state}
                    </ChitiBadge>
                    <ChitiBadge variant={ed.rightsStatus === 'RIGHTS_PENDING' ? 'warning' : 'default'}>
                      {ed.rightsStatus}
                    </ChitiBadge>
                    <span className="text-xs font-mono" style={{ color: 'var(--color-text-secondary)' }}>
                      {ed.editionSlug} · {ed.actualPassageCount}/{ed.expectedVerseCount || '?'} passages
                    </span>
                  </div>
                  <h2
                    className="text-lg font-bold mt-1"
                    style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
                  >
                    {ed.title}
                  </h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(ed.state === 'DRAFT' || ed.state === 'ROLLED_BACK') && (
                    <ChitiButton
                      size="sm"
                      variant="secondary"
                      loading={busyId === `${ed.id}:VALIDATE`}
                      onClick={() => void runTransition(ed.id, 'VALIDATE')}
                    >
                      <FileCheck2 size={14} className="mr-1" />
                      Run QA Validation
                    </ChitiButton>
                  )}
                  {ed.state === 'VALIDATION_PASSED' && (
                    <ChitiButton
                      size="sm"
                      variant="primary"
                      loading={busyId === `${ed.id}:SCHOLAR_REVIEW`}
                      onClick={() => void runTransition(ed.id, 'SCHOLAR_REVIEW')}
                    >
                      <CheckCircle2 size={14} className="mr-1" />
                      Scholar Sign-Off
                    </ChitiButton>
                  )}
                  {ed.state === 'SCHOLAR_REVIEWED' && (
                    <ChitiButton
                      size="sm"
                      variant="primary"
                      loading={busyId === `${ed.id}:PUBLISH`}
                      onClick={() => void runTransition(ed.id, 'PUBLISH')}
                    >
                      Publish Edition
                    </ChitiButton>
                  )}
                  {ed.state === 'PUBLISHED' && (
                    <ChitiButton
                      size="sm"
                      variant="outline"
                      loading={busyId === `${ed.id}:ROLLBACK`}
                      onClick={() => void runTransition(ed.id, 'ROLLBACK')}
                    >
                      <RotateCcw size={14} className="mr-1" />
                      Rollback Snapshot
                    </ChitiButton>
                  )}
                </div>
              </div>

              {ed.validationReport && ed.validationReport.issues.length > 0 && (
                <div
                  className="p-3 rounded-lg border text-xs space-y-1"
                  style={{
                    background: 'color-mix(in srgb, var(--color-status-warning) 8%, var(--color-surface-2))',
                    borderColor: 'var(--color-status-warning)',
                  }}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldAlert size={14} />
                    <span>Validation Diagnostics ({ed.validationReport.issues.length})</span>
                  </div>
                  {ed.validationReport.issues.map((iss, idx) => (
                    <div key={idx}>
                      <strong>[{iss.code}]</strong> {iss.message}
                    </div>
                  ))}
                </div>
              )}

              {ed.auditLogs.length > 0 && (
                <div className="text-[11px] space-y-1 pt-1" style={{ color: 'var(--color-text-secondary)' }}>
                  <div className="font-semibold uppercase tracking-wider">Audit Log</div>
                  {ed.auditLogs.slice(0, 3).map((l) => (
                    <div key={l.id}>
                      {l.fromState ? `${l.fromState} → ` : ''}
                      <strong>{l.toState}</strong> · {l.note}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ChitiCard>
        ))}
      </div>
    </div>
  );
}
