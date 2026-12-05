'use client';

import { Music } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { startAmbientBgm, stopAmbientBgm } from '@/lib/game/sound';
import { useGameStore } from '@/lib/store/gameStore';
import { cn } from '@/lib/utils';

export function BgmToggleButton() {
  const t = useTranslations('game.topBar');
  const bgmEnabled = useGameStore((s) => s.bgmEnabled);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleBgm = useGameStore((s) => s.toggleBgm);

  const isPlaying = bgmEnabled && soundEnabled;

  const handleClick = () => {
    const nextEnabled = !bgmEnabled;
    toggleBgm();
    if (nextEnabled && soundEnabled) {
      startAmbientBgm();
    } else {
      stopAmbientBgm();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isPlaying ? t('muteBgm') : t('unmuteBgm')}
      aria-pressed={isPlaying}
      data-testid="bgm-toggle-btn"
      className={cn(
        'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[12px] border transition-colors',
        isPlaying
          ? 'border-primary/40 bg-primary-soft text-primary-ink hover:bg-primary/15'
          : 'border-border bg-background text-muted-foreground hover:bg-surface-muted hover:text-foreground',
      )}
    >
      <Music className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
