'use client';

import { useEffect } from 'react';
import { Award, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getBadgeById } from '@/lib/game/badges';
import { playGameSound } from '@/lib/game/sound';
import { useGameStore } from '@/lib/store/gameStore';

export function BadgeToast() {
  const t = useTranslations('game.badgeToast');
  const pendingBadgeToasts = useGameStore((s) => s.pendingBadgeToasts);
  const dismissBadgeToast = useGameStore((s) => s.dismissBadgeToast);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const activeBadgeId = pendingBadgeToasts[0];
  const badge = activeBadgeId ? getBadgeById(activeBadgeId) : undefined;

  useEffect(() => {
    if (!badge) return;
    playGameSound('badge', soundEnabled);
    const timer = setTimeout(() => {
      dismissBadgeToast(badge.id);
    }, 5_000);
    return () => clearTimeout(timer);
  }, [badge, dismissBadgeToast, soundEnabled]);

  if (!badge) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="badge-toast"
      className="border-primary bg-surface fixed top-20 right-4 z-50 flex max-w-sm items-start gap-3 rounded-[var(--radius-card)] border-2 p-4 shadow-xl"
    >
      <div
        aria-hidden="true"
        className="bg-primary-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl"
      >
        {badge.icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-primary-ink flex items-center gap-1 text-xs font-bold">
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('unlocked')}</span>
        </p>
        <p className="text-foreground mt-0.5 text-sm font-bold">{badge.nameTh}</p>
        <p className="text-muted-foreground mt-0.5 text-xs">{badge.descriptionTh}</p>
      </div>
      <button
        type="button"
        onClick={() => dismissBadgeToast(badge.id)}
        aria-label={t('close')}
        className="text-muted-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
