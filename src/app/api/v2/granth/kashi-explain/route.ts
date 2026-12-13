import { NextResponse } from 'next/server';
import { getChatSafetyReply } from '@/lib/ai/chatSafety';
import { findCatalogWork, loadCatalogWorkContent } from '@/lib/granth/catalog';
import { retrieveGroundedPassages } from '@/lib/granth/retrieval';
import { detectCrisis, SAFETY_GUIDANCE } from '@/lib/kashi/emotionalSupport';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    bookId?: string;
    sectionId?: string;
    passageKey?: string;
    shlokaNo?: string;
    question?: string;
    lang?: 'hi' | 'en';
  } | null;

  const bookId = typeof body?.bookId === 'string' ? body.bookId.trim() : '';
  const sectionId = typeof body?.sectionId === 'string' ? body.sectionId.trim() : '';
  const passageKey = typeof body?.passageKey === 'string' ? body.passageKey.trim() : '';
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  const lang = body?.lang === 'en' ? 'en' : 'hi';

  if (!bookId || !question) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_INPUT', error: 'bookId and question are required.' },
      { status: 400 }
    );
  }

  // 1. Strict crisis safety bypass FIRST
  const safety = getChatSafetyReply(question, lang);
  if (detectCrisis(question) || Boolean(safety)) {
    return NextResponse.json({
      ok: true,
      safetyTriggered: true,
      suppressCommercial: true,
      layerBadge: 'SAFETY_GUIDANCE',
      explanation: safety || SAFETY_GUIDANCE,
      citations: [],
      crossReferences: [],
      uncertaintyNote: null,
    });
  }

  // 2. Deterministic passage resolution against the stored canonical library
  const meta = findCatalogWork(bookId);
  const work = meta ? await loadCatalogWorkContent(bookId) : null;
  if (!meta || !work) {
    return NextResponse.json(
      {
        ok: false,
        code: 'UNKNOWN_BOOK',
        error: `Work "${bookId}" is not stored in the verified Granth catalog.`,
      },
      { status: 404 }
    );
  }

  const section =
    work.sections.find((s) => s.id === sectionId) ?? work.sections[0] ?? null;
  const passage =
    section?.passages.find((p) => p.key === passageKey || (body?.shlokaNo && p.shlokaNo === body.shlokaNo)) ??
    section?.passages[0] ??
    null;

  if (!section || !passage) {
    return NextResponse.json(
      {
        ok: false,
        code: 'PASSAGE_NOT_STORED',
        error: 'The requested passage was not found in this stored edition.',
      },
      { status: 404 }
    );
  }

  // 3. Search canonical stored Granth corpus for real lexical cross-references
  const retrieval = await retrieveGroundedPassages(
    `${question} ${passage.original.slice(0, 100)} ${passage.hindi.slice(0, 120)}`,
    { limit: 3 }
  );

  const citations = [
    {
      bookId: meta.slug,
      title: meta.title,
      sectionId: section.id,
      sectionTitle: section.title,
      passageKey: passage.key,
      shlokaNo: passage.shlokaNo ?? passage.key,
      editionId: meta.editionId,
      href: `/granth/${encodeURIComponent(meta.slug)}/read?section=${encodeURIComponent(section.id)}`,
      isPrimary: true,
    },
    ...retrieval.results
      .filter((r) => !(r.bookId === meta.slug && r.passage.passageId === passage.key))
      .slice(0, 2)
      .map((r) => ({
        bookId: r.bookId,
        title: r.bookTitle,
        sectionId: r.passage.sectionId,
        sectionTitle: r.reference,
        passageKey: r.passage.passageId,
        shlokaNo: r.reference,
        editionId: r.editionId,
        href: `/granth/${encodeURIComponent(r.bookId)}/read?section=${encodeURIComponent(r.passage.sectionId)}`,
        isPrimary: false,
      })),
  ];

  // 4. Grounded synthesis strictly separated from canonical text + uncertainty disclosure
  const qLower = question.toLowerCase();
  const asksCommentaryOrHistory =
    /(commentary|bhashya|tika|shankara|ramanuja|madhva|variant|history|date|who wrote|भाष्य|टीका|शंकराचार्य|रामानुज)/i.test(
      qLower
    );

  const uncertaintyNote = asksCommentaryOrHistory
    ? lang === 'en'
      ? 'No formal Acharya commentary (Bhashya/Tika) layer is stored yet for this edition; CosmicTantra does not synthesize unstored classical commentaries from memory.'
      : 'इस संस्करण में अभी किसी आचार्य की अलग भाष्य/टीका संग्रहीत नहीं है; मैं बिना संग्रहीत स्रोत के कोई टीका कल्पना से नहीं जोड़ूँगी।'
    : !meta.hasHindi || !passage.hindi?.trim()
      ? lang === 'en'
        ? `This edition (${meta.editionId}) stores the original Mūla text without an attached translation layer; cross-references shown are strictly lexical matches from stored texts.`
        : `इस संस्करण (${meta.editionId}) में केवल मूल पाठ संग्रहीत है, हिन्दी अनुवाद संलग्न नहीं है।`
      : lang === 'en'
        ? `Grounded strictly in stored ${meta.titleEn} (${meta.editionId}). Tagged AI-assisted reflection — distinct from canonical Mūla.`
        : `${meta.title} (${meta.editionId}) के संग्रहीत मूल पाठ व भावार्थ पर आधारित — यह काशी सहायक की संदर्भित व्याख्या है, मूल शास्त्र वचन से पृथक्।`;

  const storedSummary = passage.hindi?.trim()
    ? lang === 'en'
      ? `In ${meta.titleEn} (${section.title}${passage.shlokaNo ? ` · ${passage.shlokaNo}` : ''}), the stored verse states: "${passage.hindi}"`
      : `${meta.title} (${section.title}${passage.shlokaNo ? ` · ${passage.shlokaNo}` : ''}) के संग्रहीत पाठ का भावार्थ यह है: "${passage.hindi}"`
    : lang === 'en'
      ? `This passage in ${meta.titleEn} (${section.title}${passage.shlokaNo ? ` · ${passage.shlokaNo}` : ''}) preserves the original Awadhi/Sanskrit Mūla without a stored Hindi meaning layer.`
      : `${meta.title} (${section.title}${passage.shlokaNo ? ` · ${passage.shlokaNo}` : ''}) में केवल मूल पाठ सुरक्षित है।`;

  const practiceGuidance =
    retrieval.results.length > 0
      ? lang === 'en'
        ? `Related verses matched in the stored corpus (${retrieval.results.map((r) => r.reference).join(', ')}) reinforce contemplating this passage steadily rather than rushing toward outcomes.`
        : `संग्रहीत ग्रन्थों में इससे जुड़े संदर्भ (${retrieval.results.map((r) => r.reference).join(', ')}) इसी भाव की पुष्टि करते हैं — पाठ को शांत चित्त से धारण करें।`
      : lang === 'en'
        ? 'Reflect quietly on the direct stored wording above; you may bookmark this stanza or discuss how it applies to your family life with a verified CosmicTantra scholar.'
        : 'ऊपर दिए गए प्रमाणित पाठ पर शांत चित्त से मनन करें; आप इसे बुकमार्क कर सकते हैं या सत्यापित विद्वान् से परामर्श ले सकते हैं।';

  return NextResponse.json({
    ok: true,
    safetyTriggered: false,
    suppressCommercial: false,
    layerBadge: 'AI_REFLECTION',
    editionId: meta.editionId,
    storedPassage: {
      shlokaNo: passage.shlokaNo ?? passage.key,
      original: passage.original,
      hindi: passage.hindi || null,
    },
    explanation: `${storedSummary}\n\n${practiceGuidance}`,
    citations,
    crossReferences: meta.crossReferences ?? [],
    variants: meta.variants ?? [],
    uncertaintyNote,
  });
}
