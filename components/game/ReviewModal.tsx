'use client';

import { useMemo, useState } from 'react';
import { Brain, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Lesson } from '@/lib/content/schema';
import { playGameSound } from '@/lib/game/sound';
import type { ReviewItem } from '@/lib/game/spacedRepetition';
import { useGameStore } from '@/lib/store/gameStore';
import { cn } from '@/lib/utils';

export interface ReviewModalProps {
  open: boolean;
  items: ReviewItem[];
  allLessons: Lesson[];
  onClose: () => void;
}

interface ReviewQuestion {
  concept: string;
  lessonTitle: string;
  options: Array<{ id: string; text: string; isCorrect: boolean }>;
}

function buildReviewQuestions(items: ReviewItem[], allLessons: Lesson[]): ReviewQuestion[] {
  const lessonById = new Map(allLessons.map((l) => [l.id, l]));
  const distractorPool = allLessons.map((l) => ({ id: l.id, recap: l.recap }));

  return items
    .map((item): ReviewQuestion | null => {
      const lesson = lessonById.get(item.lessonId);
      if (!lesson) return null;

      const distractors = distractorPool
        .filter((d) => d.id !== lesson.id)
        .slice(0, 2)
        .map((d) => ({
          id: `d-${d.id}`,
          text: d.recap,
          isCorrect: false,
        }));

      const options = [
        { id: `c-${lesson.id}`, text: lesson.recap, isCorrect: true },
        ...distractors,
      ];

      // Deterministic shuffle based on concept length so the correct answer isn't always first.
      const shift = item.concept.length % options.length;
      const rotated = [...options.slice(shift), ...options.slice(0, shift)];

      return {
        concept: item.concept,
        lessonTitle: lesson.title,
        options: rotated,
      };
    })
    .filter((q): q is ReviewQuestion => q !== null);
}

export function ReviewModal({ open, items, allLessons, onClose }: ReviewModalProps) {
  const t = useTranslations('game.review');
  const completeReview = useGameStore((s) => s.completeReview);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const questions = useMemo(() => buildReviewQuestions(items, allLessons), [items, allLessons]);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<'idle' | 'correct' | 'retry'>('idle');

  if (!open || questions.length === 0) return null;

  const current = questions[index] ?? questions[0]!;
  const isLast = index + 1 >= questions.length;

  const handleSelectOption = (optionId: string, isCorrect: boolean) => {
    if (checked !== 'idle') return;
    setSelectedId(optionId);
    completeReview(current.concept, isCorrect);
    playGameSound(isCorrect ? 'pass' : 'retry', soundEnabled);
    setChecked(isCorrect ? 'correct' : 'retry');
  };

  const handleAdvance = () => {
    if (isLast) {
      setIndex(0);
      setSelectedId(null);
      setChecked('idle');
      onClose();
      return;
    }
    setIndex((prev) => prev + 1);
    setSelectedId(null);
    setChecked('idle');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-xl space-y-4 rounded-[var(--radius-card)] border-2 border-border bg-surface p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Badge variant="primary">
              <Brain className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('progress', { current: index + 1, total: questions.length })}</span>
            </Badge>
            <h2 id="review-modal-title" className="mt-2 text-xl font-bold text-foreground">
              {t('title')}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeButton')}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] text-muted-foreground hover:bg-surface-muted"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="rounded-[12px] bg-background p-3.5 text-sm font-bold text-foreground">
          {t('questionPrompt', { title: current.lessonTitle })}
        </p>

        <div className="space-y-2.5">
          {current.options.map((option) => {
            const isSelected = selectedId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                disabled={checked !== 'idle'}
                onClick={() => handleSelectOption(option.id, option.isCorrect)}
                className={cn(
                  'flex min-h-[52px] w-full cursor-pointer items-center gap-3 rounded-[12px] border-2 px-4 py-3 text-left text-sm font-medium transition-colors disabled:cursor-default',
                  checked !== 'idle' && option.isCorrect
                    ? 'border-success bg-success-soft text-foreground'
                    : isSelected && checked === 'retry'
                      ? 'border-warning bg-warning-soft text-foreground'
                      : 'border-border bg-background text-foreground hover:border-primary/40',
                )}
              >
                <CheckCircle2
                  className={cn(
                    'h-4 w-4 shrink-0',
                    checked !== 'idle' && option.isCorrect
                      ? 'text-success-ink'
                      : 'text-muted-foreground',
                  )}
                  aria-hidden="true"
                />
                <span>{option.text}</span>
              </button>
            );
          })}
        </div>

        {checked !== 'idle' && (
          <div
            className={cn(
              'rounded-[12px] p-3 text-sm font-semibold',
              checked === 'correct'
                ? 'bg-success-soft text-success-ink'
                : 'bg-warning-soft text-warning-ink',
            )}
          >
            <p className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{checked === 'correct' ? t('correctFeedback') : t('retryFeedback')}</span>
            </p>
          </div>
        )}

        {checked !== 'idle' && (
          <div className="flex justify-end">
            <Button variant="game3d" size="default" onClick={handleAdvance}>
              {isLast ? t('finishButton') : t('nextButton')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
