'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Coins, Compass, Flame, Shield, Volume2, VolumeX, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getAvatarById, getRankForLevel } from '@/lib/game/level';
import { canBuyStreakFreeze, MAX_STREAK_FREEZES, STREAK_FREEZE_COST } from '@/lib/game/streak';
import { getLevelProgress } from '@/lib/game/xp';
import { useGameStore } from '@/lib/store/gameStore';

export interface GameTopBarProps {
  leftSlot?: React.ReactNode;
  rightExtra?: React.ReactNode;
}

export function GameTopBar({ leftSlot, rightExtra }: GameTopBarProps) {
  const t = useTranslations('game.topBar');
  const xp = useGameStore((s) => s.xp);
  const coins = useGameStore((s) => s.coins);
  const streak = useGameStore((s) => s.streak);
  const avatarId = useGameStore((s) => s.profile.avatarId);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const buyStreakFreeze = useGameStore((s) => s.buyStreakFreeze);

  const [streakOpen, setStreakOpen] = useState(false);

  const progress = getLevelProgress(xp);
  const rank = getRankForLevel(progress.level);
  const avatar = getAvatarById(avatarId);
  const canBuyFreeze = canBuyStreakFreeze(streak.freezes, coins);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          {leftSlot ?? (
            <Link
              href="/map"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] px-2 font-bold text-foreground hover:bg-surface-muted"
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary text-white"
              >
                <Compass className="h-5 w-5" />
              </span>
              <span className="hidden text-base font-bold sm:inline">{t('mapLink')}</span>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2">
          {rightExtra}

          {/* XP Bar & Level */}
          <div className="hidden items-center gap-2.5 rounded-[12px] border border-border bg-background px-3 py-1.5 md:flex">
            <span aria-hidden="true" className="text-lg">
              {avatar.emoji}
            </span>
            <div className="min-w-[120px]">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-foreground">
                <span>{t('levelLabel', { level: progress.level, rank: rank.titleTh })}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {t('xpProgress', {
                    current: progress.xpIntoLevel,
                    next: progress.nextLevelXp - progress.currentLevelXp,
                  })}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={t('levelLabel', { level: progress.level, rank: rank.titleTh })}
                aria-valuenow={progress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-muted"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Streak Button + Freeze Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setStreakOpen((prev) => !prev)}
              aria-expanded={streakOpen}
              aria-label={`${t('streakTitle')}: ${t('streakDays', { count: streak.current })}`}
              data-testid="topbar-streak-btn"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-sm font-bold text-warning-ink transition-colors hover:bg-warning/40"
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>{streak.current}</span>
            </button>

            {streakOpen && (
              <div
                role="dialog"
                aria-label={t('streakTitle')}
                className="absolute right-0 mt-2 w-72 rounded-[var(--radius-card)] border-2 border-border bg-surface p-4 shadow-xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                    <Flame className="h-4 w-4 text-warning-ink" aria-hidden="true" />
                    <span>
                      {t('streakTitle')}: {t('streakDays', { count: streak.current })}
                    </span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStreakOpen(false)}
                    aria-label={t('closePopover')}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] text-muted-foreground hover:bg-surface-muted"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {t('streakEncouragement')}
                </p>

                <div className="mt-3 rounded-[12px] bg-background p-3 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-foreground">
                    <Shield className="h-4 w-4 text-primary-ink" aria-hidden="true" />
                    <span>
                      {t('streakFreezeCount', {
                        count: streak.freezes,
                        max: MAX_STREAK_FREEZES,
                      })}
                    </span>
                  </p>

                  <div className="mt-2.5">
                    {streak.freezes >= MAX_STREAK_FREEZES ? (
                      <p className="font-semibold text-success-ink">{t('freezeMaxed')}</p>
                    ) : canBuyFreeze ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => buyStreakFreeze()}
                        className="w-full"
                      >
                        <Shield className="h-4 w-4 text-primary-ink" aria-hidden="true" />
                        <span>{t('buyFreeze')}</span>
                      </Button>
                    ) : (
                      <p className="text-muted-foreground">
                        {t('freezeNeedCoins', { needed: Math.max(0, STREAK_FREEZE_COST - coins) })}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Coins Counter */}
          <Badge variant="primary" data-testid="topbar-coins">
            <Coins className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">{t('coinsUnit', { count: coins })}</span>
            <span aria-hidden="true">{coins}</span>
          </Badge>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? t('muteSound') : t('unmuteSound')}
            aria-pressed={!soundEnabled}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[12px] border border-border bg-background text-foreground transition-colors hover:bg-surface-muted"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
