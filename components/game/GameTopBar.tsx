'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Coins, Flame, Home, Shield, Volume2, VolumeX, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NongBitMascot } from '@/components/ui/pixel-mascot';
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
  const tBrand = useTranslations('brand');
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
    <header className="border-border bg-surface/95 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          {leftSlot ?? (
            <div className="flex items-center gap-2">
              <Link
                href="/"
                aria-label={t('backToHomeAria')}
                className="text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center gap-2 rounded-[12px] px-2 font-bold transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="bg-primary-soft flex h-10 w-10 items-center justify-center rounded-[12px] shadow-xs"
                >
                  <NongBitMascot className="h-8 w-8" />
                </span>
                <span className="hidden text-base font-bold sm:inline">{tBrand('name')}</span>
              </Link>

              <Link
                href="/"
                data-testid="map-home-link"
                className="border-border bg-background text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border px-3 text-sm font-semibold transition-colors"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>{t('homeLink')}</span>
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {rightExtra}

          {/* XP Bar & Level */}
          <div className="border-border bg-surface hidden items-center gap-2.5 rounded-full border px-3.5 py-1.5 shadow-xs md:flex">
            <span aria-hidden="true" className="text-lg">
              {avatar.emoji}
            </span>
            <div className="min-w-[120px]">
              <div className="text-foreground flex items-center justify-between gap-2 text-xs font-bold">
                <span>{t('levelLabel', { level: progress.level, rank: rank.titleTh })}</span>
                <span className="text-muted-foreground font-mono text-[11px]">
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
                className="bg-surface-muted mt-1 h-2 w-full overflow-hidden rounded-full"
              >
                <div
                  className="bg-primary h-full rounded-full transition-all duration-300"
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
              className="border-warning/60 bg-warning-soft text-warning-ink hover:bg-warning/40 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1 text-sm font-bold shadow-xs transition-colors"
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>{streak.current}</span>
            </button>

            {streakOpen && (
              <div
                role="dialog"
                aria-label={t('streakTitle')}
                className="border-border bg-surface absolute right-0 mt-2 w-72 rounded-[var(--radius-card)] border-2 p-4 shadow-xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-foreground flex items-center gap-1.5 text-sm font-bold">
                    <Flame className="text-warning-ink h-4 w-4" aria-hidden="true" />
                    <span>
                      {t('streakTitle')}: {t('streakDays', { count: streak.current })}
                    </span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStreakOpen(false)}
                    aria-label={t('closePopover')}
                    className="text-muted-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                  {t('streakEncouragement')}
                </p>

                <div className="bg-background mt-3 rounded-[12px] p-3 text-xs">
                  <p className="text-foreground flex items-center gap-1.5 font-bold">
                    <Shield className="text-primary-ink h-4 w-4" aria-hidden="true" />
                    <span>
                      {t('streakFreezeCount', {
                        count: streak.freezes,
                        max: MAX_STREAK_FREEZES,
                      })}
                    </span>
                  </p>

                  <div className="mt-2.5">
                    {streak.freezes >= MAX_STREAK_FREEZES ? (
                      <p className="text-success-ink font-semibold">{t('freezeMaxed')}</p>
                    ) : canBuyFreeze ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => buyStreakFreeze()}
                        className="w-full"
                      >
                        <Shield className="text-primary-ink h-4 w-4" aria-hidden="true" />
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
          <Badge
            variant="primary"
            data-testid="topbar-coins"
            className="min-h-[36px] px-3.5 shadow-xs"
          >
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
            className="border-border bg-background text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[12px] border transition-colors"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="text-muted-foreground h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
