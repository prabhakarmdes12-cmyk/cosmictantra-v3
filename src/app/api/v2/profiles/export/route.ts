import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import { listAccountProfiles } from '@/server/auth/pjosRepo';

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const profiles = await listAccountProfiles(auth.session.accountId);
  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      accountId: auth.session.accountId,
      displayName: auth.session.displayName,
      phone: auth.session.phone,
      roles: auth.session.roles,
    },
    profiles,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="cosmictantra-data-export.json"',
    },
  });
}
