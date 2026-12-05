'use client';

import { Coins, Lightbulb, Sparkles, Wand2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Lesson } from '@/lib/content/schema';
import { computeSolutionDiff } from '@/lib/lesson/diff';
import { cn } from '@/lib/utils';

export interface HintPanelProps {
  lesson: Lesson;
  unlockedLevel: 0 | 1 | 2 | 3;
  coins: number;
  currentLearnerCode: string;
  solutionCode: string;
  canApplySolution: boolean;
  onUnlockHint: (level: 1 | 2 | 3, cost: number) => void;
  onApplySolution?: () => void;
}

const HINT_COSTS = {
  1: 0,
  2: 5,
  3: 15,
} as const;

export function HintPanel({
  lesson,
  unlockedLevel,
  coins,
  currentLearnerCode,
  solutionCode,
  canApplySolution,
  onUnlockHint,
  onApplySolution,
}: HintPanelProps) {
  const t = useTranslations('lesson.hints');
  const diffLines =
    unlockedLevel >= 3 ? computeSolutionDiff(currentLearnerCode, solutionCode) : [];

  return (
    <section
      aria-label={t('title')}
      className="space-y-3 rounded-[var(--radius-card)] border-2 border-border bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Lightbulb className="h-4 w-4 text-warning-ink" aria-hidden="true" />
          <span>{t('title')}</span>
        </h2>
        <Badge variant="warning">
          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{coins}</span>
        </Badge>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">{t('encouragement')}</p>

      {unlockedLevel >= 1 && (
        <div className="rounded-[12px] border border-warning bg-warning-soft p-3 text-sm text-warning-ink">
          <p className="font-bold">{t('level1Title')}</p>
          <p className="mt-1 leading-relaxed">{lesson.hints[0]}</p>
        </div>
      )}

      {unlockedLevel >= 2 && (
        <div className="rounded-[12px] border border-warning bg-warning-soft p-3 text-sm text-warning-ink">
          <p className="font-bold">{t('level2Title')}</p>
          <p className="mt-1 leading-relaxed">{lesson.hints[1]}</p>
        </div>
      )}

      {unlockedLevel >= 3 && (
        <div className="space-y-3 rounded-[12px] border-2 border-primary/30 bg-background p-3">
          <p className="text-sm font-bold text-primary-ink">{t('level3Title')}</p>

          <div className="flex flex-wrap gap-3 text-xs font-medium">
            <span className="inline-flex items-center gap-1 text-error-ink">
              <span className="font-mono font-bold">−</span> {t('diffLegendRemoved')}
            </span>
            <span className="inline-flex items-center gap-1 text-success-ink">
              <span className="font-mono font-bold">+</span> {t('diffLegendAdded')}
            </span>
          </div>

          <div
            data-testid="solution-diff"
            className="overflow-x-auto rounded-[10px] bg-[#1E1B2E] p-3 font-mono text-xs leading-relaxed text-[#FFF9F0]"
          >
            {diffLines.map((entry, idx) => (
              <div
                key={`${idx}-${entry.type}-${entry.text}`}
                className={cn(
                  'px-2 py-0.5 whitespace-pre',
                  entry.type === 'added' && 'bg-[#00B894]/25 text-[#7DF0D4]',
                  entry.type === 'removed' && 'bg-[#E17055]/25 text-[#FFC2B3] line-through',
                  entry.type === 'unchanged' && 'text-[#C8C2DE]',
                )}
              >
                <span className="mr-2 inline-block w-3 select-none font-bold">
                  {entry.type === 'added' ? '+' : entry.type === 'removed' ? '-' : ' '}
                </span>
                {entry.text}
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary-ink" aria-hidden="true" />
              <span>{t('explanationTitle')}</span>
            </p>
            <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
              {lesson.solutionExplanation.map((item) => (
                <li key={`${item.line}-${item.text}`} className="rounded-[8px] bg-surface p-2">
                  <span className="mr-1.5 font-mono font-bold text-primary-ink">
                    {t('lineLabel', { line: item.line })}:
                  </span>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>

          {canApplySolution && onApplySolution && (
            <Button variant="secondary" size="sm" onClick={onApplySolution} className="w-full">
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('applySolution')}</span>
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        {unlockedLevel === 0 && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onUnlockHint(1, HINT_COSTS[1])}
            className="w-full justify-start"
          >
            <Lightbulb className="h-4 w-4 text-warning-ink" aria-hidden="true" />
            <span>{t('level1Button')}</span>
          </Button>
        )}

        {unlockedLevel === 1 && (
          <Button
            variant="secondary"
            size="sm"
            disabled={coins < HINT_COSTS[2]}
            onClick={() => onUnlockHint(2, HINT_COSTS[2])}
            className="w-full justify-start"
          >
            <Coins className="h-4 w-4 text-warning-ink" aria-hidden="true" />
            <span>{t('level2Button')}</span>
          </Button>
        )}

        {unlockedLevel === 2 && (
          <Button
            variant="secondary"
            size="sm"
            disabled={coins < HINT_COSTS[3]}
            onClick={() => onUnlockHint(3, HINT_COSTS[3])}
            className="w-full justify-start"
          >
            <Coins className="h-4 w-4 text-primary-ink" aria-hidden="true" />
            <span>{t('level3Button')}</span>
          </Button>
        )}

        {((unlockedLevel === 1 && coins < HINT_COSTS[2]) ||
          (unlockedLevel === 2 && coins < HINT_COSTS[3])) && (
          <p className="text-xs text-muted-foreground">{t('notEnoughCoins')}</p>
        )}
      </div>
    </section>
  );
}
