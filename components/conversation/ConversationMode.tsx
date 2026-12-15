'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FIELD_BY_ID,
  SECTIONS,
  type AnswerValue,
  type Field,
} from '@/lib/schema';
import {
  useFormStore,
  isFieldVisible,
  isAnswered,
  firstUnanswered,
} from '@/lib/store/useFormStore';
import { orderedVisibleFields, candidateFields, toDescriptor, promptFor } from '@/lib/conversation/engine';
import { formatAnswer, confirmationChips } from '@/lib/conversation/format';
import { ptBR } from '@/lib/i18n';
import { speak } from '@/lib/speech/tts';
import { FieldInput } from '@/components/survey/FieldInput';
import { PushToTalk } from './PushToTalk';

const DONE = '__done__';
const c = ptBR.chat;

const AUTO_ADVANCE = new Set(['toggle', 'chips-single', 'radio', 'select']);

export function ConversationMode({ onReview }: { onReview: () => void }) {
  const answers = useFormStore((s) => s.answers);
  const skipped = useFormStore((s) => s.skipped);
  const cursor = useFormStore((s) => s.cursor);
  const ttsEnabled = useFormStore((s) => s.ttsEnabled);
  const setAnswer = useFormStore((s) => s.setAnswer);
  const setCursor = useFormStore((s) => s.setCursor);
  const skip = useFormStore((s) => s.skip);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [justFilled, setJustFilled] = useState<{ anchorId: string; ids: string[] } | null>(null);
  const [followUp, setFollowUp] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLLIElement>(null);
  const spokenRef = useRef<string | null>(null);

  const order = useMemo(() => orderedVisibleFields(answers), [answers]);

  // Resolve the current field from the cursor, falling back to first unanswered.
  const current: Field | null = useMemo(() => {
    if (cursor === DONE) return null;
    if (cursor) {
      const f = FIELD_BY_ID[cursor];
      if (f && isFieldVisible(f, answers) && !skipped[f.id]) return f;
    }
    return firstUnanswered(answers, skipped);
  }, [cursor, answers, skipped]);

  const currentIdx = current ? order.findIndex((f) => f.id === current.id) : order.length;
  const past = currentIdx < 0 ? order : order.slice(0, currentIdx);
  const complete = current === null;

  // Read the current question aloud when enabled.
  useEffect(() => {
    if (ttsEnabled && current && spokenRef.current !== current.id) {
      spokenRef.current = current.id;
      speak(promptFor(current));
    }
    if (!current) spokenRef.current = null;
  }, [current, ttsEnabled]);

  // Keep the newest turn in view.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [currentIdx, complete, sending, followUp]);

  const advanceFrom = (fromId: string, nextAnswers = answers) => {
    const freshOrder = orderedVisibleFields(nextAnswers);
    const start = freshOrder.findIndex((f) => f.id === fromId);
    for (let i = start + 1; i < freshOrder.length; i++) {
      const f = freshOrder[i];
      if (!isAnswered(f, nextAnswers) && !skipped[f.id]) {
        setCursor(f.id);
        return;
      }
    }
    setCursor(DONE);
  };

  const pickAndAdvance = (field: Field, value: AnswerValue) => {
    setAnswer(field.id, value);
    setJustFilled(null);
    setFollowUp(null);
    const next = { ...answers, [field.id]: value };
    advanceFrom(field.id, next);
  };

  const continueCurrent = () => {
    if (!current) return;
    // Empty multi-select means "none".
    if (current.type === 'chips-multi' && answers[current.id] === undefined) {
      setAnswer(current.id, []);
    }
    const nextAnswers =
      current.type === 'chips-multi' && answers[current.id] === undefined
        ? { ...answers, [current.id]: [] }
        : answers;
    if (!isAnswered(current, nextAnswers)) skip(current.id);
    setJustFilled(null);
    setFollowUp(null);
    advanceFrom(current.id, nextAnswers);
  };

  const skipCurrent = () => {
    if (!current) return;
    skip(current.id);
    setJustFilled(null);
    setFollowUp(null);
    advanceFrom(current.id, answers);
  };

  const send = async () => {
    const text = draft.trim();
    if (!current || !text || sending) return;
    setSending(true);
    setFollowUp(null);
    try {
      const fields = candidateFields(current).map(toDescriptor);
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locale: 'pt-BR', reply: text, fields }),
      });
      const data = (await res.json()) as {
        values?: Record<string, AnswerValue>;
        followUp?: string;
      };
      const values = data.values ?? {};
      const next = { ...answers };
      for (const [id, v] of Object.entries(values)) {
        setAnswer(id, v);
        next[id] = v;
      }
      // Free-text fields: if nothing was extracted into the current field, keep
      // the raw reply so the client's words are never lost.
      const freeText = ['text', 'textarea', 'tel', 'cpf', 'cep', 'date'].includes(current.type);
      if (!isAnswered(current, next) && freeText) {
        setAnswer(current.id, text);
        next[current.id] = text;
        values[current.id] = text;
      }
      const ids = Object.keys(values);
      setJustFilled(ids.length ? { anchorId: current.id, ids } : null);
      if (data.followUp) setFollowUp(data.followUp);
      setDraft('');
      if (isAnswered(current, next)) advanceFrom(current.id, next);
    } catch {
      setFollowUp('Não consegui processar agora. Pode tentar de novo ou tocar numa opção.');
    } finally {
      setSending(false);
    }
  };

  const sectionOf = (id: string) => SECTIONS.find((s) => s.fields.some((f) => f.id === id));
  const seenSections = new Set<string>();

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-40">
      <ul className="flex flex-col gap-3 pt-2" aria-live="polite">
        <li>
          <Bubble who="bot">{c.greeting}</Bubble>
        </li>

        {past.map((field) => {
          const sec = sectionOf(field.id);
          const showSection = sec && !seenSections.has(sec.id) && (seenSections.add(sec.id), true);
          const answered = isAnswered(field, answers);
          const isEditing = editingId === field.id;
          return (
            <li key={field.id} className="flex flex-col gap-2">
              {showSection && <SectionDivider title={sec!.title} />}
              <Bubble who="bot">{promptFor(field)}</Bubble>

              {isEditing ? (
                <div className="card p-3">
                  <FieldInput field={field} />
                  <button
                    type="button"
                    className="btn btn-primary mt-3 text-sm"
                    onClick={() => setEditingId(null)}
                  >
                    {c.done}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-end gap-1">
                  <Bubble who="me">{answered ? formatAnswer(field, answers) : c.youSkipped}</Bubble>
                  <button
                    type="button"
                    className="text-xs text-muted underline underline-offset-2"
                    onClick={() => setEditingId(field.id)}
                  >
                    {ptBR.nav.edit}
                  </button>
                </div>
              )}

              {justFilled?.anchorId === field.id && justFilled.ids.length > 1 && (
                <ConfirmChips ids={justFilled.ids} onEdit={(id) => setEditingId(id)} />
              )}
            </li>
          );
        })}

        {/* Current question */}
        {current && (
          <li className="flex flex-col gap-2">
            {(() => {
              const sec = sectionOf(current.id);
              if (sec && !seenSections.has(sec.id)) {
                seenSections.add(sec.id);
                return <SectionDivider title={sec.title} />;
              }
              return null;
            })()}
            <Bubble who="bot">{promptFor(current)}</Bubble>
            {current.help && <p className="px-1 text-sm text-muted">{current.help}</p>}

            <CurrentControls
              field={current}
              onPick={(v) => pickAndAdvance(current, v)}
              onContinue={continueCurrent}
              onSkip={skipCurrent}
            />
            {followUp && <Bubble who="bot">{followUp}</Bubble>}
            {sending && <Bubble who="bot">{c.thinking}</Bubble>}
          </li>
        )}

        {complete && (
          <li>
            <div className="card p-6 text-center">
              <p className="mb-1 text-3xl">🌿</p>
              <h3 className="mb-1 text-xl font-semibold">{c.allDoneTitle}</h3>
              <p className="mb-4 text-muted">{c.allDoneBody}</p>
              <button type="button" className="btn btn-primary w-full" onClick={onReview}>
                {c.goReview}
              </button>
            </div>
          </li>
        )}

        <li ref={bottomRef} aria-hidden="true" />
      </ul>

      {current && <PushToTalk draft={draft} setDraft={setDraft} onSend={send} disabled={sending} />}
    </div>
  );
}

// --- Current-question controls --------------------------------------------
function CurrentControls({
  field,
  onPick,
  onContinue,
  onSkip,
}: {
  field: Field;
  onPick: (v: AnswerValue) => void;
  onContinue: () => void;
  onSkip: () => void;
}) {
  // Single-choice & toggle: tap sets and advances.
  if (field.type === 'toggle') {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex gap-2" role="group" aria-label={field.label}>
          {[
            { v: true, label: ptBR.field.yes },
            { v: false, label: ptBR.field.no },
          ].map(({ v, label }) => (
            <button key={label} type="button" className="chip flex-1 justify-center" onClick={() => onPick(v)}>
              {label}
            </button>
          ))}
        </div>
        <SkipLink field={field} onSkip={onSkip} />
      </div>
    );
  }

  if (field.type === 'chips-single' || field.type === 'radio' || field.type === 'select') {
    return (
      <div className="flex flex-col gap-2">
        <p className="px-1 text-sm text-muted">{c.orTap}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={field.label}>
          {field.options?.map((o) => (
            <button key={o.value} type="button" className="chip" onClick={() => onPick(o.value)}>
              {o.label}
            </button>
          ))}
          {field.allowOther && (
            <button type="button" className="chip" onClick={() => onPick('__other')}>
              {ptBR.field.other}
            </button>
          )}
        </div>
        <SkipLink field={field} onSkip={onSkip} />
      </div>
    );
  }

  // Multi-select / tracker / numeric / autocomplete: structured control + Continuar.
  const needsControl = ['chips-multi', 'tracker', 'stepper', 'number', 'decimal', 'cep', 'date', 'autocomplete'].includes(
    field.type,
  );
  return (
    <div className="flex flex-col gap-3">
      {needsControl && (
        <div className="card p-3">
          <FieldInput field={field} />
        </div>
      )}
      <div className="flex items-center gap-3">
        <button type="button" className="btn btn-primary" onClick={onContinue}>
          {c.continue}
        </button>
        <SkipLink field={field} onSkip={onSkip} inline />
      </div>
    </div>
  );
}

function SkipLink({ field, onSkip, inline }: { field: Field; onSkip: () => void; inline?: boolean }) {
  if (field.required) return null;
  return (
    <button
      type="button"
      className={`text-sm text-muted underline underline-offset-2 ${inline ? '' : 'self-start'}`}
      onClick={onSkip}
    >
      {field.sensitive ? c.preferNot : c.skip}
    </button>
  );
}

function ConfirmChips({ ids, onEdit }: { ids: string[]; onEdit: (id: string) => void }) {
  const answers = useFormStore((s) => s.answers);
  const chips = confirmationChips(ids, answers);
  return (
    <div className="flex flex-col items-end gap-1">
      <span className="text-xs text-muted">{c.noted}</span>
      <div className="flex flex-wrap justify-end gap-2">
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => onEdit(chip.id)}
            className="chip text-sm"
            aria-label={`${chip.label}: ${chip.value}. ${c.editChip}`}
          >
            <span className="text-muted">{chip.label}:</span>&nbsp;{chip.value}&nbsp;✓
          </button>
        ))}
      </div>
    </div>
  );
}

function SectionDivider({ title }: { title: string }) {
  return (
    <div className="my-2 flex items-center gap-3" role="separator" aria-label={title}>
      <span className="h-px flex-1" style={{ background: 'var(--border)' }} />
      <span className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</span>
      <span className="h-px flex-1" style={{ background: 'var(--border)' }} />
    </div>
  );
}

function Bubble({ who, children }: { who: 'bot' | 'me'; children: React.ReactNode }) {
  const me = who === 'me';
  return (
    <div className={`flex ${me ? 'justify-end' : 'justify-start'}`}>
      <div
        className="max-w-[85%] rounded-2xl px-4 py-2.5 leading-snug"
        style={{
          background: me ? 'var(--primary)' : 'var(--surface)',
          color: me ? 'var(--primary-fg)' : 'var(--foreground)',
          border: me ? 'none' : '1px solid var(--border)',
          borderBottomRightRadius: me ? 4 : undefined,
          borderBottomLeftRadius: me ? undefined : 4,
        }}
      >
        {children}
      </div>
    </div>
  );
}
