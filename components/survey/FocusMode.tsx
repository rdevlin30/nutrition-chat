'use client';

import { useEffect, useMemo, useRef } from 'react';
import { FIELD_BY_ID, SECTIONS, type AnswerValue, type Field } from '@/lib/schema';
import {
  useFormStore,
  isFieldVisible,
  isAnswered,
  firstUnanswered,
} from '@/lib/store/useFormStore';
import { orderedVisibleFields } from '@/lib/conversation/engine';
import { ptBR } from '@/lib/i18n';
import { FieldInput } from './FieldInput';

const f = ptBR.focus;
const CHOICE = new Set(['toggle', 'chips-single', 'radio', 'select']);

interface Opt {
  value: AnswerValue;
  label: string;
}

/** Build the lettered option list for a choice/toggle field. */
function optionsFor(field: Field): Opt[] | null {
  if (field.type === 'toggle') {
    return [
      { value: true, label: ptBR.field.yes },
      { value: false, label: ptBR.field.no },
    ];
  }
  if (CHOICE.has(field.type) || field.type === 'chips-multi') {
    const base: Opt[] = (field.options ?? []).map((o) => ({ value: o.value, label: o.label }));
    if (field.allowOther) base.push({ value: '__other', label: ptBR.field.other });
    return base;
  }
  return null;
}

export function FocusMode({ onReview }: { onReview: () => void }) {
  const answers = useFormStore((s) => s.answers);
  const skipped = useFormStore((s) => s.skipped);
  const cursor = useFormStore((s) => s.cursor);
  const setCursor = useFormStore((s) => s.setCursor);
  const setAnswer = useFormStore((s) => s.setAnswer);
  const toggleChip = useFormStore((s) => s.toggleChip);
  const skip = useFormStore((s) => s.skip);

  const order = useMemo(() => orderedVisibleFields(answers), [answers]);

  const current: Field | null = useMemo(() => {
    if (cursor && cursor !== '__done__') {
      const fld = FIELD_BY_ID[cursor];
      if (fld && isFieldVisible(fld, answers)) return fld;
    }
    return firstUnanswered(answers, skipped) ?? order[0] ?? null;
  }, [cursor, answers, skipped, order]);

  const index = current ? order.findIndex((x) => x.id === current.id) : -1;
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep the cursor in sync with the resolved current field.
  useEffect(() => {
    if (current && cursor !== current.id) setCursor(current.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  // Autofocus the input on text-like questions.
  useEffect(() => {
    const el = containerRef.current?.querySelector<HTMLElement>('input, textarea');
    if (el && !CHOICE.has(current?.type ?? '')) {
      // small delay so the enter animation doesn't fight the focus scroll
      const t = setTimeout(() => el.focus({ preventScroll: true }), 60);
      return () => clearTimeout(t);
    }
  }, [current?.id, current?.type]);

  const multi = current?.type === 'chips-multi';
  const opts = current ? optionsFor(current) : null;
  const isChoice = !!opts;

  const canAdvance = !current || !current.required || isAnswered(current, answers);

  const next = () => {
    if (!current) return;
    const freshOrder = orderedVisibleFields(answers);
    const i = freshOrder.findIndex((x) => x.id === current.id);
    const nxt = freshOrder[i + 1];
    if (nxt) setCursor(nxt.id);
    else onReview();
  };
  const prev = () => {
    if (index > 0) setCursor(order[index - 1].id);
  };

  const pickSingle = (value: AnswerValue) => {
    if (!current) return;
    setAnswer(current.id, value);
    // Advance unless they still need to type an "Outra" value.
    if (value === '__other') return;
    const nextAnswers = { ...answers, [current.id]: value };
    const freshOrder = orderedVisibleFields(nextAnswers);
    const i = freshOrder.findIndex((x) => x.id === current.id);
    const nxt = freshOrder[i + 1];
    setTimeout(() => (nxt ? setCursor(nxt.id) : onReview()), 180);
  };

  const skipCurrent = () => {
    if (!current) return;
    skip(current.id);
    next();
  };

  // Keyboard: Enter advances; letters select options (when not typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.key === 'Enter') {
        if (tag !== 'textarea' && canAdvance) {
          e.preventDefault();
          next();
        }
        return;
      }
      if (typing || !isChoice || !opts) return;
      const code = e.key.toLowerCase().charCodeAt(0) - 97;
      if (code >= 0 && code < opts.length) {
        const opt = opts[code];
        if (multi) toggleChip(current!.id, String(opt.value));
        else pickSingle(opt.value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, canAdvance, isChoice, multi]);

  if (!current) {
    return (
      <div className="mx-auto flex min-h-[60dvh] max-w-md items-center justify-center px-4">
        <div className="card p-6 text-center">
          <p className="mb-2 text-3xl">🌿</p>
          <button type="button" className="btn btn-primary w-full" onClick={onReview}>
            {ptBR.nav.review}
          </button>
        </div>
      </div>
    );
  }

  const section = SECTIONS.find((s) => s.fields.some((x) => x.id === current.id));
  const pct = order.length > 1 ? Math.round((index / (order.length - 1)) * 100) : 0;
  const selectedMulti = (answers[current.id] as string[] | undefined) ?? [];

  return (
    <div className="flex min-h-[calc(100dvh-60px)] flex-col">
      <div className="flex flex-1 items-center justify-center px-5 py-6">
        <div key={current.id} ref={containerRef} className="q-enter w-full max-w-xl">
          <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-primary">
            <span>{index + 1}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <h2 className="text-2xl font-medium leading-snug sm:text-3xl">
            {current.label}
            {current.required && <span className="ml-1 text-danger" aria-hidden="true">*</span>}
          </h2>
          {current.help && <p className="mt-2 text-muted">{current.help}</p>}

          <div className="mt-7">
            {isChoice && opts ? (
              <div className="flex flex-col gap-2" role={multi ? 'group' : 'radiogroup'} aria-label={current.label}>
                {multi && <p className="mb-1 text-sm text-muted">{f.multiHint}</p>}
                {opts.map((o, i) => {
                  const selected = multi
                    ? selectedMulti.includes(String(o.value))
                    : answers[current.id] === o.value;
                  return (
                    <OptionRow
                      key={String(o.value)}
                      letter={String.fromCharCode(65 + i)}
                      label={o.label}
                      selected={selected}
                      onClick={() =>
                        multi ? toggleChip(current.id, String(o.value)) : pickSingle(o.value)
                      }
                    />
                  );
                })}
                {/* "Outra" free text for choice fields */}
                {current.allowOther &&
                  (multi ? selectedMulti.includes('__other') : answers[current.id] === '__other') && (
                    <input
                      className="input mt-1"
                      placeholder={ptBR.field.otherPlaceholder}
                      aria-label={ptBR.field.otherPlaceholder}
                      value={(answers[`${current.id}__other`] as string) ?? ''}
                      onChange={(e) => setAnswer(`${current.id}__other`, e.target.value)}
                    />
                  )}
              </div>
            ) : (
              <FieldInput field={current} />
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
            {!isChoice || multi ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={next}
                disabled={!canAdvance}
                style={{ opacity: canAdvance ? 1 : 0.5 }}
              >
                {f.ok} ✓
              </button>
            ) : null}
            <span className="hidden text-sm text-muted sm:inline">{f.pressEnter}</span>
            {!current.required && (
              <button
                type="button"
                className="text-sm text-muted underline underline-offset-2"
                onClick={skipCurrent}
              >
                {current.sensitive ? ptBR.field.preferNotToSay : ptBR.nav.skip}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom progress + nav arrows */}
      <div
        className="fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 pb-safe backdrop-blur"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="h-1 w-full bg-surface-2">
          <div className="h-full transition-all" style={{ width: `${Math.max(3, pct)}%`, background: 'var(--primary)' }} />
        </div>
        <div className="mx-auto flex max-w-xl items-center justify-between px-5 py-2">
          <span className="truncate text-xs text-muted">
            {section?.title} · {index + 1}/{order.length}
          </span>
          <div className="flex gap-2">
            <ArrowBtn dir="up" label={f.prev} disabled={index <= 0} onClick={prev} />
            <ArrowBtn dir="down" label={f.next} disabled={!canAdvance} onClick={next} />
          </div>
        </div>
      </div>
    </div>
  );
}

function OptionRow({
  letter,
  label,
  selected,
  onClick,
}: {
  letter: string;
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors"
      style={{
        border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
        background: selected ? 'color-mix(in srgb, var(--primary) 12%, var(--surface))' : 'var(--surface)',
        minHeight: 52,
      }}
    >
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-sm font-semibold"
        style={{
          border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
          background: selected ? 'var(--primary)' : 'transparent',
          color: selected ? 'var(--primary-fg)' : 'var(--muted)',
        }}
        aria-hidden="true"
      >
        {letter}
      </span>
      <span className="flex-1 font-medium">{label}</span>
      {selected && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 13l4 4L19 7" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

function ArrowBtn({
  dir,
  label,
  disabled,
  onClick,
}: {
  dir: 'up' | 'down';
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex items-center justify-center rounded-lg transition-colors disabled:opacity-40"
      style={{ width: 40, height: 36, border: '1.5px solid var(--border)', background: 'var(--surface)' }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d={dir === 'up' ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6'}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
