'use client';

import { CheckCircle2, Circle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Lesson } from '@/lib/content/schema';
import { cn } from '@/lib/utils';

export interface QuizChallengeProps {
  lesson: Lesson;
  selectedOptionId: string | null;
  onSelect: (optionId: string) => void;
}

export function QuizChallenge({ lesson, selectedOptionId, onSelect }: QuizChallengeProps) {
  const t = useTranslations('lesson.quiz');
  const quiz = lesson.quiz;
  if (!quiz) return null;

  return (
    <div className="space-y-4 rounded-[var(--radius-card)] border-2 border-border bg-surface p-5 shadow-sm">
      <h2 className="text-lg leading-snug font-bold text-foreground">{quiz.question}</h2>

      <div role="radiogroup" aria-label={t('optionsLabel')} className="space-y-3">
        {quiz.options.map((option) => {
          const isSelected = selectedOptionId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(option.id)}
              className={cn(
                'flex min-h-[56px] w-full cursor-pointer items-center gap-3 rounded-[var(--radius-button)] border-2 px-4 py-3 text-left text-base font-medium transition-colors',
                isSelected
                  ? 'border-primary bg-primary-soft text-foreground'
                  : 'border-border bg-background text-foreground hover:border-primary/40 hover:bg-surface-muted',
              )}
            >
              {isSelected ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-primary-ink" aria-hidden="true" />
              ) : (
                <Circle className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
