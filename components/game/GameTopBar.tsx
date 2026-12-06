'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowLeft,
  CloudOff,
  Coins,
  Flame,
  LogIn,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { NongBitMascot } from '@/components/ui/pixel-mascot';
import { getAvatarById, getRankForLevel } from '@/lib/game/level';
import { canBuyStreakFreeze, MAX_STREAK_FREEZES, STREAK_FREEZE_COST } from '@/lib/game/streak';
import { getLevelProgress } from '@/lib/game/xp';
import { useGameStore } from '@/lib/store/gameStore';
import { cn } from '@/lib/utils';

export interface GameTopBarProps {
  variant?: 'map' | 'lesson';
  backHref?: string;
  backLabel?: string;
  lessonProgressPercent?: number;
  lessonProgressLabel?: string;
}

export function GameTopBar({
  variant = 'map',
  backHref = '/map',
  backLabel,
  lessonProgressPercent = 0,
  lessonProgressLabel,
}: GameTopBarProps) {
  const t = useTranslations('game.topBar');
  const tBrand = useTranslations('brand');
  const xp = useGameStore((s) => s.xp);
  const coins = useGameStore((s) => s.coins);
  const streak = useGameStore((s) => s.streak);
  const avatarId = useGameStore((s) => s.profile.avatarId);
  const authUser = useGameStore((s) => s.authUser);
  const syncStatus = useGameStore((s) => s.syncStatus);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const buyStreakFreeze = useGameStore((s) => s.buyStreakFreeze);

  const [streakOpen, setStreakOpen] = useState(false);

  const progress = getLevelProgress(xp);
  const rank = getRankForLevel(progress.level);
  const avatar = getAvatarById(avatarId);
  const canBuyFreeze = canBuyStreakFreeze(streak.freezes, coins);

  const streakPopover = streakOpen && (
    <div
      role="dialog"
      aria-label={t('streakTitle')}
      className="border-border bg-surface absolute right-0 z-50 mt-2 w-72 rounded-[var(--radius-card)] border-2 p-4 shadow-xl"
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
  );

  // Lesson variant matches docs/mockups/02-frontend-boss-lesson.jpg
  if (variant === 'lesson') {
    const safePercent = Math.max(8, Math.min(100, lessonProgressPercent));
    return (
      <header className="bg-background/95 sticky top-0 z-40 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          {/* Left: Back to Map white pill button */}
          <Link
            href={backHref}
            aria-label={backLabel ?? t('backToMap')}
            className="border-border bg-surface text-foreground hover:bg-surface-muted inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-bold shadow-xs transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('backToMap')}</span>
          </Link>

          {/* Center: Wide green progress bar */}
          <div className="mx-auto hidden max-w-md flex-1 sm:block">
            <div
              role="progressbar"
              aria-label={lessonProgressLabel ?? t('mapLink')}
              aria-valuenow={lessonProgressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="bg-surface-muted relative h-7 w-full overflow-hidden rounded-full shadow-inner"
            >
              <div
                className="flex h-full items-center justify-center rounded-full bg-[#007E62] px-3 transition-all duration-300"
                style={{ width: `${safePercent}%` }}
              >
                <span className="font-mono text-xs font-bold text-white">
                  {lessonProgressPercent}%
                </span>
              </div>
            </div>
          </div>

          {/* Right: 3 floating white pills (XP, Streak, Coins) + sound toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="border-border bg-surface text-foreground hidden min-h-[44px] items-center rounded-full border px-4 text-sm font-bold shadow-xs md:inline-flex">
              <span>{t('xpUnit', { xp })}</span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setStreakOpen((prev) => !prev)}
                aria-expanded={streakOpen}
                aria-label={`${t('streakTitle')}: ${t('streakDays', { count: streak.current })}`}
                data-testid="topbar-streak-btn"
                className="border-border bg-surface text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold shadow-xs transition-colors"
              >
                <Flame className="h-4 w-4 fill-[#FF9F43] text-[#E17055]" aria-hidden="true" />
                <span>{streak.current}</span>
              </button>
              {streakPopover}
            </div>

            <div
              data-testid="topbar-coins"
              className="border-border bg-surface text-foreground inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold shadow-xs"
            >
              <Coins className="h-4 w-4 text-[#D99100]" aria-hidden="true" />
              <span className="sr-only">{t('coinsUnit', { count: coins })}</span>
              <span aria-hidden="true">{coins}</span>
            </div>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? t('muteSound') : t('unmuteSound')}
              aria-pressed={!soundEnabled}
              className="border-border bg-surface text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border shadow-xs transition-colors"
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

  // Map variant matches docs/mockups/01-world-map-complete.jpg
  return (
    <header className="border-border/80 bg-surface sticky top-0 z-40 border-b shadow-2xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Left: Nong Bit pixel mascot + CodeKub brand link */}
        <Link
          href="/"
          data-testid="map-home-link"
          aria-label={t('backToHomeAria')}
          className="text-foreground hover:bg-surface-muted/70 inline-flex min-h-[44px] items-center gap-2.5 rounded-[12px] px-1.5 font-bold transition-colors"
        >
          <NongBitMascot className="h-9 w-9" />
          <span className="text-lg font-extrabold tracking-tight">{tBrand('name')}</span>
        </Link>

        {/* Right: Streak + wide purple XP bar + Level + Gold Coins + Avatar + Sound */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => setStreakOpen((prev) => !prev)}
              aria-expanded={streakOpen}
              aria-label={`${t('streakTitle')}: ${t('streakDays', { count: streak.current })}`}
              data-testid="topbar-streak-btn"
              className="text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-sm font-bold transition-colors"
            >
              <Flame className="h-5 w-5 fill-[#FF9F43] text-[#E17055]" aria-hidden="true" />
              <span>{t('streakDays', { count: streak.current })}</span>
            </button>
            {streakPopover}
          </div>

          {/* Wide horizontal purple XP bar + Level label */}
          <div className="hidden items-center gap-2.5 md:flex">
            <div
              role="progressbar"
              aria-label={t('levelLabel', { level: progress.level, rank: rank.titleTh })}
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="bg-primary-soft h-3 w-28 overflow-hidden rounded-full lg:w-36"
            >
              <div
                className="bg-primary h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.max(8, progress.percent)}%` }}
              />
            </div>
            <span className="text-foreground text-sm font-bold whitespace-nowrap">
              {t('levelShort', { level: progress.level })}
            </span>
          </div>

          {/* Coins */}
          <div
            data-testid="topbar-coins"
            className="text-foreground inline-flex items-center gap-1.5 text-sm font-bold"
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FDCB6E] text-[#7A4B00] shadow-xs"
            >
              <Coins className="h-3.5 w-3.5" />
            </span>
            <span className="sr-only">{t('coinsUnit', { count: coins })}</span>
            <span aria-hidden="true">{coins}</span>
          </div>

          {/* Offline queued subtle indicator */}
          {authUser && syncStatus === 'offline_queued' && (
            <span
              title={t('offlineQueuedLabel')}
              aria-label={t('offlineQueuedLabel')}
              className="text-warning-ink hidden items-center sm:inline-flex"
            >
              <CloudOff className="h-4 w-4" aria-hidden="true" />
            </span>
          )}

          {/* Account / Login / Settings link */}
          {authUser ? (
            <Link
              href="/settings"
              data-testid="topbar-account-link"
              aria-label={t('settingsAria')}
              className="border-border bg-primary-soft/60 hover:bg-primary-soft text-foreground inline-flex min-h-[44px] items-center gap-2 rounded-full border px-2.5 transition-colors"
            >
              <span aria-hidden="true" className="text-lg">
                {avatar.emoji}
              </span>
              <span className="hidden max-w-[104px] truncate text-xs font-bold lg:inline">
                {authUser.displayName}
              </span>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                data-testid="topbar-avatar-settings-link"
                aria-label={t('settingsAria')}
                className="border-border bg-primary-soft/60 hover:bg-primary-soft hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-full border text-lg transition-colors sm:inline-flex"
              >
                <span aria-hidden="true">{avatar.emoji}</span>
              </Link>
              <Link
                href="/login"
                data-testid="topbar-login-link"
                className="border-primary/30 bg-primary-soft/70 text-primary-ink hover:bg-primary-soft inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors sm:text-sm"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{t('loginButton')}</span>
              </Link>
            </div>
          )}

          {/* Compact sound button */}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? t('muteSound') : t('unmuteSound')}
            aria-pressed={!soundEnabled}
            className={cn(
              'border-border bg-background text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border transition-colors',
            )}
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
