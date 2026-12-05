'use client';

import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  Coins,
  Crown,
  Flag,
  Map as MapIcon,
  Sparkles,
  Star,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Lesson } from '@/lib/content/schema';
import { getRankForLevel } from '@/lib/game/level';
import { getLevelProgress } from '@/lib/game/xp';
import {
  useGameStore,
  type CompleteLessonOutcome,
  type DifficultyVote,
} from '@/lib/store/gameStore';
import { cn } from '@/lib/utils';

export interface RewardModalProps {
  open: boolean;
  lesson: Lesson;
  outcome: CompleteLessonOutcome | null;
  needsOnboarding: boolean;
  hasNextLesson: boolean;
  onContinueToOnboarding: () => void;
  onGoToMap: () => void;
  onGoToNextLesson: () => void;
}

export function RewardModal({
  open,
  lesson,
  outcome,
  needsOnboarding,
  hasNextLesson,
  onContinueToOnboarding,
  onGoToMap,
  onGoToNextLesson,
}: RewardModalProps) {
  const t = useTranslations('game.reward');
  const submitLessonDifficulty = useGameStore((s) => s.submitLessonDifficulty);
  const reportLessonIssue = useGameStore((s) => s.reportLessonIssue);

  const [animatedXp, setAnimatedXp] = useState(0);
  const [voted, setVoted] = useState<DifficultyVote | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportNote, setReportNote] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const targetXp = outcome?.reward.xp ?? 0;

  useEffect(() => {
    if (!open || !outcome) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion && outcome.isFirstCompletion) {
      try {
        void confetti({
          particleCount: lesson.type === 'boss' ? 90 : 55,
          spread: 70,
          origin: { y: 0.65 },
          colors: ['#6C5CE7', '#00B894', '#FDCB6E', '#FFF9F0'],
        });
      } catch {
        // Ignore confetti failures in headless environments without canvas 2d
      }
    }

    if (prefersReducedMotion || targetXp === 0) {
      setAnimatedXp(targetXp);
      return;
    }

    let frame = 0;
    const totalFrames = 18;
    const timer = window.setInterval(() => {
      frame += 1;
      setAnimatedXp(Math.round((targetXp * frame) / totalFrames));
      if (frame >= totalFrames) {
        window.clearInterval(timer);
      }
    }, 24);

    return () => window.clearInterval(timer);
  }, [open, outcome, targetXp, lesson.type]);

  if (!open || !outcome) return null;

  const prevLevel = getLevelProgress(outcome.previousXp).level;
  const nextProgress = getLevelProgress(outcome.nextXp);
  const leveledUp = nextProgress.level > prevLevel;
  const rank = getRankForLevel(nextProgress.level);
  const totalCoins = outcome.reward.coins + outcome.milestoneCoins;
  const isBoss = lesson.type === 'boss';

  const handleVote = (choice: DifficultyVote) => {
    setVoted(choice);
    submitLessonDifficulty(lesson.id, choice);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportNote.trim()) return;
    reportLessonIssue(lesson.id, reportNote.trim());
    setReportSent(true);
    setReportOpen(false);
    setReportNote('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reward-modal-title"
      data-testid="reward-modal"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="my-auto w-full max-w-lg space-y-5 rounded-[var(--radius-card)] border-2 border-border bg-surface p-6 shadow-2xl">
        {/* Header & Stars */}
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-soft text-success-ink">
            {isBoss ? (
              <Crown className="h-9 w-9" aria-hidden="true" />
            ) : (
              <Sparkles className="h-9 w-9" aria-hidden="true" />
            )}
          </div>

          <h2
            id="reward-modal-title"
            className="mt-3 text-2xl font-bold tracking-tight text-foreground"
          >
            {isBoss ? t('bossTitle') : t('title')}
          </h2>

          <div className="mt-2 flex items-center justify-center gap-1.5">
            {[1, 2, 3].map((starNum) => (
              <Star
                key={starNum}
                aria-hidden="true"
                className={cn(
                  'h-7 w-7',
                  starNum <= outcome.reward.stars
                    ? 'fill-warning text-warning-ink'
                    : 'text-border',
                )}
              />
            ))}
          </div>
        </div>

        {/* XP & Coins Summary */}
        {outcome.isFirstCompletion ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[14px] border-2 border-primary/30 bg-primary-soft/60 p-4 text-center">
              <p className="font-mono text-2xl font-bold text-primary-ink" data-testid="reward-xp">
                {t('xpEarned', { xp: animatedXp })}
              </p>
              <div className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
                <p>
                  {t('baseXpLabel')}: +{outcome.reward.breakdown.baseXp}
                </p>
                {outcome.reward.breakdown.noHintBonus > 0 && (
                  <p className="font-semibold text-success-ink">
                    {t('noHintBonusLabel')}: +{outcome.reward.breakdown.noHintBonus}
                  </p>
                )}
                {outcome.reward.breakdown.firstTryBonus > 0 && (
                  <p className="font-semibold text-success-ink">
                    {t('firstTryBonusLabel')}: +{outcome.reward.breakdown.firstTryBonus}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-[14px] border-2 border-warning bg-warning-soft p-4 text-center">
              <p
                className="flex items-center gap-1.5 font-mono text-2xl font-bold text-warning-ink"
                data-testid="reward-coins"
              >
                <Coins className="h-6 w-6" aria-hidden="true" />
                <span>{t('coinsEarned', { coins: totalCoins })}</span>
              </p>
              {outcome.streakUpdate.milestoneReached && (
                <p className="mt-1 text-xs font-semibold text-warning-ink">
                  {t('milestoneBonusLabel', {
                    days: outcome.streakUpdate.milestoneReached.days,
                  })}
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="rounded-[12px] bg-background p-3 text-center text-sm text-muted-foreground">
            {t('alreadyCompletedNote')}
          </p>
        )}

        {/* Level Up Banner */}
        {leveledUp && (
          <div className="rounded-[12px] border border-primary bg-primary-soft p-3 text-center text-sm font-bold text-primary-ink">
            🎉 {t('levelUpBanner', { level: nextProgress.level, rank: rank.titleTh })}
          </div>
        )}

        {/* Newly Earned Badges */}
        {outcome.newlyEarnedBadges.length > 0 && (
          <div className="space-y-2 rounded-[12px] border border-border bg-background p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-bold text-primary-ink">
              <Award className="h-4 w-4" aria-hidden="true" />
              <span>{t('newBadgesTitle')}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {outcome.newlyEarnedBadges.map((badge) => (
                <Badge key={badge.id} variant="primary">
                  <span aria-hidden="true">{badge.icon}</span>
                  <span>{badge.nameTh}</span>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* 1-Click Difficulty Vote + Issue Report (FX-37) */}
        <div className="space-y-2.5 rounded-[12px] border border-border bg-background p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-foreground">{t('difficultyTitle')}</p>
            <button
              type="button"
              onClick={() => setReportOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-[10px] px-2 text-xs font-semibold text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('reportButton')}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'easy', label: t('difficultyEasy') },
                { id: 'just-right', label: t('difficultyJustRight') },
                { id: 'hard', label: t('difficultyHard') },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={voted === option.id}
                onClick={() => handleVote(option.id)}
                className={cn(
                  'min-h-[44px] cursor-pointer rounded-[10px] border-2 px-2 py-1.5 text-xs font-bold transition-colors',
                  voted === option.id
                    ? 'border-primary bg-primary-soft text-primary-ink'
                    : 'border-border bg-surface text-foreground hover:border-primary/40',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          {voted && <p className="text-xs font-medium text-success-ink">{t('difficultyThanks')}</p>}

          {reportOpen && (
            <form onSubmit={handleReportSubmit} className="space-y-2 pt-1">
              <textarea
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                rows={2}
                placeholder={t('reportPlaceholder')}
                className="w-full rounded-[10px] border border-border bg-surface p-2.5 text-sm text-foreground"
              />
              <Button type="submit" variant="secondary" size="sm">
                {t('reportSubmit')}
              </Button>
            </form>
          )}

          {reportSent && (
            <p className="text-xs font-medium text-success-ink">{t('reportSubmitted')}</p>
          )}
        </div>

        {/* Primary Next Action (D-01: w0-l1 first pass → Onboarding → World Map) */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          {needsOnboarding ? (
            <Button
              variant="game3d"
              size="lg"
              onClick={onContinueToOnboarding}
              data-testid="reward-continue-onboarding"
              className="w-full"
            >
              <span>{t('continueToOnboarding')}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                size="default"
                onClick={onGoToMap}
                data-testid="reward-go-map"
                className="w-full sm:flex-1"
              >
                <MapIcon className="h-4 w-4" aria-hidden="true" />
                <span>{t('continueToMap')}</span>
              </Button>
              {hasNextLesson && (
                <Button
                  variant="game3d"
                  size="default"
                  onClick={onGoToNextLesson}
                  data-testid="reward-next-lesson"
                  className="w-full sm:flex-1"
                >
                  <span>{t('continueNextLesson')}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
