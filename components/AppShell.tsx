'use client';

import { useEffect, useRef, useState } from 'react';
import { SECTIONS, FIELD_BY_ID } from '@/lib/schema';
import {
  useFormStore,
  firstUnanswered,
  isFieldVisible,
  isAnswered,
  sectionOfFieldIndex,
} from '@/lib/store/useFormStore';
import type { AnswerMap } from '@/lib/schema';
import { Header } from './Header';
import { IntroScreen } from './IntroScreen';
import { SurveyMode } from './survey/SurveyMode';
import { ConversationMode } from './conversation/ConversationMode';
import { ReviewScreen } from './survey/ReviewScreen';

type Step = 'intro' | 'form' | 'review' | 'done';
const DONE = '__done__';

export function AppShell() {
  const hydrated = useFormStore((s) => s._hydrated);
  const answers = useFormStore((s) => s.answers);
  const skipped = useFormStore((s) => s.skipped);
  const mode = useFormStore((s) => s.mode);
  const cursor = useFormStore((s) => s.cursor);
  const setCursor = useFormStore((s) => s.setCursor);

  const [step, setStep] = useState<Step>('intro');
  const [sectionIndex, setSectionIndex] = useState(0);
  const prevMode = useRef(mode);

  // Resume if there is saved progress.
  useEffect(() => {
    if (!hydrated) return;
    if (Object.keys(answers).length > 0) {
      const next = firstUnanswered(answers, skipped);
      setSectionIndex(next ? sectionOfFieldIndex(next.id) : SECTIONS.length - 1);
      setStep('form');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // Keep survey and conversation pointing at the same place across a switch.
  useEffect(() => {
    if (prevMode.current === mode) return;
    const was = prevMode.current;
    prevMode.current = mode;
    if (step !== 'form') return;

    if (mode === 'conversation') {
      // Land on the next unanswered field at/after the section being viewed.
      const target =
        firstUnansweredFromSection(sectionIndex, answers, skipped) ??
        firstUnanswered(answers, skipped);
      setCursor(target ? target.id : DONE);
    } else if (was === 'conversation') {
      // Survey: open the section holding the conversation's current field.
      const f = cursor && cursor !== DONE ? FIELD_BY_ID[cursor] : firstUnanswered(answers, skipped);
      const id = f?.id ?? firstUnanswered(answers, skipped)?.id;
      if (id) setSectionIndex(sectionOfFieldIndex(id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const navigate = (i: number) => {
    setStep('form');
    setSectionIndex(Math.max(0, Math.min(SECTIONS.length - 1, i)));
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goReview = () => {
    setStep('review');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  if (!hydrated) {
    return <div className="flex min-h-dvh items-center justify-center text-muted">Carregando…</div>;
  }

  const showControls = step === 'form';

  return (
    <div className="min-h-dvh">
      <Header showControls={showControls} />
      <main className="py-5">
        {step === 'intro' && <IntroScreen onStart={() => navigate(0)} />}
        {step === 'form' &&
          (mode === 'conversation' ? (
            <ConversationMode onReview={goReview} />
          ) : (
            <SurveyMode sectionIndex={sectionIndex} onNavigate={navigate} onReview={goReview} />
          ))}
        {step === 'review' && <ReviewScreen onNavigate={navigate} onSubmit={() => setStep('done')} />}
        {step === 'done' && (
          <div className="mx-auto flex min-h-[60dvh] max-w-lg flex-col items-center justify-center px-4 text-center">
            <div className="card p-8">
              <p className="mb-2 text-4xl">🌿</p>
              <h2 className="mb-2 text-2xl font-semibold">Tudo certo, obrigado!</h2>
              <p className="text-muted">
                Suas respostas foram salvas. A nutricionista vai recebê-las antes da sua consulta.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

/** First unanswered, non-skipped, visible field in or after a section. */
function firstUnansweredFromSection(
  sectionIndex: number,
  answers: AnswerMap,
  skipped: Record<string, true>,
) {
  const fields = SECTIONS.slice(Math.max(0, sectionIndex)).flatMap((s) => s.fields);
  for (const f of fields) {
    if (!isFieldVisible(f, answers)) continue;
    if (skipped[f.id]) continue;
    if (!isAnswered(f, answers)) return f;
  }
  return null;
}
