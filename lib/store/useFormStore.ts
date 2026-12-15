'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ALL_FIELDS,
  evalCondition,
  FIELD_BY_ID,
  isTruthyAnswer,
  SECTIONS,
} from '@/lib/schema';
import type {
  AnswerMap,
  AnswerValue,
  Field,
  TrackerValue,
} from '@/lib/schema';

export type Mode = 'survey' | 'conversation';

interface FormState {
  token: string;
  answers: AnswerMap;
  skipped: Record<string, true>;
  mode: Mode;
  /** Read questions aloud (speechSynthesis). Off by default. */
  ttsEnabled: boolean;
  /** Field id the client is currently "at", for keep-your-place on mode switch. */
  cursor: string | null;
  _hydrated: boolean;

  setMode: (m: Mode) => void;
  setTts: (on: boolean) => void;
  setCursor: (id: string | null) => void;
  setAnswer: (id: string, value: AnswerValue | undefined) => void;
  clearAnswer: (id: string) => void;
  toggleChip: (id: string, value: string) => void; // for chips-multi
  setTrackerItem: (fieldId: string, itemId: string, score: number | null) => void;
  nadaDisso: (fieldId: string) => void; // set all items of a tracker system to 0
  skip: (id: string) => void;
  unskip: (id: string) => void;
  resetAll: () => void;
}

const genToken = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

/** idade from data de nascimento (yyyy-mm-dd). */
function ageFromDob(dob: string): number | null {
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
}

export const useFormStore = create<FormState>()(
  persist(
    (set, get) => ({
      token: genToken(),
      answers: {},
      skipped: {},
      mode: 'survey',
      ttsEnabled: false,
      cursor: null,
      _hydrated: false,

      setMode: (mode) => set({ mode }),
      setTts: (ttsEnabled) => set({ ttsEnabled }),
      setCursor: (cursor) => set({ cursor }),

      setAnswer: (id, value) =>
        set((state) => {
          const answers = { ...state.answers };
          if (value === undefined || value === '' || value === null) {
            delete answers[id];
          } else {
            answers[id] = value;
          }
          // Derived: idade from data de nascimento.
          if (id === 'dataNascimento' && typeof value === 'string') {
            const age = ageFromDob(value);
            if (age != null) answers.idade = age;
            else delete answers.idade;
          }
          const skipped = { ...state.skipped };
          delete skipped[id]; // answering un-skips
          return { answers, skipped };
        }),

      clearAnswer: (id) =>
        set((state) => {
          const answers = { ...state.answers };
          delete answers[id];
          return { answers };
        }),

      toggleChip: (id, value) =>
        set((state) => {
          const current = (state.answers[id] as string[] | undefined) ?? [];
          const next = current.includes(value)
            ? current.filter((v) => v !== value)
            : [...current, value];
          const answers = { ...state.answers, [id]: next };
          const skipped = { ...state.skipped };
          delete skipped[id];
          return { answers, skipped };
        }),

      setTrackerItem: (fieldId, itemId, score) =>
        set((state) => {
          const current = { ...(state.answers[fieldId] as TrackerValue | undefined) };
          current[itemId] = score;
          const skipped = { ...state.skipped };
          delete skipped[fieldId];
          return { answers: { ...state.answers, [fieldId]: current }, skipped };
        }),

      nadaDisso: (fieldId) =>
        set((state) => {
          const field = FIELD_BY_ID[fieldId];
          if (!field?.trackerItems) return state;
          const value: TrackerValue = {};
          for (const item of field.trackerItems) value[item.id] = 0;
          const skipped = { ...state.skipped };
          delete skipped[fieldId];
          return { answers: { ...state.answers, [fieldId]: value }, skipped };
        }),

      skip: (id) => set((state) => ({ skipped: { ...state.skipped, [id]: true } })),
      unskip: (id) =>
        set((state) => {
          const skipped = { ...state.skipped };
          delete skipped[id];
          return { skipped };
        }),

      resetAll: () =>
        set({ answers: {}, skipped: {}, cursor: null, token: genToken() }),
    }),
    {
      name: 'anamnese-draft',
      partialize: (s) => ({
        token: s.token,
        answers: s.answers,
        skipped: s.skipped,
        mode: s.mode,
        ttsEnabled: s.ttsEnabled,
        cursor: s.cursor,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state._hydrated = true;
      },
    },
  ),
);

// ---------------------------------------------------------------------------
// Derived selectors (pure functions over answers) — used by both modes.
// ---------------------------------------------------------------------------

export function isFieldVisible(field: Field, answers: AnswerMap): boolean {
  if (field.derived) return false; // never shown as a question
  if (!field.visibleIf) return true;
  return evalCondition(field.visibleIf, answers);
}

export function visibleFields(answers: AnswerMap, fields: Field[]): Field[] {
  return fields.filter((f) => isFieldVisible(f, answers));
}

/** Is a (visible) field answered? Tracker needs at least one item touched. */
export function isAnswered(field: Field, answers: AnswerMap): boolean {
  const v = answers[field.id];
  if (field.type === 'tracker') {
    const tv = v as TrackerValue | undefined;
    const items = effectiveTrackerItems(field, answers);
    if (items.length === 0) return true;
    // Locked (prior "no" -> 0) and prefilled items count without being touched.
    return items.every((it) => it.locked || it.prefill != null || tv?.[it.id] != null);
  }
  if (field.type === 'chips-multi') return Array.isArray(v); // empty array = "none", still an answer
  return isTruthyAnswer(v) || v === false || v === 0;
}

export interface EffectiveTrackerItem {
  id: string;
  label: string;
  /** Locked to 0 because an earlier answer said this symptom is absent. */
  locked: boolean;
  /** Prefilled default carried from another 0..10 answer. */
  prefill: number | null;
  visible: boolean;
}

/** Resolve dedup / prefill / conditional visibility for a tracker system. */
export function effectiveTrackerItems(
  field: Field,
  answers: AnswerMap,
): EffectiveTrackerItem[] {
  return (field.trackerItems ?? [])
    .map((item) => {
      const visible = item.visibleIf ? evalCondition(item.visibleIf, answers) : true;
      let locked = false;
      let prefill: number | null = null;
      if (item.dedupOf && evalCondition(item.dedupOf.absentWhen, answers)) {
        locked = true;
        prefill = 0;
      }
      if (!locked && item.prefillFrom) {
        const [fId, itemId] = item.prefillFrom.split('.');
        const src = answers[fId] as TrackerValue | undefined;
        const val = src?.[itemId];
        if (typeof val === 'number') prefill = val;
      }
      return { id: item.id, label: item.label, locked, prefill, visible };
    })
    .filter((it) => it.visible);
}

/** Section completion ratio over visible, non-skipped fields. */
export function sectionProgress(sectionId: string, answers: AnswerMap, skipped: Record<string, true>) {
  const section = SECTIONS.find((s) => s.id === sectionId);
  if (!section) return { answered: 0, total: 0, ratio: 1 };
  const vis = visibleFields(answers, section.fields);
  const total = vis.length;
  const answered = vis.filter((f) => isAnswered(f, answers) || skipped[f.id]).length;
  return { answered, total, ratio: total === 0 ? 1 : answered / total };
}

/** Estimated minutes remaining across all sections. */
export function minutesRemaining(answers: AnswerMap, skipped: Record<string, true>): number {
  let mins = 0;
  for (const s of SECTIONS) {
    const { ratio } = sectionProgress(s.id, answers, skipped);
    mins += s.estMinutes * (1 - ratio);
  }
  return Math.max(0, Math.ceil(mins));
}

/** First visible, unanswered, non-skipped field — for resume & keep-place. */
export function firstUnanswered(answers: AnswerMap, skipped: Record<string, true>): Field | null {
  for (const f of ALL_FIELDS) {
    if (!isFieldVisible(f, answers)) continue;
    if (skipped[f.id]) continue;
    if (!isAnswered(f, answers)) return f;
  }
  return null;
}

/** Index of the section that contains a given field id (0 if not found). */
export function sectionOfFieldIndex(fieldId: string): number {
  const i = SECTIONS.findIndex((s) => s.fields.some((f) => f.id === fieldId));
  return i < 0 ? 0 : i;
}

/** Visible, unanswered and not skipped — listed on the review screen. */
export function skippedOrMissing(answers: AnswerMap, skipped: Record<string, true>): Field[] {
  return ALL_FIELDS.filter(
    (f) => isFieldVisible(f, answers) && (skipped[f.id] || !isAnswered(f, answers)),
  );
}
