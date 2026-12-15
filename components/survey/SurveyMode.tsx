'use client';

import { useMemo } from 'react';
import { SECTIONS } from '@/lib/schema';
import { useFormStore, visibleFields, sectionProgress } from '@/lib/store/useFormStore';
import { ptBR } from '@/lib/i18n';
import { FieldCard } from './FieldCard';
import { ProgressBar } from './ProgressBar';

interface Props {
  sectionIndex: number;
  onNavigate: (index: number) => void;
  onReview: () => void;
}

export function SurveyMode({ sectionIndex, onNavigate, onReview }: Props) {
  const answers = useFormStore((s) => s.answers);
  const skipped = useFormStore((s) => s.skipped);
  const section = SECTIONS[sectionIndex];

  const fields = useMemo(() => visibleFields(answers, section.fields), [answers, section]);

  const isLast = sectionIndex === SECTIONS.length - 1;
  const celebrate = ptBR.celebrate[sectionIndex % ptBR.celebrate.length];

  return (
    <div className="mx-auto flex w-full max-w-5xl gap-6 px-4">
      {/* Desktop section nav */}
      <nav className="hidden w-56 shrink-0 md:block" aria-label="Seções">
        <ol className="sticky top-4 flex flex-col gap-1">
          {SECTIONS.map((s, i) => {
            const { ratio } = sectionProgress(s.id, answers, skipped);
            const active = i === sectionIndex;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(i)}
                  aria-current={active ? 'step' : undefined}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors"
                  style={{
                    background: active ? 'var(--surface)' : 'transparent',
                    border: `1px solid ${active ? 'var(--border)' : 'transparent'}`,
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs"
                    style={{
                      background: ratio >= 1 ? 'var(--primary)' : 'var(--surface-2)',
                      color: ratio >= 1 ? 'var(--primary-fg)' : 'var(--muted)',
                    }}
                    aria-hidden="true"
                  >
                    {ratio >= 1 ? '✓' : i + 1}
                  </span>
                  {s.title}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Content */}
      <div className="min-w-0 flex-1 pb-28">
        <div className="mb-4 md:hidden">
          <ProgressBar sectionIndex={sectionIndex} />
        </div>

        <header className="mb-4">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          {section.intro && <p className="mt-1 text-muted">{section.intro}</p>}
        </header>

        <div className="flex flex-col gap-3">
          {fields.map((f) => (
            <FieldCard key={f.id} field={f} />
          ))}
        </div>

        {sectionIndex > 0 && (
          <p className="mt-6 text-center text-sm text-muted" aria-live="polite">
            {celebrate}
          </p>
        )}
      </div>

      {/* Sticky bottom nav (thumb zone) */}
      <div
        className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 pb-safe backdrop-blur"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 pt-3">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={sectionIndex === 0}
            style={{ opacity: sectionIndex === 0 ? 0.4 : 1 }}
            onClick={() => onNavigate(sectionIndex - 1)}
          >
            {ptBR.nav.back}
          </button>
          <div className="hidden flex-1 md:block">
            <ProgressBar sectionIndex={sectionIndex} />
          </div>
          <div className="flex-1 md:hidden" />
          {isLast ? (
            <button type="button" className="btn btn-primary" onClick={onReview}>
              {ptBR.nav.review}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => onNavigate(sectionIndex + 1)}>
              {ptBR.nav.next}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
