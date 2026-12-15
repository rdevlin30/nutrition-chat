'use client';

import { useDictation } from '@/lib/speech/useDictation';
import { ptBR } from '@/lib/i18n';

const c = ptBR.chat;

export function PushToTalk({
  draft,
  setDraft,
  onSend,
  disabled,
}: {
  draft: string;
  setDraft: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
}) {
  const dict = useDictation({
    onResult: (text) => setDraft(draft ? `${draft} ${text}` : text),
  });
  const listening = dict.state === 'listening';
  const transcribing = dict.state === 'transcribing';

  const toggleMic = () => {
    if (listening) dict.stop();
    else if (!transcribing) dict.start();
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 pb-safe backdrop-blur"
      style={{ borderColor: 'var(--border)' }}
    >
      {/* live transcript / errors */}
      {(listening && dict.interim) || (dict.state === 'error' && dict.errorKind) ? (
        <div className="mx-auto max-w-2xl px-4 pt-2">
          {listening && dict.interim && (
            <p className="text-sm italic text-muted" aria-live="polite">
              {dict.interim}
            </p>
          )}
          {dict.state === 'error' && dict.errorKind && (
            <p className="text-sm" style={{ color: 'var(--danger)' }} role="status">
              {ptBR.mic.errors[dict.errorKind]}
            </p>
          )}
        </div>
      ) : null}

      <div className="mx-auto flex max-w-2xl items-end gap-2 px-4 py-3">
        <textarea
          className="input flex-1"
          rows={1}
          value={draft}
          placeholder={c.inputPlaceholder}
          aria-label={c.inputPlaceholder}
          disabled={disabled}
          style={{ resize: 'none', minHeight: 48, maxHeight: 120 }}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (draft.trim()) onSend();
            }
          }}
        />

        {dict.supported && (
          <button
            type="button"
            onClick={toggleMic}
            disabled={disabled || transcribing}
            aria-pressed={listening}
            aria-label={listening ? ptBR.mic.stop : c.holdToTalk}
            className="flex shrink-0 items-center justify-center rounded-full transition-colors"
            style={{
              width: 48,
              height: 48,
              border: `1.5px solid ${listening ? 'var(--primary)' : 'var(--border)'}`,
              background: listening ? 'var(--primary)' : 'var(--surface)',
              color: listening ? 'var(--primary-fg)' : 'var(--foreground)',
            }}
          >
            {listening ? (
              <span className="h-3 w-3 rounded-sm" style={{ background: 'currentColor' }} />
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
                <path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            )}
          </button>
        )}

        <button
          type="button"
          className="btn btn-primary shrink-0"
          style={{ width: 48, height: 48, padding: 0, borderRadius: 999 }}
          onClick={onSend}
          disabled={disabled || !draft.trim()}
          aria-label={c.send}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 12l15-7-7 15-2-6-6-2z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>
  );
}
