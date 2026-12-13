import { NextResponse } from 'next/server';
import { listApprovedTemplesPublic } from '@/server/partners/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || undefined;
  const deity = searchParams.get('deity') || undefined;
  const temples = await listApprovedTemplesPublic({ q, deity });
  return NextResponse.json({ ok: true, temples });
}
