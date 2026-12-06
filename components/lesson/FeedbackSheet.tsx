'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Globe,
  Lightbulb,
  Sparkles,
  X,
} from 'lucide-react';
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
      <div className="mx-auto max-w-6xl space-y-3.5 px-4 py-4 sm:px-6 sm:py-5">
        {/* Top Header Row: Pass/Retry Title + Reward Badge + Primary Action Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {isPassed ? (
              <CheckCircle2 className="text-success-ink h-7 w-7 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="text-warning-ink h-7 w-7 shrink-0" aria-hidden="true" />
            )}
            <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
              {isPassed ? t('passTitle') : translatedError?.title || t('retryTitle')}
            </h2>

            {isPassed && (
              <Badge variant="success" className="text-xs font-extrabold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {t('rewardPreview', {
                    xp: lesson.rewards.xp,
                    coins: lesson.rewards.coins,
                  })}
                </span>
              </Badge>
            )}
          </div>

          <div className="flex w-full shrink-0 flex-wrap items-center gap-2.5 sm:w-auto">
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

        {/* Body: 2 Prominent High-Contrast Takeaway Cards when Passed, or Friendly Retry Guide */}
        {isPassed ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Card 1: What you learned today (Recap) */}
            <div
              data-testid="feedback-recap-card"
              className="bg-surface border-l-success flex items-start gap-3 rounded-[16px] border border-l-4 border-[#00A884]/30 p-3.5 shadow-sm sm:p-4"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#007E62] text-white shadow-xs"
              >
                <BookOpen className="h-5 w-5" />
              </span>
              <div className="min-w-0 space-y-1">
                <p className="text-success-ink text-xs font-extrabold tracking-wide uppercase">
                  {t('recapLabel')}
                </p>
                <p className="text-foreground text-sm leading-relaxed font-bold sm:text-base">
                  {lesson.recap}
                </p>
              </div>
            </div>

            {/* Card 2: Real-world usage */}
            <div
              data-testid="feedback-realworld-card"
              className="bg-surface border-l-primary flex items-start gap-3 rounded-[16px] border border-l-4 border-[#6C5CE7]/30 p-3.5 shadow-sm sm:p-4"
            >
              <span
                aria-hidden="true"
                className="bg-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] text-white shadow-xs"
              >
                <Globe className="h-5 w-5" />
              </span>
              <div className="min-w-0 space-y-1">
                <p className="text-primary-ink text-xs font-extrabold tracking-wide uppercase">
                  {t('realWorldLabel')}
                </p>
                <p className="text-foreground text-sm leading-relaxed font-semibold sm:text-base">
                  {lesson.realWorld}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-foreground space-y-2 text-sm leading-relaxed">
            <p className="font-semibold">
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
    </div>
  );
}
