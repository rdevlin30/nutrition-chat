'use client';

import { ptBR } from '@/lib/i18n';

export function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-lg flex-col justify-center px-4 py-8">
      <div className="card p-6">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">
          {ptBR.appName}
        </p>
        <h1 className="mb-3 text-2xl font-semibold leading-tight">{ptBR.intro.title}</h1>
        <p className="mb-6 text-muted">{ptBR.intro.body}</p>
        <button type="button" className="btn btn-primary w-full" onClick={onStart}>
          {ptBR.intro.start}
        </button>
      </div>
      <p className="mt-4 text-center text-sm text-muted">{ptBR.tagline}</p>
    </div>
  );
}
