'use client';

import { SECTIONS } from '@/lib/schema';
import { useFormStore, skippedOrMissing } from '@/lib/store/useFormStore';
import { ptBR } from '@/lib/i18n';

interface Props {
  onNavigate: (index: number) => void;
  onSubmit: () => void;
}

export function ReviewScreen({ onNavigate, onSubmit }: Props) {
  const answers = useFormStore((s) => s.answers);
  const skipped = useFormStore((s) => s.skipped);
  const missing = skippedOrMissing(answers, skipped);

  // Group missing by section (in schema order).
  const groups = SECTIONS.map((s, i) => ({
    index: i,
    title: s.title,
    fields: missing.filter((f) => s.fields.some((sf) => sf.id === f.id)),
  })).filter((g) => g.fields.length > 0);

  const allDone = missing.length === 0;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28">
      <h2 className="mb-1 text-2xl font-semibold">{ptBR.review.title}</h2>
      <p className="mb-6 text-muted">{allDone ? ptBR.review.allDone : ptBR.review.someSkipped}</p>

      {groups.map((g) => (
        <div key={g.index} className="mb-5">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{g.title}</h3>
          <ul className="flex flex-col gap-2">
            {g.fields.map((f) => (
              <li key={f.id} className="card flex items-center justify-between gap-3 p-3">
                <span className="text-sm">{f.label}</span>
                <button
                  type="button"
                  className="shrink-0 text-sm font-semibold text-primary"
                  onClick={() => onNavigate(g.index)}
                >
                  {ptBR.review.goTo}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div
        className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 pb-safe backdrop-blur"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 pt-3">
          <button type="button" className="btn btn-ghost" onClick={() => onNavigate(SECTIONS.length - 1)}>
            {ptBR.nav.back}
          </button>
          <button type="button" className="btn btn-primary flex-1" onClick={onSubmit}>
            {ptBR.review.submit}
          </button>
        </div>
      </div>
    </div>
  );
}
