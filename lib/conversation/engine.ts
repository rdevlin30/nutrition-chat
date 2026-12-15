import type { AnswerMap, Condition, Field } from '@/lib/schema';
import { ALL_FIELDS, SECTIONS } from '@/lib/schema';
import { isFieldVisible, isAnswered } from '@/lib/store/useFormStore';
import type { ExtractFieldDescriptor } from '@/lib/extract/types';

/** Collect every field id referenced by a condition. */
function conditionRefs(cond: Condition, acc: Set<string>): void {
  if ('all' in cond) cond.all.forEach((c) => conditionRefs(c, acc));
  else if ('any' in cond) cond.any.forEach((c) => conditionRefs(c, acc));
  else if ('not' in cond) conditionRefs(cond.not, acc);
  else acc.add(cond.field);
}

/**
 * Fields a single free answer might also fill: the current field plus its
 * conditional children (those whose visibleIf references it) — even if not yet
 * visible, so "treino 4x por semana à noite" can fill type, frequency and time
 * together.
 */
export function candidateFields(current: Field): Field[] {
  const children = ALL_FIELDS.filter((f) => {
    if (f.id === current.id || !f.visibleIf) return false;
    const refs = new Set<string>();
    conditionRefs(f.visibleIf, refs);
    return refs.has(current.id);
  });
  return [current, ...children];
}

export function toDescriptor(field: Field): ExtractFieldDescriptor {
  return {
    id: field.id,
    type: field.type,
    label: field.label,
    conversationalPrompt: field.conversationalPrompt,
    options: field.options,
    unit: field.unit,
    min: field.min,
    max: field.max,
  };
}

/** The conversation prompt for a field. */
export function promptFor(field: Field): string {
  return field.conversationalPrompt ?? field.label;
}

/** Ordered list of fields the conversation walks (visible, non-derived). */
export function orderedVisibleFields(answers: AnswerMap): Field[] {
  return ALL_FIELDS.filter((f) => isFieldVisible(f, answers));
}

export type TurnState = 'done' | 'skipped' | 'current';

export interface Turn {
  field: Field;
  state: TurnState;
  /** True when this field is the first (visible) one of its section. */
  sectionStart?: string;
}

/** Build the chat transcript up to and including the current question. */
export function buildTranscript(answers: AnswerMap, skipped: Record<string, true>): {
  turns: Turn[];
  current: Field | null;
  complete: boolean;
} {
  const sectionFirstSeen = new Set<string>();
  const sectionOf = (id: string) => SECTIONS.find((s) => s.fields.some((f) => f.id === id));

  const turns: Turn[] = [];
  let current: Field | null = null;

  for (const field of orderedVisibleFields(answers)) {
    const sec = sectionOf(field.id);
    let sectionStart: string | undefined;
    if (sec && !sectionFirstSeen.has(sec.id)) {
      sectionFirstSeen.add(sec.id);
      sectionStart = sec.id;
    }

    if (isAnswered(field, answers)) {
      turns.push({ field, state: 'done', sectionStart });
    } else if (skipped[field.id]) {
      turns.push({ field, state: 'skipped', sectionStart });
    } else {
      current = field;
      turns.push({ field, state: 'current', sectionStart });
      break;
    }
  }

  return { turns, current, complete: current === null };
}
