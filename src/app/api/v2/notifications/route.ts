import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import {
  listUserNotifications,
  markNotificationsRead,
} from '@/server/notifications/dispatcher';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const notifications = await listUserNotifications(auth.session.accountId);
  const unreadCount = notifications.filter((n) => !n.read).length;
  return NextResponse.json({ ok: true, unreadCount, notifications });
}

export async function PATCH(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => ({}))) as { notificationId?: unknown };
  await markNotificationsRead({
    userId: auth.session.accountId,
    notificationId: typeof body.notificationId === 'string' ? body.notificationId : undefined,
  });
  return NextResponse.json({ ok: true });
}
