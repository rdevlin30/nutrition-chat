import { NextRequest, NextResponse } from 'next/server';
import { getTranscribeProvider } from '@/lib/transcribe/provider';

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

// Diagnostic: shows which provider the live build sees and whether a key is
// present (booleans only — never the key value). Visit /api/transcribe.
export async function GET() {
  return NextResponse.json({
    provider: (process.env.TRANSCRIBE_PROVIDER || 'mock').toLowerCase(),
    hasGroqKey: !!process.env.GROQ_API_KEY,
    hasOpenAIKey: !!process.env.OPENAI_API_KEY,
    build: process.env.COMMIT_REF || null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get('audio');
    const language = (form.get('language') as string) || 'pt-BR';

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'missing_audio' }, { status: 400 });
    }
    const blob = file as File;
    if (blob.size === 0) {
      return NextResponse.json({ error: 'empty_audio' }, { status: 400 });
    }
    if (blob.size > MAX_BYTES) {
      return NextResponse.json({ error: 'audio_too_large' }, { status: 413 });
    }

    const audio = await blob.arrayBuffer();
    const mimeType = blob.type || 'audio/webm';

    const provider = getTranscribeProvider();
    const result = await provider.transcribe({ audio, mimeType, language });

    // Privacy: do not log the transcript or audio.
    return NextResponse.json({
      text: result.text,
      confidence: result.confidence,
      provider: provider.name,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'transcription_failed';
    return NextResponse.json({ error: 'transcription_failed', message }, { status: 500 });
  }
}
