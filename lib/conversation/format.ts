import type { AnswerMap, AnswerValue, Field, TrackerValue } from '@/lib/schema';
import { FIELD_BY_ID } from '@/lib/schema';
import { effectiveTrackerItems } from '@/lib/store/useFormStore';
import { ptBR } from '@/lib/i18n';

/** Option label for a choice field value (falls back to the raw value). */
function optionLabel(field: Field, value: string): string {
  if (value === '__other') return ptBR.field.other;
  return field.options?.find((o) => o.value === value)?.label ?? value;
}

/** Human-readable display of a stored answer, for chat bubbles and chips. */
export function formatAnswer(field: Field, answers: AnswerMap): string {
  const v: AnswerValue | undefined = answers[field.id];
  const other = answers[`${field.id}__other`] as string | undefined;

  switch (field.type) {
    case 'toggle':
      return v === true ? ptBR.field.yes : v === false ? ptBR.field.no : '—';

    case 'chips-single':
    case 'radio':
    case 'select': {
      if (v == null) return '—';
      const label = optionLabel(field, String(v));
      return v === '__other' && other ? other : label;
    }

    case 'chips-multi': {
      const arr = (v as string[]) ?? [];
      if (arr.length === 0) return 'Nenhum';
      return arr.map((x) => (x === '__other' ? other || ptBR.field.other : optionLabel(field, x))).join(' · ');
    }

    case 'tracker': {
      const items = effectiveTrackerItems(field, answers);
      const tv = (v as TrackerValue) ?? {};
      const flagged = items
        .map((it) => ({ label: it.label, score: it.locked ? 0 : tv[it.id] ?? it.prefill ?? null }))
        .filter((x) => typeof x.score === 'number' && x.score > 0) as { label: string; score: number }[];
      if (flagged.length === 0) return 'Nada disso';
      return flagged.map((f) => `${f.label} ${f.score}`).join(' · ');
    }

    case 'stepper':
    case 'number':
    case 'decimal':
    case 'slider':
      if (v == null) return '—';
      return field.unit ? `${v} ${field.unit}` : String(v);

    default:
      return v == null || v === '' ? '—' : String(v);
  }
}

/** Short chip summaries for the fields a single answer filled. */
export function confirmationChips(fieldIds: string[], answers: AnswerMap) {
  return fieldIds
    .map((id) => FIELD_BY_ID[id])
    .filter(Boolean)
    .map((f) => ({ id: f.id, label: f.label, value: formatAnswer(f, answers) }));
}
