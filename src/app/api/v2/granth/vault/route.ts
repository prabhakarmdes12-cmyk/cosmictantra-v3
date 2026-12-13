import { NextResponse } from 'next/server';
import { requireSession } from '@/server/auth/rbac';
import {
  createAccountCollection,
  deleteAccountAnnotation,
  getGranthVaultForAccount,
  syncGuestVaultToAccount,
  upsertAccountAnnotation,
  upsertAccountProgress,
} from '@/server/granth/repo';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const vault = await getGranthVaultForAccount(auth.session.accountId);
  return NextResponse.json({
    ok: true,
    accountId: auth.session.accountId,
    ...vault,
  });
}

export async function POST(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    progressItems?: Array<{
      workSlug: string;
      editionId?: string;
      sectionId: string;
      sectionTitle: string;
      passageKey: string;
      shlokaNo?: string | null;
      percentComplete?: number;
    }>;
    annotations?: Array<{
      workSlug: string;
      bookTitle: string;
      sectionId: string;
      passageKey: string;
      shlokaNo?: string | null;
      excerpt: string;
      note?: string;
    }>;
  } | null;

  if (!body) {
    return NextResponse.json({ ok: false, error: 'Invalid sync payload' }, { status: 400 });
  }

  const synced = await syncGuestVaultToAccount(auth.session.accountId, body);
  const vault = await getGranthVaultForAccount(auth.session.accountId);
  return NextResponse.json({ ok: true, synced, ...vault });
}

export async function PUT(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as Record<string, any> | null;
  if (!body?.type) {
    return NextResponse.json({ ok: false, error: 'type is required (PROGRESS | ANNOTATION | COLLECTION)' }, { status: 400 });
  }

  if (body.type === 'PROGRESS') {
    if (!body.workSlug || !body.sectionId) {
      return NextResponse.json({ ok: false, error: 'workSlug and sectionId required' }, { status: 400 });
    }
    const progress = await upsertAccountProgress(auth.session.accountId, {
      workSlug: String(body.workSlug),
      editionId: String(body.editionId || `${body.workSlug}-edition`),
      sectionId: String(body.sectionId),
      sectionTitle: String(body.sectionTitle || body.sectionId),
      passageKey: String(body.passageKey || `${body.sectionId}:1`),
      shlokaNo: body.shlokaNo ? String(body.shlokaNo) : null,
      percentComplete: Number(body.percentComplete) || 0,
    });
    return NextResponse.json({ ok: true, progress });
  }

  if (body.type === 'ANNOTATION') {
    if (!body.workSlug || !body.passageKey) {
      return NextResponse.json({ ok: false, error: 'workSlug and passageKey required' }, { status: 400 });
    }
    const annotation = await upsertAccountAnnotation(auth.session.accountId, {
      workSlug: String(body.workSlug),
      bookTitle: String(body.bookTitle || body.workSlug),
      sectionId: String(body.sectionId || ''),
      passageKey: String(body.passageKey),
      shlokaNo: body.shlokaNo ? String(body.shlokaNo) : null,
      kind: body.kind === 'HIGHLIGHT' || body.kind === 'BOOKMARK' ? body.kind : undefined,
      highlightColor: body.highlightColor ? String(body.highlightColor) : null,
      excerpt: String(body.excerpt || body.passageKey),
      note: typeof body.note === 'string' ? body.note : '',
      collectionId: body.collectionId ? String(body.collectionId) : null,
    });
    return NextResponse.json({ ok: true, annotation });
  }

  if (body.type === 'COLLECTION') {
    if (!body.title?.trim()) {
      return NextResponse.json({ ok: false, error: 'Collection title required' }, { status: 400 });
    }
    const collection = await createAccountCollection(auth.session.accountId, {
      title: String(body.title),
      description: body.description ? String(body.description) : undefined,
      initialRef: body.initialRef,
    });
    return NextResponse.json({ ok: true, collection }, { status: 201 });
  }

  return NextResponse.json({ ok: false, error: 'Unsupported type' }, { status: 400 });
}

export async function DELETE(req: Request) {
  const auth = await requireSession(req);
  if (!auth.ok) return auth.response;

  const url = new URL(req.url);
  const annotationId = url.searchParams.get('annotationId')?.trim() || '';
  if (!annotationId) {
    return NextResponse.json({ ok: false, error: 'annotationId query param required' }, { status: 400 });
  }

  const outcome = await deleteAccountAnnotation(auth.session.accountId, annotationId);
  if (outcome === 'FORBIDDEN') {
    return NextResponse.json({ ok: false, code: 'FORBIDDEN', error: 'Not owner of annotation' }, { status: 403 });
  }
  if (outcome === 'NOT_FOUND') {
    return NextResponse.json({ ok: false, code: 'NOT_FOUND', error: 'Annotation not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, deletedId: annotationId });
}
