import { NextResponse } from 'next/server';
import { getApprovedTempleDetailPublic } from '@/server/partners/repo';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: { id: string } }
) {
  const temple = await getApprovedTempleDetailPublic(context.params.id);
  if (!temple) {
    return NextResponse.json({ ok: false, code: 'NOT_FOUND', error: 'Approved temple not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, temple });
}
