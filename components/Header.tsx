'use client';

import { useState } from 'react';
import { useFormStore } from '@/lib/store/useFormStore';
import { isTTSSupported, cancelSpeech } from '@/lib/speech/tts';
import { ptBR } from '@/lib/i18n';

export function Header({ showControls }: { showControls?: boolean }) {
  const token = useFormStore((s) => s.token);
  const mode = useFormStore((s) => s.mode);
  const setMode = useFormStore((s) => s.setMode);
  const ttsEnabled = useFormStore((s) => s.ttsEnabled);
  const setTts = useFormStore((s) => s.setTts);
  const [copied, setCopied] = useState(false);

  const continueLater = async () => {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}?t=${token}`
        : '';
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* ignore */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const toggleTts = () => {
    const next = !ttsEnabled;
    setTts(next);
    if (!next) cancelSpeech();
  };

  return (
    <header
      className="sticky top-0 z-30 border-b bg-background/90 pt-safe backdrop-blur"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5">
        <p className="min-w-0 shrink truncate font-semibold leading-tight">{ptBR.appName}</p>

        <div className="flex items-center gap-2">
          {showControls && (
            <>
              {/* Mode switch */}
              <div
                className="flex rounded-full p-0.5"
                style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}
                role="group"
                aria-label="Modo de resposta"
              >
                {(['survey', 'conversation'] as const).map((m) => {
                  const active = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMode(m)}
                      className="rounded-full px-3 py-1 text-sm font-medium transition-colors"
                      style={{
                        background: active ? 'var(--surface)' : 'transparent',
                        color: active ? 'var(--foreground)' : 'var(--muted)',
                        boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                      }}
                    >
                      {m === 'survey' ? ptBR.mode.survey : ptBR.mode.conversation}
                    </button>
                  );
                })}
              </div>

              {/* TTS toggle */}
              {isTTSSupported() && (
                <button
                  type="button"
                  onClick={toggleTts}
                  aria-pressed={ttsEnabled}
                  aria-label={ttsEnabled ? ptBR.header.readAloudOn : ptBR.header.readAloudOff}
                  title={ttsEnabled ? ptBR.header.readAloudOn : ptBR.header.readAloudOff}
                  className="flex items-center justify-center rounded-full"
                  style={{
                    width: 40,
                    height: 40,
                    border: `1.5px solid ${ttsEnabled ? 'var(--primary)' : 'var(--border)'}`,
                    background: ttsEnabled ? 'color-mix(in srgb, var(--primary) 14%, var(--surface))' : 'var(--surface)',
                    color: ttsEnabled ? 'var(--primary)' : 'var(--foreground)',
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                    {ttsEnabled && (
                      <path d="M16 8.5a4 4 0 0 1 0 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    )}
                  </svg>
                </button>
              )}
            </>
          )}

          <button type="button" className="btn btn-ghost text-sm" onClick={continueLater}>
            {copied ? 'Link copiado ✓' : ptBR.header.continueLater}
          </button>
        </div>
      </div>
      <div aria-live="polite" className="sr-only">
        {copied ? 'Link para continuar depois copiado.' : ''}
      </div>
    </header>
  );
}
