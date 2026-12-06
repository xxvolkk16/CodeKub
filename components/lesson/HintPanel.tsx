'use client';

import { CheckCircle2, Coins, Lightbulb, Sparkles, Wand2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NongBitMascot } from '@/components/ui/pixel-mascot';
import type { Lesson } from '@/lib/content/schema';
import { computeSolutionDiff } from '@/lib/lesson/diff';
import { cn } from '@/lib/utils';

export interface HintPanelProps {
  lesson: Lesson;
  unlockedLevel: 0 | 1 | 2 | 3;
  coins: number;
  isLessonCleared?: boolean;
  currentLearnerCode: string;
  solutionCode: string;
  canApplySolution: boolean;
  onUnlockHint: (level: 1 | 2 | 3, cost: number) => void;
  onApplySolution?: () => void;
  onClose?: () => void;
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
  isLessonCleared = false,
  currentLearnerCode,
  solutionCode,
  canApplySolution,
  onUnlockHint,
  onApplySolution,
  onClose,
}: HintPanelProps) {
  const t = useTranslations('lesson.hints');
  const isCodeLesson =
    lesson.type === 'code' || lesson.type === 'bughunt' || lesson.type === 'boss';

  const diffLines =
    unlockedLevel >= 3 && isCodeLesson ? computeSolutionDiff(currentLearnerCode, solutionCode) : [];

  const quizOrPredictConfig = lesson.type === 'predict' ? lesson.predict : lesson.quiz;
  const correctOption = quizOrPredictConfig?.options.find(
    (opt) => opt.id === quizOrPredictConfig.correctOptionId,
  );

  const orderedBlocks =
    lesson.type === 'blocks' && lesson.blocks
      ? lesson.blocks.correctOrder
          .map((id) => lesson.blocks?.items.find((item) => item.id === id))
          .filter((item): item is NonNullable<typeof item> => Boolean(item))
      : [];

  return (
    <section
      aria-label={t('title')}
      className={cn(
        'rounded-[18px] border-2 border-[#FDCB6E] bg-[#FFF4D6] shadow-xs',
        unlockedLevel === 0 ? 'px-4 py-2.5' : 'space-y-3 p-4',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            aria-hidden="true"
            className="bg-surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-xs"
          >
            <NongBitMascot className="h-8 w-8" mood="tip" />
          </div>
          <div className="min-w-0">
            <h2 className="text-foreground text-sm font-extrabold">{t('title')}</h2>
            {unlockedLevel > 0 && (
              <p className="text-warning-ink text-xs leading-snug">{t('encouragement')}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {unlockedLevel === 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onUnlockHint(1, HINT_COSTS[1])}
              className="shadow-xs"
            >
              <Lightbulb className="text-warning-ink h-4 w-4" aria-hidden="true" />
              <span>{t('level1Button')}</span>
            </Button>
          )}
          {unlockedLevel > 0 && (
            <Badge variant="warning">
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{coins}</span>
            </Badge>
          )}
          <Lightbulb
            className="hidden h-5 w-5 fill-[#FDCB6E] text-[#D99100] sm:block"
            aria-hidden="true"
          />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t('closeDrawerAria')}
              data-testid="hint-modal-close-btn"
              className="text-foreground hover:bg-warning/40 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {unlockedLevel >= 1 && (
        <div className="border-warning/70 bg-surface text-foreground rounded-[12px] border p-3 text-sm shadow-xs">
          <p className="text-warning-ink font-bold">{t('level1Title')}</p>
          <p className="mt-1 leading-relaxed">{lesson.hints[0]}</p>
        </div>
      )}

      {unlockedLevel >= 2 && (
        <div className="border-warning/70 bg-surface text-foreground rounded-[12px] border p-3 text-sm shadow-xs">
          <p className="text-warning-ink font-bold">{t('level2Title')}</p>
          <p className="mt-1 leading-relaxed">{lesson.hints[1]}</p>
        </div>
      )}

      {unlockedLevel >= 3 && (
        <div className="border-primary/30 bg-background space-y-3 rounded-[12px] border-2 p-3">
          <p className="text-primary-ink text-sm font-bold">
            {isCodeLesson ? t('level3Title') : t('level3TitleNonCode')}
          </p>

          {/* Code / Bughunt / Boss: show diff (D-03, FX-08) */}
          {isCodeLesson && (
            <>
              <div className="flex flex-wrap gap-3 text-xs font-medium">
                <span className="text-error-ink inline-flex items-center gap-1">
                  <span className="font-mono font-bold">−</span> {t('diffLegendRemoved')}
                </span>
                <span className="text-success-ink inline-flex items-center gap-1">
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
                    <span className="mr-2 inline-block w-3 font-bold select-none">
                      {entry.type === 'added' ? '+' : entry.type === 'removed' ? '-' : ' '}
                    </span>
                    {entry.text}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Quiz / Predict: highlight correct option without diff (D-06) */}
          {(lesson.type === 'quiz' || lesson.type === 'predict') && correctOption && (
            <div
              data-testid="solution-answer"
              className="border-success bg-success-soft text-success-ink space-y-1.5 rounded-[10px] border p-3 text-sm"
            >
              <p className="flex items-center gap-1.5 text-xs font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('correctOptionLabel')}</span>
              </p>
              <p className="text-foreground font-semibold">{correctOption.label}</p>
            </div>
          )}

          {/* Blocks: show ordered sequence without diff (D-06) */}
          {lesson.type === 'blocks' && orderedBlocks.length > 0 && (
            <div
              data-testid="solution-answer"
              className="border-success bg-success-soft space-y-2 rounded-[10px] border p-3"
            >
              <p className="text-success-ink flex items-center gap-1.5 text-xs font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('correctOrderLabel')}</span>
              </p>
              <ol className="space-y-1.5">
                {orderedBlocks.map((block, index) => (
                  <li key={block.id} className="flex items-center gap-2 text-xs">
                    <span className="bg-surface text-success-ink flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-bold">
                      {index + 1}
                    </span>
                    <code className="rounded bg-[#1E1B2E] px-2 py-1 font-mono font-semibold text-[#7DF0D4]">
                      {block.code}
                    </code>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Fill: show exact answers for each blank without diff (D-06) */}
          {lesson.type === 'fill' && lesson.fill && (
            <div
              data-testid="solution-answer"
              className="border-success bg-success-soft space-y-2 rounded-[10px] border p-3"
            >
              <p className="text-success-ink flex items-center gap-1.5 text-xs font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('correctBlanksLabel')}</span>
              </p>
              <ul className="space-y-1.5 text-xs">
                {lesson.fill.blanks.map((blank, index) => (
                  <li key={blank.id} className="flex items-center gap-2">
                    <span className="text-foreground font-semibold">
                      {t('blankNumber', { index: index + 1 })} ({blank.placeholder}):
                    </span>
                    <code className="rounded bg-[#1E1B2E] px-2 py-0.5 font-mono font-bold text-[#7DF0D4]">
                      {blank.answer}
                    </code>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-foreground flex items-center gap-1.5 text-xs font-bold">
              <Sparkles className="text-primary-ink h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('explanationTitle')}</span>
            </p>
            <ul className="text-muted-foreground space-y-1.5 text-xs leading-relaxed">
              {lesson.solutionExplanation.map((item, idx) => (
                <li key={`${idx}-${item.text}`} className="bg-surface rounded-[8px] p-2">
                  {item.line !== undefined && (
                    <span className="text-primary-ink mr-1.5 font-mono font-bold">
                      {t('lineLabel', { line: item.line })}:
                    </span>
                  )}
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

      {(unlockedLevel > 0 || isLessonCleared) && (
        <div className={cn('flex flex-col gap-2', unlockedLevel === 0 && 'mt-2')}>
          {isLessonCleared && unlockedLevel < 3 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onUnlockHint(3, 0)}
              className="border-primary/40 bg-primary-soft/60 text-primary-ink hover:bg-primary-soft w-full justify-start"
            >
              <Sparkles className="text-primary-ink h-4 w-4" aria-hidden="true" />
              <span>{t('freeReviewSolution')}</span>
            </Button>
          )}

          {unlockedLevel === 1 && isLessonCleared && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onUnlockHint(2, 0)}
              className="w-full justify-start"
            >
              <Lightbulb className="text-warning-ink h-4 w-4" aria-hidden="true" />
              <span>{t('level2ButtonFree')}</span>
            </Button>
          )}

          {unlockedLevel === 1 && !isLessonCleared && (
            <Button
              variant="secondary"
              size="sm"
              disabled={coins < HINT_COSTS[2]}
              onClick={() => onUnlockHint(2, HINT_COSTS[2])}
              className="w-full justify-start"
            >
              <Coins className="text-warning-ink h-4 w-4" aria-hidden="true" />
              <span>{t('level2Button')}</span>
            </Button>
          )}

          {unlockedLevel === 2 && !isLessonCleared && (
            <Button
              variant="secondary"
              size="sm"
              disabled={coins < HINT_COSTS[3]}
              onClick={() => onUnlockHint(3, HINT_COSTS[3])}
              className="w-full justify-start"
            >
              <Coins className="text-primary-ink h-4 w-4" aria-hidden="true" />
              <span>{isCodeLesson ? t('level3Button') : t('level3ButtonNonCode')}</span>
            </Button>
          )}

          {!isLessonCleared &&
            ((unlockedLevel === 1 && coins < HINT_COSTS[2]) ||
              (unlockedLevel === 2 && coins < HINT_COSTS[3])) && (
              <p className="text-muted-foreground text-xs">{t('notEnoughCoins')}</p>
            )}
        </div>
      )}
    </section>
  );
}
