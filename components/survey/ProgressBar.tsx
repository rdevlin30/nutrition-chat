'use client';

import { useFormStore, minutesRemaining } from '@/lib/store/useFormStore';
import { ptBR } from '@/lib/i18n';
import { SECTIONS } from '@/lib/schema';

export function ProgressBar({ sectionIndex }: { sectionIndex: number }) {
  const answers = useFormStore((s) => s.answers);
  const skipped = useFormStore((s) => s.skipped);
  const mins = minutesRemaining(answers, skipped);
  const pct = Math.round(((sectionIndex) / SECTIONS.length) * 100);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>{ptBR.progress.section(Math.min(sectionIndex + 1, SECTIONS.length), SECTIONS.length)}</span>
        <span aria-live="polite">{ptBR.progress.remaining(mins)}</span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progresso"
      >
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${Math.max(4, pct)}%`, background: 'var(--primary)' }}
        />
      </div>
    </div>
  );
}
