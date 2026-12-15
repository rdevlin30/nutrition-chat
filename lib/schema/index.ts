import { z } from 'zod';
import type { Field, FormSchema, Section } from './types';
import { SECTIONS_BASE } from './questions';
import { trackerSection } from './tracker';

export * from './types';
export * from './conditions';
export { FEMALE_VISIBLE } from './questions';
export { SYSTEMS, trackerSection } from './tracker';

export const FORM_SCHEMA: FormSchema = {
  sections: [...SECTIONS_BASE, trackerSection],
};

export const SECTIONS: Section[] = FORM_SCHEMA.sections;

/** Flat lookup of every field by id. */
export const FIELD_BY_ID: Record<string, Field> = Object.fromEntries(
  SECTIONS.flatMap((s) => s.fields).map((f) => [f.id, f]),
);

export const ALL_FIELDS: Field[] = SECTIONS.flatMap((s) => s.fields);

export const getField = (id: string): Field | undefined => FIELD_BY_ID[id];

export const sectionOfField = (id: string): Section | undefined =>
  SECTIONS.find((s) => s.fields.some((f) => f.id === id));

/** Decimal comma accepted: "72,5" -> 72.5. Returns null when not a number. */
export function parseDecimalBR(raw: string): number | null {
  const normalized = raw.trim().replace(/\./g, '').replace(',', '.');
  if (normalized === '') return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

// ---------------------------------------------------------------------------
// Zod value schema per field type — the validation half of the source of
// truth. Used for the review/submit gate and (later) extraction validation.
// ---------------------------------------------------------------------------

const emailSchema = z.string().email();
const trackerValueSchema = z.record(z.string(), z.number().min(0).max(10).nullable());

export function fieldValueSchema(field: Field): z.ZodTypeAny {
  switch (field.type) {
    case 'number':
    case 'decimal':
    case 'slider':
    case 'stepper':
      return z.number();
    case 'toggle':
      return z.boolean();
    case 'chips-multi':
      return z.array(z.string());
    case 'tracker':
      return trackerValueSchema;
    case 'email':
      return emailSchema;
    default:
      return z.string();
  }
}

export interface ValidationError {
  fieldId: string;
  message: string;
}
