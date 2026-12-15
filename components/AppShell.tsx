'use client';

import { useEffect, useState } from 'react';
import { useFormStore, firstUnanswered } from '@/lib/store/useFormStore';
import { Header } from './Header';
import { IntroScreen } from './IntroScreen';
import { FocusMode } from './survey/FocusMode';
import { ConversationMode } from './conversation/ConversationMode';
import { ReviewScreen } from './survey/ReviewScreen';

type Step = 'intro' | 'form' | 'review' | 'done';

export function AppShell() {
  const hydrated = useFormStore((s) => s._hydrated);
  const answers = useFormStore((s) => s.answers);
  const skipped = useFormStore((s) => s.skipped);
  const mode = useFormStore((s) => s.mode);
  const cursor = useFormStore((s) => s.cursor);
  const setCursor = useFormStore((s) => s.setCursor);

  const [step, setStep] = useState<Step>('intro');

  // Resume if there is saved progress.
  useEffect(() => {
    if (!hydrated) return;
    if (Object.keys(answers).length > 0) setStep('form');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const startForm = () => {
    if (!cursor || cursor === '__done__') {
      const first = firstUnanswered(answers, skipped);
      if (first) setCursor(first.id);
    }
    setStep('form');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  const editField = (fieldId: string) => {
    setCursor(fieldId);
    setStep('form');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  const goReview = () => {
    setStep('review');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  if (!hydrated) {
    return <div className="flex min-h-dvh items-center justify-center text-muted">Carregando…</div>;
  }

  return (
    <div className="min-h-dvh">
      <Header showControls={step === 'form'} />
      <main className={step === 'form' ? '' : 'py-5'}>
        {step === 'intro' && <IntroScreen onStart={startForm} />}
        {step === 'form' &&
          (mode === 'conversation' ? (
            <ConversationMode onReview={goReview} />
          ) : (
            <FocusMode onReview={goReview} />
          ))}
        {step === 'review' && (
          <ReviewScreen onEditField={editField} onBack={() => setStep('form')} onSubmit={() => setStep('done')} />
        )}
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
