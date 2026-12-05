'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Map as MapIcon, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';
import { loadLastVisitedLesson, type LastVisitedLesson } from '@/lib/lesson/autosave';
import { cn } from '@/lib/utils';

export function ResumeBanner() {
  const t = useTranslations('landing.resume');
  const tTopBar = useTranslations('game.topBar');
  const [lastLesson, setLastLesson] = useState<LastVisitedLesson | null>(null);

  useEffect(() => {
    setLastLesson(loadLastVisitedLesson());
  }, []);

  if (!lastLesson) return null;

  return (
    <div className="border-success/40 bg-success-soft flex flex-wrap items-center gap-2.5 rounded-[var(--radius-card)] border-2 px-4 py-3">
      <span className="text-success-ink text-sm font-bold">{t('label')}</span>
      <Link
        href={`/lesson/${lastLesson.lessonId}`}
        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
      >
        <Play className="text-primary-ink h-4 w-4" aria-hidden="true" />
        <span>{t('button', { title: lastLesson.title })}</span>
      </Link>
      <Link
        href="/map"
        className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'text-success-ink')}
      >
        <MapIcon className="h-4 w-4" aria-hidden="true" />
        <span>{tTopBar('mapLink')}</span>
      </Link>
    </div>
  );
}
