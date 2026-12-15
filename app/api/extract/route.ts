import { NextRequest, NextResponse } from 'next/server';
import { getExtractProvider } from '@/lib/extract/provider';
import type { ExtractRequest } from '@/lib/extract/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ExtractRequest;
    if (!body?.reply || !Array.isArray(body.fields) || body.fields.length === 0) {
      return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
    }
    // Privacy: the client sends only the current question + candidate fields,
    // never the whole profile. We never log the reply.
    const provider = getExtractProvider();
    const result = await provider.extract(body);
    return NextResponse.json({ ...result, provider: provider.name });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'extract_failed';
    return NextResponse.json({ error: 'extract_failed', message }, { status: 500 });
  }
}
