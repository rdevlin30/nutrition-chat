'use client';

import { useState } from 'react';
import { useFormStore } from '@/lib/store/useFormStore';
import { ptBR } from '@/lib/i18n';

export function Header() {
  const token = useFormStore((s) => s.token);
  const [copied, setCopied] = useState(false);

  const continueLater = async () => {
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}?t=${token}`
        : '';
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <header
      className="sticky top-0 z-20 border-b bg-background/90 pt-safe backdrop-blur"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate font-semibold leading-tight">{ptBR.appName}</p>
        </div>
        <button type="button" className="btn btn-ghost text-sm" onClick={continueLater}>
          {copied ? 'Link copiado ✓' : ptBR.header.continueLater}
        </button>
      </div>
      <div aria-live="polite" className="sr-only">
        {copied ? 'Link para continuar depois copiado.' : ''}
      </div>
    </header>
  );
}
