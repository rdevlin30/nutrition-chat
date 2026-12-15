'use client';

import { useEffect, useState } from 'react';
import { SECTIONS } from '@/lib/schema';
import { useFormStore, firstUnanswered, sectionOfFieldIndex } from '@/lib/store/useFormStore';
import { Header } from './Header';
import { IntroScreen } from './IntroScreen';
import { SurveyMode } from './survey/SurveyMode';
import { ReviewScreen } from './survey/ReviewScreen';

type Step = 'intro' | 'form' | 'review' | 'done';

export function AppShell() {
  const hydrated = useFormStore((s) => s._hydrated);
  const answers = useFormStore((s) => s.answers);
  const skipped = useFormStore((s) => s.skipped);

  const [step, setStep] = useState<Step>('intro');
  const [sectionIndex, setSectionIndex] = useState(0);

  // On first load, if there's already progress, resume at the right place.
  useEffect(() => {
    if (!hydrated) return;
    const hasProgress = Object.keys(answers).length > 0;
    if (hasProgress) {
      const next = firstUnanswered(answers, skipped);
      setSectionIndex(next ? sectionOfFieldIndex(next.id) : SECTIONS.length - 1);
      setStep('form');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const navigate = (i: number) => {
    setStep('form');
    setSectionIndex(Math.max(0, Math.min(SECTIONS.length - 1, i)));
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted">Carregando…</div>
    );
  }

  return (
    <div className="min-h-dvh">
      <Header />
      <main className="py-5">
        {step === 'intro' && <IntroScreen onStart={() => navigate(0)} />}
        {step === 'form' && (
          <SurveyMode
            sectionIndex={sectionIndex}
            onNavigate={navigate}
            onReview={() => {
              setStep('review');
              if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
            }}
          />
        )}
        {step === 'review' && (
          <ReviewScreen onNavigate={navigate} onSubmit={() => setStep('done')} />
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
