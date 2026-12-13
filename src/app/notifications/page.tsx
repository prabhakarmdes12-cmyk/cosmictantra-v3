'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { ChitiAlert, ChitiBadge, ChitiButton, ChitiCard, ChitiSkeleton } from '@chiti/ui';
import { ChitiLinkButton } from '@/components/ChitiLinkButton';

export default function NotificationsInboxPage() {
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v2/notifications', { cache: 'no-store' });
      if (res.status === 401) {
        setUnauthenticated(true);
        return;
      }
      const json = await res.json();
      setUnauthenticated(false);
      setNotifications(json.notifications ?? []);
      setUnreadCount(json.unreadCount ?? 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markAllRead = async () => {
    await fetch('/api/v2/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    await loadNotifications();
  };

  if (loading) return <ChitiSkeleton variant="rectangular" height={240} />;

  if (unauthenticated) {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <ChitiAlert
          variant="info"
          title="Sign in to view Notifications"
          description="Booking confirmations, ritual proof uploads, report generation, and verification updates appear here."
        />
        <ChitiLinkButton href="/login?next=/notifications" variant="primary">
          Sign in with Mobile OTP
        </ChitiLinkButton>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
            <Bell size={14} />
            <span>Transactional Activity Feed</span>
          </div>
          <h1
            className="text-2xl sm:text-3xl font-bold"
            style={{ fontFamily: 'var(--font-editorial)', color: 'var(--color-text-primary)' }}
          >
            Notifications ({unreadCount} Unread)
          </h1>
        </div>
        {unreadCount > 0 && (
          <ChitiButton variant="outline" size="sm" onClick={() => void markAllRead()}>
            <CheckCheck size={14} />
            Mark All Read
          </ChitiButton>
        )}
      </div>

      {notifications.length === 0 ? (
        <ChitiCard variant="outlined" padding="md">
          <ChitiCard.Header
            title="No Notifications Yet"
            description="Transactional alerts for verified bookings, ritual proofs, paid PDF reports, and KYC approvals appear here automatically."
          />
        </ChitiCard>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <ChitiCard key={n.id} variant="outlined" padding="sm">
              <ChitiCard.Body>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{n.title}</span>
                      <ChitiBadge variant={n.read ? 'default' : 'info'}>{n.read ? 'Read' : 'New'}</ChitiBadge>
                    </div>
                    {n.body && (
                      <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                        {n.body}
                      </p>
                    )}
                  </div>
                  {n.link && (
                    <ChitiLinkButton href={n.link} variant="outline" size="sm">
                      Open →
                    </ChitiLinkButton>
                  )}
                </div>
              </ChitiCard.Body>
            </ChitiCard>
          ))}
        </div>
      )}
    </div>
  );
}
