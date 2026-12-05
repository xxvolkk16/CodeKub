'use client';

import { useEffect, useRef } from 'react';
import { startAmbientBgm, stopAmbientBgm } from '@/lib/game/sound';
import { useGameStore } from '@/lib/store/gameStore';

export function BgmController() {
  const bgmEnabled = useGameStore((s) => s.bgmEnabled);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const unlockedRef = useRef(false);

  const shouldPlay = bgmEnabled && soundEnabled;

  useEffect(() => {
    const unlockAndStart = () => {
      unlockedRef.current = true;
      if (shouldPlay && document.visibilityState === 'visible') {
        startAmbientBgm();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stopAmbientBgm();
      } else if (unlockedRef.current && shouldPlay) {
        startAmbientBgm();
      }
    };

    if (shouldPlay && unlockedRef.current && document.visibilityState === 'visible') {
      startAmbientBgm();
    } else if (!shouldPlay) {
      stopAmbientBgm();
    }

    window.addEventListener('pointerdown', unlockAndStart, { once: true, passive: true });
    window.addEventListener('keydown', unlockAndStart, { once: true, passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', unlockAndStart);
      window.removeEventListener('keydown', unlockAndStart);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [shouldPlay]);

  useEffect(() => {
    return () => {
      stopAmbientBgm();
    };
  }, []);

  return null;
}
