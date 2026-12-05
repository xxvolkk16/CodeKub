'use client';

import { CheckCircle2, Circle, Code2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Lesson } from '@/lib/content/schema';
import { cn } from '@/lib/utils';

export interface PredictChallengeProps {
  lesson: Lesson;
  selectedOptionId: string | null;
  onSelect: (optionId: string) => void;
}

export function PredictChallenge({ lesson, selectedOptionId, onSelect }: PredictChallengeProps) {
  const t = useTranslations('lesson.predict');
  const predict = lesson.predict;
  if (!predict) return null;

  return (
    <div className="space-y-4 rounded-[var(--radius-card)] border-2 border-border bg-surface p-5 shadow-sm">
      <div className="overflow-hidden rounded-[12px] border border-[#352F52] bg-[#1E1B2E] text-[#FFF9F0]">
        <div className="flex items-center gap-2 border-b border-[#352F52] bg-[#171426] px-4 py-2 text-xs font-semibold text-[#C8C2DE]">
          <Code2 className="h-4 w-4 text-[#7DF0D4]" aria-hidden="true" />
          <span>{t('codeTitle')}</span>
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-[#7DF0D4]">
          <code>{predict.codeSnippet}</code>
        </pre>
      </div>

      <h2 className="text-lg leading-snug font-bold text-foreground">{predict.question}</h2>

      <div role="radiogroup" aria-label={t('optionsLabel')} className="space-y-3">
        {predict.options.map((option) => {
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
