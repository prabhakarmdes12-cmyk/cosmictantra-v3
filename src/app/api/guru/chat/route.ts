import { NextRequest, NextResponse } from 'next/server';
import { processKashiSahayakQuery } from '@/lib/ai/gateway';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, history, context } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const response = await processKashiSahayakQuery(message, history || [], context || {});
    return NextResponse.json(response);
  } catch (error: any) {
    console.error('API /api/guru/chat error:', error);
    const code = typeof error?.code === 'string' ? error.code : undefined;
    const isCivilTimeError = code?.startsWith('CIVIL_TIME_') || code === 'LOCATION_UNRESOLVED';
    return NextResponse.json(
      {
        error: isCivilTimeError ? error.message : 'Internal Server Error',
        errorCode: code ?? 'INTERNAL_ERROR',
        details: isCivilTimeError ? undefined : error?.message,
      },
      { status: isCivilTimeError ? 422 : 500 }
    );
  }
}
