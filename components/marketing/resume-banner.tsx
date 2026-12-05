'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';
import { loadLastVisitedLesson, type LastVisitedLesson } from '@/lib/lesson/autosave';
import { cn } from '@/lib/utils';

export function ResumeBanner() {
  const t = useTranslations('landing.resume');
  const [lastLesson, setLastLesson] = useState<LastVisitedLesson | null>(null);

  useEffect(() => {
    setLastLesson(loadLastVisitedLesson());
  }, []);

  if (!lastLesson) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border-2 border-success/40 bg-success-soft px-4 py-3">
      <span className="text-sm font-bold text-success-ink">{t('label')}</span>
      <Link
        href={`/lesson/${lastLesson.lessonId}`}
        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
      >
        <Play className="h-4 w-4 text-primary-ink" aria-hidden="true" />
        <span>{t('button', { title: lastLesson.title })}</span>
      </Link>
    </div>
  );
}
