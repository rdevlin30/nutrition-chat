// Minimal Web Speech API typings (not in lib.dom reliably) + shared dictation
// types. Kept tiny and local so we don't pull a dependency.

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}
export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
  length: number;
}
export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
export interface SpeechRecognitionErrorEventLike {
  error: string; // 'not-allowed' | 'no-speech' | 'audio-capture' | 'network' | ...
  message?: string;
}
export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

export type DictationState = 'idle' | 'listening' | 'transcribing' | 'error';

export type DictationErrorKind =
  | 'permission'
  | 'no-speech'
  | 'network'
  | 'unsupported'
  | 'capture'
  | 'unknown';

export type DictationMode = 'webspeech' | 'mediarecorder' | 'none';
