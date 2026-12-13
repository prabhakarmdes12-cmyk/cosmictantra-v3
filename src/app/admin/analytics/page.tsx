'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, BarChart3, CheckCircle2, Flame, ShieldCheck, Users } from 'lucide-react';
import { ChitiAlert, ChitiBadge, ChitiCard, ChitiSkeleton, ChitiStatCard } from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/v2/admin/analytics', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (res.status === 401 || res.status === 403) {
        setAuthError(json?.error || 'Admin access required.');
        return;
      }
      setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <ChitiSkeleton variant="rectangular" height={280} />;

  if (authError) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert variant="error" title="Admin Analytics Restricted" description={authError} />
        <ChitiLinkButton href="/login?next=/admin/analytics" variant="primary">
          Sign in as Admin
        </ChitiLinkButton>
      </div>
    );
  }

  const m = data?.metrics;
  const sys = data?.systemReadiness;
  const astroPct = Math.min(100, Math.round(((m?.launchTargets?.astrologersApproved ?? 0) / 10) * 100));
  const templePct = Math.min(100, Math.round(((m?.launchTargets?.templesApproved ?? 0) / 10) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
            <BarChart3 size={14} />
            <span>Launch Control &amp; Operations (WF18)</span>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Marketplace Analytics &amp; 10+10 Readiness
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ChitiLinkButton href="/admin/verification" variant="outline" size="sm">
            Astrologer Queue
          </ChitiLinkButton>
          <ChitiLinkButton href="/admin/partners" variant="outline" size="sm">
            Temple Queue
          </ChitiLinkButton>
          <ChitiLinkButton href="/admin/commerce" variant="outline" size="sm">
            Commerce &amp; Payouts
          </ChitiLinkButton>
        </div>
      </div>

      {/* 10+10 Supply Target Progress */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="10-Astrologer Launch Supply"
            description={`${m?.launchTargets?.astrologersApproved ?? 0} of 10 approved (${m?.supply?.astrologersPendingReview ?? 0} awaiting review)`}
            action={<Users size={18} style={{ color: 'var(--color-brand-primary)' }} />}
          />
          <ChitiCard.Body>
            <div className="space-y-2">
              <div className="w-full h-3 rounded-full overflow-hidden" style={{ background: 'var(--color-surface-2)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${astroPct}%`, background: 'linear-gradient(90deg, #4B126D 0%, #9122AA 100%)' }}
                />
              </div>
              <div className="text-xs flex justify-between" style={{ color: 'var(--color-text-secondary)' }}>
                <span>Available Now Express: {m?.supply?.astrologersAvailableNow ?? 0}</span>
                <span>Total Applications: {m?.supply?.astrologersTotal ?? 0}</span>
              </div>
            </div>
          </ChitiCard.Body>
        </ChitiCard>

        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="10-Temple Partner Launch Supply"
            description={`${m?.launchTargets?.templesApproved ?? 0} of 10 approved (${m?.supply?.templesPendingReview ?? 0} awaiting review)`}
            action={<Flame size={18} style={{ color: 'var(--color-brand-secondary)' }} />}
          />
          <ChitiCard.Body>
            <div className="space-y-2">
              <div className="w-full h-3 rounded-full overflow-hidden" style={{ background: 'var(--color-surface-2)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${templePct}%`, background: 'linear-gradient(90deg, #8E6F1D 0%, #D4AF37 100%)' }}
                />
              </div>
              <div className="text-xs flex justify-between" style={{ color: 'var(--color-text-secondary)' }}>
                <span>Published Puja Rituals: {m?.supply?.activePujaServices ?? 0}</span>
                <span>Total Temple Apps: {m?.supply?.templesTotal ?? 0}</span>
              </div>
            </div>
          </ChitiCard.Body>
        </ChitiCard>
      </div>

      {/* Live Revenue & Volume Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ChitiStatCard
          label="Gross Marketplace GMV"
          value={`₹${m?.commerce?.totalGrossRevenueInr ?? 0}`}
          delta={`${m?.commissionRatePercent ?? 15}% platform fee`}
          trend="up"
          helperText="Consultations + Temple Pujas + Reports"
        />
        <ChitiStatCard
          label="Consultations"
          value={`${m?.commerce?.consultationsPaid ?? 0} Paid`}
          delta={`${m?.commerce?.consultationsCompleted ?? 0} Completed`}
          trend="up"
          helperText={`₹${m?.commerce?.consultationGrossInr ?? 0} gross volume`}
        />
        <ChitiStatCard
          label="Temple Sankalpa Pujas"
          value={`${m?.commerce?.pujaOrdersPaid ?? 0} Paid`}
          delta={`${m?.commerce?.pujaOrdersCompleted ?? 0} With Proof`}
          trend="up"
          helperText={`₹${m?.commerce?.pujaGrossInr ?? 0} gross volume`}
        />
        <ChitiStatCard
          label="Paid PDF Reports"
          value={`${m?.commerce?.reportOrdersReady ?? 0} Ready`}
          delta={`${m?.commerce?.reportOrdersFailed ?? 0} Failed`}
          trend="up"
          helperText={`₹${m?.commerce?.reportGrossInr ?? 0} gross volume`}
        />
      </div>

      {/* Infrastructure & Compliance Readiness */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Runtime Readiness & Cutover Telemetry"
          description="Live server persistence, payment gateway, private media storage, and notification dispatch state."
          action={<Activity size={18} style={{ color: 'var(--color-status-success)' }} />}
        />
        <ChitiCard.Body>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg" style={{ background: 'var(--color-surface-2)' }}>
              <div style={{ color: 'var(--color-text-secondary)' }}>Persistence Layer</div>
              <div className="font-bold mt-1">{sys?.persistenceMode}</div>
            </div>
            <div className="p-3 rounded-lg" style={{ background: 'var(--color-surface-2)' }}>
              <div style={{ color: 'var(--color-text-secondary)' }}>Razorpay Gateway</div>
              <div className="font-bold mt-1">{sys?.razorpayMode}</div>
            </div>
            <div className="p-3 rounded-lg" style={{ background: 'var(--color-surface-2)' }}>
              <div style={{ color: 'var(--color-text-secondary)' }}>Private Media Custody</div>
              <div className="font-bold mt-1">{sys?.storageDriver}</div>
            </div>
            <div className="p-3 rounded-lg" style={{ background: 'var(--color-surface-2)' }}>
              <div style={{ color: 'var(--color-text-secondary)' }}>Settlements Disbursed</div>
              <div className="font-bold mt-1">
                ₹{m?.payouts?.totalDisbursedNetInr ?? 0} ({m?.payouts?.pendingRequests ?? 0} pending)
              </div>
            </div>
          </div>
        </ChitiCard.Body>
      </ChitiCard>

      {/* Verification Audit Log */}
      <ChitiCard variant="outlined" padding="md">
        <ChitiCard.Header
          title="Recent Verification Audit Decisions (BR04)"
          action={<ShieldCheck size={18} style={{ color: 'var(--color-brand-primary)' }} />}
        />
        <ChitiCard.Body>
          {(m?.recentVerificationLogs ?? []).length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
              No verification transitions recorded in this session yet.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {m.recentVerificationLogs.map((log: any) => (
                <div
                  key={log.id}
                  className="p-3 rounded-lg flex flex-wrap items-center justify-between gap-2"
                  style={{ background: 'var(--color-surface-2)' }}
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} style={{ color: 'var(--color-status-success)' }} />
                    <span>
                      <strong>{log.fromStatus || 'NEW'} → {log.toStatus}</strong> · Consultant {log.consultantId.slice(0, 8)}
                      {log.reason ? ` · "${log.reason}"` : ''}
                    </span>
                  </div>
                  <ChitiBadge variant="default">Actor {log.actorAccountId.slice(0, 8)}</ChitiBadge>
                </div>
              ))}
            </div>
          )}
        </ChitiCard.Body>
      </ChitiCard>
    </div>
  );
}
