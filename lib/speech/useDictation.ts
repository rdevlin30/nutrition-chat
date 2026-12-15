'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DictationErrorKind,
  DictationMode,
  DictationState,
  SpeechRecognitionLike,
} from './types';
import { createRecognizer, isWebSpeechSupported } from './webSpeech';
import { isMediaRecorderSupported, startRecording, type ActiveRecording } from './recorder';

interface Options {
  lang?: string;
  /** Called with the recognized text to append to the field. */
  onResult: (text: string) => void;
}

interface Dictation {
  state: DictationState;
  interim: string;
  errorKind: DictationErrorKind | null;
  mode: DictationMode;
  supported: boolean;
  start: () => void;
  stop: () => void;
  cancel: () => void;
  retry: () => void;
}

export function useDictation({ lang = 'pt-BR', onResult }: Options): Dictation {
  const [state, setState] = useState<DictationState>('idle');
  const [interim, setInterim] = useState('');
  const [errorKind, setErrorKind] = useState<DictationErrorKind | null>(null);

  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);
  const recordingRef = useRef<ActiveRecording | null>(null);
  const finalBufferRef = useRef('');
  const lastBlobRef = useRef<{ blob: Blob; mimeType: string } | null>(null);
  const mountedRef = useRef(true);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const mode: DictationMode = useMemo(() => {
    if (isWebSpeechSupported()) return 'webspeech';
    if (isMediaRecorderSupported()) return 'mediarecorder';
    return 'none';
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      try {
        recognizerRef.current?.abort();
      } catch {
        /* ignore */
      }
      recordingRef.current?.cancel();
    };
  }, []);

  const safeSet = useCallback(<T,>(fn: (v: T) => void, v: T) => {
    if (mountedRef.current) fn(v);
  }, []);

  const uploadBlob = useCallback(
    async (payload: { blob: Blob; mimeType: string }) => {
      setState('transcribing');
      setInterim('');
      try {
        const form = new FormData();
        form.append('audio', payload.blob, 'audio');
        form.append('language', lang);
        const res = await fetch('/api/transcribe', { method: 'POST', body: form });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const data = (await res.json()) as { text?: string };
        const text = (data.text ?? '').trim();
        if (!mountedRef.current) return;
        if (!text) {
          setErrorKind('no-speech');
          setState('error');
          return;
        }
        lastBlobRef.current = null;
        onResultRef.current(text);
        setState('idle');
      } catch {
        if (!mountedRef.current) return;
        // Keep the audio so the client can retry once connectivity is back.
        setErrorKind('network');
        setState('error');
      }
    },
    [lang],
  );

  // --- Web Speech path -----------------------------------------------------
  const startWebSpeech = useCallback(() => {
    const rec = createRecognizer(lang);
    if (!rec) {
      setErrorKind('unsupported');
      setState('error');
      return;
    }
    recognizerRef.current = rec;
    finalBufferRef.current = '';
    setInterim('');

    rec.onresult = (e) => {
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const chunk = r[0].transcript;
        if (r.isFinal) finalBufferRef.current += chunk;
        else interimText += chunk;
      }
      safeSet(setInterim, interimText);
    };
    rec.onerror = (e) => {
      const map: Record<string, DictationErrorKind> = {
        'not-allowed': 'permission',
        'service-not-allowed': 'permission',
        'no-speech': 'no-speech',
        'audio-capture': 'capture',
        network: 'network',
      };
      safeSet(setErrorKind, map[e.error] ?? 'unknown');
      safeSet(setState, 'error');
    };
    rec.onend = () => {
      recognizerRef.current = null;
      const text = finalBufferRef.current.trim();
      if (!mountedRef.current) return;
      setInterim('');
      if (text) {
        onResultRef.current(text);
        setState('idle');
      } else {
        // onerror already set a state if it fired; otherwise nothing was heard.
        setState((s) => (s === 'error' ? s : 'idle'));
      }
    };

    try {
      rec.start();
      setErrorKind(null);
      setState('listening');
    } catch {
      setErrorKind('unknown');
      setState('error');
    }
  }, [lang, safeSet]);

  // --- MediaRecorder path --------------------------------------------------
  const startRecorder = useCallback(async () => {
    try {
      setErrorKind(null);
      const active = await startRecording();
      recordingRef.current = active;
      safeSet(setState, 'listening');
    } catch (err) {
      const name = (err as Error)?.name;
      const kind: DictationErrorKind =
        name === 'NotAllowedError' || name === 'SecurityError'
          ? 'permission'
          : name === 'NotFoundError'
            ? 'capture'
            : 'unknown';
      safeSet(setErrorKind, kind);
      safeSet(setState, 'error');
    }
  }, [safeSet]);

  const start = useCallback(() => {
    if (state === 'listening' || state === 'transcribing') return;
    setErrorKind(null);
    if (mode === 'webspeech') startWebSpeech();
    else if (mode === 'mediarecorder') void startRecorder();
    else {
      setErrorKind('unsupported');
      setState('error');
    }
  }, [mode, state, startWebSpeech, startRecorder]);

  const stop = useCallback(() => {
    if (mode === 'webspeech') {
      try {
        recognizerRef.current?.stop();
      } catch {
        /* ignore */
      }
    } else if (mode === 'mediarecorder') {
      const active = recordingRef.current;
      recordingRef.current = null;
      if (!active) return;
      active.stop().then((payload) => {
        lastBlobRef.current = payload;
        if (payload.blob.size === 0) {
          safeSet(setErrorKind, 'no-speech');
          safeSet(setState, 'error');
          return;
        }
        void uploadBlob(payload);
      });
    }
  }, [mode, safeSet, uploadBlob]);

  const cancel = useCallback(() => {
    try {
      recognizerRef.current?.abort();
    } catch {
      /* ignore */
    }
    recognizerRef.current = null;
    recordingRef.current?.cancel();
    recordingRef.current = null;
    lastBlobRef.current = null;
    setInterim('');
    setErrorKind(null);
    setState('idle');
  }, []);

  const retry = useCallback(() => {
    if (lastBlobRef.current) void uploadBlob(lastBlobRef.current);
    else start();
  }, [start, uploadBlob]);

  return {
    state,
    interim,
    errorKind,
    mode,
    supported: mode !== 'none',
    start,
    stop,
    cancel,
    retry,
  };
}
