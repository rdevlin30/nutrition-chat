// ---------------------------------------------------------------------------
// Schema type system — single source of truth for questions, field types,
// validation and conditional logic. Both survey mode and conversation mode
// read from this. Nothing about rendering lives here.
// ---------------------------------------------------------------------------

export type AnswerPrimitive = string | number | boolean | null;
export type AnswerValue = AnswerPrimitive | string[] | TrackerValue;

/** Tracker systems store a map of item-id -> 0..10 (or null if untouched). */
export type TrackerValue = Record<string, number | null>;

export type AnswerMap = Record<string, AnswerValue | undefined>;

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'decimal' // accepts pt-BR comma decimals ("72,5")
  | 'date'
  | 'tel'
  | 'email'
  | 'cpf'
  | 'select'
  | 'radio'
  | 'chips-single'
  | 'chips-multi'
  | 'toggle' // yes/no
  | 'slider'
  | 'stepper'
  | 'cep'
  | 'autocomplete' // combobox backed by a data source (UF, município…)
  | 'tracker'; // a whole body-system card of 0..10 items

export interface Option {
  value: string;
  label: string;
}

// --- Conditional logic -----------------------------------------------------
// Conditions are data, never code, so survey and conversation modes evaluate
// them identically.

export type Condition =
  | { field: string; eq: AnswerPrimitive }
  | { field: string; in: AnswerPrimitive[] }
  | { field: string; truthy: true } // non-empty / true / > 0
  | { field: string; includes: string } // multi-select array contains value
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition };

// --- Tracker ---------------------------------------------------------------

export interface TrackerItem {
  id: string;
  label: string;
  /**
   * Deduplication: this tracker item repeats an earlier yes/no symptom.
   * `source` is the field id of that earlier answer. `absentWhen` decides,
   * from the answers, when the client already said "no" (prefill 0). When the
   * earlier answer was "yes" we only ask the 0..10 intensity.
   */
  dedupOf?: { source: string; absentWhen: Condition };
  /**
   * Carry an initial 0..10 value from another already-answered 0..10 field,
   * e.g. 'estadoEmocional.ansiedade'. Still editable by the client.
   */
  prefillFrom?: string;
  /** Item only applies conditionally (e.g. pill / genital items for female). */
  visibleIf?: Condition;
}

// --- Fields ----------------------------------------------------------------

export interface Field {
  id: string;
  type: FieldType;
  /** Canonical pt-BR label (the survey question). */
  label: string;
  /** Warmer, one-at-a-time phrasing for conversation mode. */
  conversationalPrompt?: string;
  help?: string;
  required?: boolean;

  // numeric / slider / stepper
  unit?: string;
  min?: number;
  max?: number;
  step?: number;

  // choice fields
  options?: Option[];
  /** Adds an "Outra: ___" free-text companion. */
  allowOther?: boolean;

  placeholder?: string;
  /** Data source for `autocomplete` fields. */
  source?: 'uf' | 'municipio';
  /** Soft wording + always offers "prefiro não responder". */
  sensitive?: boolean;
  /** Dictation available on text-like fields. */
  mic?: boolean;

  /** Conditional visibility. Hidden fields are never required or counted. */
  visibleIf?: Condition;

  /** Tracker body-system items (type === 'tracker'). */
  trackerItems?: TrackerItem[];

  /** Derived, not asked (e.g. idade from data de nascimento). */
  derived?: boolean;
}

export interface Section {
  id: string;
  title: string;
  /** Short friendly intro shown at the top of the section / chat turn. */
  intro?: string;
  /** Rough minutes to complete, for the time-remaining estimate. */
  estMinutes: number;
  fields: Field[];
}

export interface FormSchema {
  sections: Section[];
}
