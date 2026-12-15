import type { AnswerMap, AnswerValue, Condition } from './types';

/** Is a raw answer value "present" (non-empty / true / numeric > 0)? */
export function isTruthyAnswer(v: AnswerValue | undefined): boolean {
  if (v === undefined || v === null || v === '') return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === 'object') {
    // tracker value: present if any item scored > 0
    return Object.values(v).some((n) => typeof n === 'number' && n > 0);
  }
  return true; // non-empty string
}

/** Evaluate a conditional-logic expression against the current answers. */
export function evalCondition(cond: Condition, answers: AnswerMap): boolean {
  if ('all' in cond) return cond.all.every((c) => evalCondition(c, answers));
  if ('any' in cond) return cond.any.some((c) => evalCondition(c, answers));
  if ('not' in cond) return !evalCondition(cond.not, answers);

  const value = answers[cond.field];

  if ('eq' in cond) return value === cond.eq;
  if ('in' in cond) return cond.in.includes(value as never);
  if ('truthy' in cond) return isTruthyAnswer(value);
  if ('includes' in cond)
    return Array.isArray(value) && (value as string[]).includes(cond.includes);

  return false;
}
