'use client';

import Link from 'next/link';
import { AlertCircle, ArrowRight, CheckCircle2, Lightbulb, Sparkles, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import type { Lesson } from '@/lib/content/schema';
import type { TranslatedError } from '@/lib/errors/translate';
import type { TestExecutionResult } from '@/lib/testing/harness';
import { cn } from '@/lib/utils';

export interface FeedbackSheetProps {
  lesson: Lesson;
  nextLesson?: Lesson;
  status: 'idle' | 'passed' | 'retry';
  testResults: TestExecutionResult[];
  translatedError: TranslatedError | null;
  retryMessage?: string;
  onDismiss: () => void;
  onRequestHint: () => void;
  onContinueAfterPass?: () => void;
}

export function FeedbackSheet({
  lesson,
  nextLesson,
  status,
  testResults,
  translatedError,
  retryMessage,
  onDismiss,
  onRequestHint,
  onContinueAfterPass,
}: FeedbackSheetProps) {
  const t = useTranslations('lesson.feedback');

  if (status === 'idle') return null;

  const isPassed = status === 'passed';
  const firstFailedTest = testResults.find((r) => !r.passed);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="feedback-sheet"
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 border-t-4 shadow-2xl',
        isPassed
          ? 'border-success bg-success-soft text-success-ink'
          : 'border-warning bg-warning-soft text-warning-ink',
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {isPassed ? (
                <CheckCircle2 className="text-success-ink h-6 w-6 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="text-warning-ink h-6 w-6 shrink-0" aria-hidden="true" />
              )}
              <h2 className="text-lg font-bold">
                {isPassed ? t('passTitle') : translatedError?.title || t('retryTitle')}
              </h2>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label={t('close')}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] hover:bg-black/5 md:hidden"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {isPassed ? (
            <div className="text-foreground space-y-1.5 text-sm leading-relaxed">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t('rewardPreview', {
                      xp: lesson.rewards.xp,
                      coins: lesson.rewards.coins,
                    })}
                  </span>
                </Badge>
              </div>
              <p>
                <strong className="text-success-ink font-bold">{t('recapLabel')}: </strong>
                {lesson.recap}
              </p>
              <p className="text-muted-foreground">
                <strong className="text-foreground font-semibold">{t('realWorldLabel')} </strong>
                {lesson.realWorld}
              </p>
            </div>
          ) : (
            <div className="text-foreground space-y-2 text-sm leading-relaxed">
              <p className="font-medium">
                {translatedError
                  ? translatedError.message
                  : (retryMessage ?? firstFailedTest?.failMessage)}
              </p>
              {translatedError && (
                <>
                  <p className="text-muted-foreground">{translatedError.suggestion}</p>
                  <details className="border-warning bg-surface/80 text-muted-foreground rounded-[10px] border px-3 py-2 text-xs">
                    <summary className="text-foreground min-h-[32px] cursor-pointer font-semibold">
                      {t('technicalDetails')}
                    </summary>
                    <code className="mt-1.5 block font-mono break-all">
                      {translatedError.rawError}
                    </code>
                  </details>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {isPassed ? (
            onContinueAfterPass ? (
              <Button
                variant="game3d"
                size="lg"
                onClick={onContinueAfterPass}
                data-testid="feedback-open-reward"
                className="w-full sm:w-auto"
              >
                <span>{t('nextLesson')}</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Button>
            ) : nextLesson ? (
              <Link
                href={`/lesson/${nextLesson.id}`}
                className={cn(
                  buttonVariants({ variant: 'game3d', size: 'lg' }),
                  'w-full sm:w-auto',
                )}
              >
                <span>{t('nextLesson')}</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/map"
                className={cn(
                  buttonVariants({ variant: 'game3d', size: 'lg' }),
                  'w-full sm:w-auto',
                )}
              >
                <span>{t('backToHome')}</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            )
          ) : (
            <>
              <Button variant="secondary" size="default" onClick={onRequestHint}>
                <Lightbulb className="text-warning-ink h-4 w-4" aria-hidden="true" />
                <span>{t('askHint')}</span>
              </Button>
              <Button variant="ghost" size="icon" onClick={onDismiss} aria-label={t('close')}>
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
