'use client';

import { useDictation } from '@/lib/speech/useDictation';
import { ptBR } from '@/lib/i18n';

const m = ptBR.mic;

export function MicButton({
  onAppend,
  fieldLabel,
}: {
  onAppend: (text: string) => void;
  fieldLabel?: string;
}) {
  const dict = useDictation({ onResult: onAppend });

  // Voice is always optional — if unsupported, render nothing and let the
  // client type.
  if (!dict.supported) return null;

  const listening = dict.state === 'listening';
  const transcribing = dict.state === 'transcribing';
  const active = listening || transcribing;

  const toggle = () => {
    if (listening) dict.stop();
    else if (!transcribing) dict.start();
  };

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={listening}
          aria-label={
            listening ? m.stop : transcribing ? m.transcribing : `${m.start}${fieldLabel ? ': ' + fieldLabel : ''}`
          }
          disabled={transcribing}
          className="inline-flex items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors"
          style={{
            minHeight: 40,
            border: `1.5px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
            background: listening ? 'color-mix(in srgb, var(--primary) 14%, var(--surface))' : 'var(--surface)',
            color: active ? 'var(--primary)' : 'var(--foreground)',
          }}
        >
          <MicGlyph active={listening} />
          <span>{listening ? m.listening : transcribing ? m.transcribing : m.start}</span>
          {listening && <PulseDot />}
        </button>

        {dict.state === 'error' && dict.errorKind === 'network' && (
          <button type="button" className="text-sm font-semibold text-primary" onClick={dict.retry}>
            {m.retry}
          </button>
        )}
      </div>

      {/* Live transcript while speaking (announced) */}
      {listening && dict.interim && (
        <p className="mt-1 text-sm italic text-muted" aria-live="polite">
          {dict.interim}
        </p>
      )}

      {/* Error messaging — always offers typing as the fallback */}
      {dict.state === 'error' && dict.errorKind && (
        <p className="mt-1 text-sm" style={{ color: 'var(--danger)' }} role="status">
          {m.errors[dict.errorKind]}
        </p>
      )}
    </div>
  );
}

function MicGlyph({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill={active ? 'var(--primary)' : 'currentColor'} />
      <path
        d="M6 11a6 6 0 0 0 12 0M12 17v4"
        stroke={active ? 'var(--primary)' : 'currentColor'}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PulseDot() {
  return (
    <span
      className="inline-block h-2 w-2 rounded-full"
      style={{ background: 'var(--danger)', animation: 'micpulse 1s ease-in-out infinite' }}
    />
  );
}
