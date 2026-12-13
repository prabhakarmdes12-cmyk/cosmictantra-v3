import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { pushLeadToChitiConsole } from '@/lib/chitiCrmBridge';
import { assertDbOrMemoryAllowed, getV2MemoryState } from '@/server/auth/store';

export interface NotificationDispatchInput {
  userId: string;
  conversationId: string;
  type:
    | 'BOOKING_VERIFIED'
    | 'DELIVERABLE_PUBLISHED'
    | 'PUJA_PAYMENT_VERIFIED'
    | 'PUJA_PROOF_READY'
    | 'REPORT_READY'
    | 'PARTNER_VERIFIED'
    | 'PRACTITIONER_VERIFIED';
  title: string;
  body?: string | null;
  link?: string | null;
}

export async function dispatchPlatformNotification(input: NotificationDispatchInput): Promise<void> {
  const now = new Date();
  const safeBody = input.body?.trim().slice(0, 280) || null;
  const link = input.link?.trim() || null;

  try {
    if (assertDbOrMemoryAllowed()) {
      await db.chitigramNotification.create({
        data: {
          userId: input.userId,
          conversationId: input.conversationId,
          type: input.type,
          title: input.title,
          body: safeBody,
          link,
          read: false,
        },
      });
    } else {
      getV2MemoryState().notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        userId: input.userId,
        conversationId: input.conversationId,
        type: input.type,
        title: input.title,
        body: safeBody,
        link,
        read: false,
        createdAt: now,
      });
    }
  } catch (err) {
    console.warn('[notifications] failed to persist notification', err);
  }

  // Optional out-of-band WhatsApp / SMS webhook bridge (non-fatal)
  const webhookUrl = process.env.CT_NOTIFY_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    void fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.CT_NOTIFY_WEBHOOK_SECRET
          ? { 'x-ct-notify-secret': process.env.CT_NOTIFY_WEBHOOK_SECRET }
          : {}),
      },
      body: JSON.stringify({
        event: input.type,
        userId: input.userId,
        title: input.title,
        body: safeBody,
        link,
        timestamp: now.toISOString(),
      }),
    }).catch(() => undefined);
  }

  // Sync high-intent lifecycle notifications to Chiti Console CRM /leads if configured (non-fatal)
  if (process.env.CHITI_CONSOLE_API_KEY?.trim()) {
    void pushLeadToChitiConsole({
      name: input.title,
      source: 'WEBSITE',
      message: `${input.type}: ${safeBody || input.title}${link ? ` (${link})` : ''}`,
      products: [input.type],
    });
  }
}

export async function listUserNotifications(userId: string, limit = 25) {
  if (assertDbOrMemoryAllowed()) {
    return (await db.chitigramNotification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })) as Array<{
      id: string;
      userId: string;
      conversationId: string;
      type: string;
      title: string;
      body: string | null;
      link: string | null;
      read: boolean;
      createdAt: Date;
    }>;
  }

  return getV2MemoryState()
    .notifications.filter((n) => n.userId === userId)
    .slice(0, limit);
}

export async function markNotificationsRead(input: {
  userId: string;
  notificationId?: string;
}) {
  if (assertDbOrMemoryAllowed()) {
    await db.chitigramNotification.updateMany({
      where: {
        userId: input.userId,
        ...(input.notificationId ? { id: input.notificationId } : {}),
      },
      data: { read: true },
    });
    return;
  }

  for (const n of getV2MemoryState().notifications) {
    if (n.userId === input.userId && (!input.notificationId || n.id === input.notificationId)) {
      n.read = true;
    }
  }
}
