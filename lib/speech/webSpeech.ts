'use client';

import type { SpeechRecognitionLike } from './types';

type Ctor = new () => SpeechRecognitionLike;

function getCtor(): Ctor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: Ctor;
    webkitSpeechRecognition?: Ctor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * iOS Safari exposes webkitSpeechRecognition but it is unreliable — it often
 * errors "not-allowed" without ever showing a mic prompt. On iOS we prefer the
 * MediaRecorder path, whose getUserMedia call triggers the real permission
 * sheet.
 */
export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iP(hone|od|ad)/.test(navigator.userAgent) ||
    // iPadOS reports as Mac but has touch
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1)
  );
}

export function isWebSpeechSupported(): boolean {
  if (isIOS()) return false;
  return getCtor() !== null;
}

export function createRecognizer(lang: string): SpeechRecognitionLike | null {
  const Ctor = getCtor();
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  return rec;
}
