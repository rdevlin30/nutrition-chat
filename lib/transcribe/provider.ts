// ---------------------------------------------------------------------------
// Server-side transcription provider interface. The MediaRecorder fallback
// (used where the Web Speech API is unavailable, e.g. desktop Safari/Firefox,
// some Android webviews) uploads audio here. The concrete provider is chosen
// by env so a real one (Whisper, etc.) drops in without touching callers.
// ---------------------------------------------------------------------------

export interface TranscriptionResult {
  text: string;
  /** 0..1 if the provider reports it. */
  confidence?: number;
}

export interface TranscribeProvider {
  name: string;
  transcribe(input: {
    audio: ArrayBuffer;
    mimeType: string;
    language: string; // BCP-47, e.g. "pt-BR"
  }): Promise<TranscriptionResult>;
}

// --- Mock provider (default) ----------------------------------------------
// Deterministic, no network, no keys. Lets the whole voice pipeline — record,
// upload, parse, show-as-editable-bubble — be exercised end to end in dev and
// tests. It never pretends to be a real transcript.
const mockProvider: TranscribeProvider = {
  name: 'mock',
  async transcribe({ audio, mimeType }) {
    const seconds = estimateSeconds(audio.byteLength, mimeType);
    return {
      text: `[transcrição simulada de ${seconds}s de áudio — configure TRANSCRIBE_PROVIDER para transcrição real]`,
      confidence: 0.5,
    };
  },
};

function estimateSeconds(bytes: number, mimeType: string): number {
  // Rough: opus ~16 kB/s, generic ~32 kB/s. Just for a believable mock label.
  const perSec = mimeType.includes('opus') ? 16000 : 32000;
  return Math.max(1, Math.round(bytes / perSec));
}

// --- OpenAI Whisper adapter (opt-in via env) -------------------------------
const openaiProvider: TranscribeProvider = {
  name: 'openai',
  async transcribe({ audio, mimeType, language }) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY not set');
    const model = process.env.TRANSCRIBE_MODEL || 'whisper-1';

    const form = new FormData();
    const ext = mimeType.includes('mp4') ? 'mp4' : mimeType.includes('ogg') ? 'ogg' : 'webm';
    form.append('file', new Blob([audio], { type: mimeType }), `audio.${ext}`);
    form.append('model', model);
    form.append('language', language.split('-')[0]); // "pt-BR" -> "pt"

    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Transcription provider error ${res.status}: ${detail.slice(0, 200)}`);
    }
    const data = (await res.json()) as { text?: string };
    return { text: data.text ?? '' };
  },
};

// --- Groq Whisper adapter (free tier, OpenAI-compatible) -------------------
const groqProvider: TranscribeProvider = {
  name: 'groq',
  async transcribe({ audio, mimeType, language }) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY not set');
    const model = process.env.TRANSCRIBE_MODEL || 'whisper-large-v3-turbo';

    const form = new FormData();
    const ext = mimeType.includes('mp4') ? 'mp4' : mimeType.includes('ogg') ? 'ogg' : 'webm';
    form.append('file', new Blob([audio], { type: mimeType }), `audio.${ext}`);
    form.append('model', model);
    form.append('language', language.split('-')[0]); // "pt-BR" -> "pt"

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Transcription provider error ${res.status}: ${detail.slice(0, 200)}`);
    }
    const data = (await res.json()) as { text?: string };
    return { text: data.text ?? '' };
  },
};

const PROVIDERS: Record<string, TranscribeProvider> = {
  mock: mockProvider,
  openai: openaiProvider,
  groq: groqProvider,
};

export function getTranscribeProvider(): TranscribeProvider {
  const name = (process.env.TRANSCRIBE_PROVIDER || 'mock').toLowerCase();
  return PROVIDERS[name] ?? mockProvider;
}
