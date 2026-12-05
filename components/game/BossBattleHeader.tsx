'use client';

import { motion } from 'framer-motion';
import { Crown, Heart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Lesson } from '@/lib/content/schema';

export interface BossBattleHeaderProps {
  lesson: Lesson;
  totalHp: number;
  passedCount: number;
}

export function BossBattleHeader({ lesson, totalHp, passedCount }: BossBattleHeaderProps) {
  const t = useTranslations('game.boss');
  const boss = lesson.boss;
  if (!boss || totalHp <= 0) return null;

  const remainingHp = Math.max(0, totalHp - passedCount);
  const hpPercent = Math.round((remainingHp / totalHp) * 100);
  const dialogue =
    remainingHp === 0 ? boss.defeatLine : passedCount > 0 ? boss.hitLine : boss.taunt;

  return (
    <motion.section
      key={remainingHp}
      animate={passedCount > 0 && remainingHp > 0 ? { x: [-4, 4, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.25 }}
      data-testid="boss-battle-header"
      className="rounded-[var(--radius-card)] border-2 border-warning bg-warning-soft/70 p-4 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm"
          >
            <Crown className="h-6 w-6" />
          </div>
          <div>
            <p className="text-base font-bold text-foreground">{boss.name}</p>
            <p className="text-xs leading-relaxed text-warning-ink">&ldquo;{dialogue}&rdquo;</p>
          </div>
        </div>

        <div className="w-full sm:w-56">
          <div className="flex items-center justify-between text-xs font-bold text-foreground">
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 fill-error text-error" aria-hidden="true" />
              <span>{t('hpLabel', { remaining: remainingHp, total: totalHp })}</span>
            </span>
            <span className="font-mono">{hpPercent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={t('hpLabel', { remaining: remainingHp, total: totalHp })}
            aria-valuenow={remainingHp}
            aria-valuemin={0}
            aria-valuemax={totalHp}
            className="mt-1.5 h-3.5 w-full overflow-hidden rounded-full bg-surface"
          >
            <div
              className="h-full rounded-full bg-error transition-all duration-300"
              style={{ width: `${hpPercent}%` }}
            />
          </div>
        </div>
      </div>
    </motion.section>
  );
}
