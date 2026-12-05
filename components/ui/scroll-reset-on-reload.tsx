'use client';

import { useEffect } from 'react';

export function ScrollResetOnReload() {
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const navEntry = performance.getEntriesByType('navigation')[0] as
      PerformanceNavigationTiming | undefined;
    const isReload = navEntry?.type === 'reload';

    if (!isReload) {
      return;
    }

    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    };

    resetScroll();
    const rafId = window.requestAnimationFrame(resetScroll);

    if (document.readyState !== 'complete') {
      window.addEventListener('load', resetScroll, { once: true });
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('load', resetScroll);
    };
  }, []);

  return null;
}
