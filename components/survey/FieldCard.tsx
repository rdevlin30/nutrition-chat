'use client';

import type { Field } from '@/lib/schema';
import { useFormStore } from '@/lib/store/useFormStore';
import { ptBR } from '@/lib/i18n';
import { FieldInput } from './FieldInput';

export function FieldCard({ field }: { field: Field }) {
  const skipped = useFormStore((s) => !!s.skipped[field.id]);
  const skip = useFormStore((s) => s.skip);
  const unskip = useFormStore((s) => s.unskip);

  return (
    <section className="card p-4" aria-labelledby={`${field.id}-label`}>
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="flex-1">
          <h3 id={`${field.id}-label`} className="font-medium leading-snug">
            {field.label}
            {field.required && (
              <span className="ml-1 text-danger" aria-hidden="true">
                *
              </span>
            )}
          </h3>
          {field.help && <p className="mt-1 text-sm text-muted">{field.help}</p>}
        </div>
        {!field.required && (
          <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">
            {ptBR.field.optional}
          </span>
        )}
      </div>

      {skipped ? (
        <div className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2">
          <span className="text-sm text-muted">{ptBR.field.skipped}</span>
          <button type="button" className="text-sm font-semibold text-primary" onClick={() => unskip(field.id)}>
            {ptBR.nav.edit}
          </button>
        </div>
      ) : (
        <>
          <FieldInput field={field} />
          {field.sensitive && (
            <button
              type="button"
              className="mt-2 text-sm text-muted underline underline-offset-2"
              onClick={() => skip(field.id)}
            >
              {ptBR.field.preferNotToSay}
            </button>
          )}
          {!field.required && !field.sensitive && (
            <button
              type="button"
              className="mt-2 text-sm text-muted underline underline-offset-2"
              onClick={() => skip(field.id)}
            >
              {ptBR.nav.skip}
            </button>
          )}
        </>
      )}
    </section>
  );
}
