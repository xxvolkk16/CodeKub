'use client';

import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { PixelBossBug } from '@/components/ui/pixel-mascot';
import type { Lesson } from '@/lib/content/schema';
import { cn } from '@/lib/utils';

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
  const dialogue =
    remainingHp === 0 ? boss.defeatLine : passedCount > 0 ? boss.hitLine : boss.taunt;

  return (
    <motion.section
      key={remainingHp}
      animate={passedCount > 0 && remainingHp > 0 ? { x: [-4, 4, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.25 }}
      data-testid="boss-battle-header"
      className="border-primary/40 bg-surface overflow-hidden rounded-[var(--radius-card)] border-2 shadow-sm"
    >
      {/* Signature D-09 purple Boss Battle header bar with Pixel Boss Bug & segmented HP */}
      <div className="bg-primary flex flex-col gap-3 px-4 py-3 text-white sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-white/15 p-1 shadow-xs"
          >
            <PixelBossBug className="h-10 w-10" />
          </div>
          <p className="text-base font-bold tracking-tight sm:text-lg">{boss.name}</p>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-label={t('hpLabel', { remaining: remainingHp, total: totalHp })}
            aria-valuenow={remainingHp}
            aria-valuemin={0}
            aria-valuemax={totalHp}
            className="flex items-center gap-1 rounded-full bg-white/20 p-1"
          >
            {Array.from({ length: totalHp }).map((_, idx) => {
              const filled = idx < remainingHp;
              return (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={cn(
                    'h-3 w-7 rounded-full transition-colors duration-300 sm:w-8',
                    filled ? 'bg-[#00D2A0]' : 'bg-white/25',
                  )}
                />
              );
            })}
          </div>
          <span className="shrink-0 font-mono text-xs font-bold text-white sm:text-sm">
            {t('hpLabel', { remaining: remainingHp, total: totalHp })}
          </span>
        </div>
      </div>

      {/* Boss dialogue strip */}
      <div className="bg-surface px-4 py-2.5 sm:px-5">
        <p className="text-foreground text-sm leading-relaxed font-medium">
          &ldquo;{dialogue}&rdquo;
        </p>
      </div>
    </motion.section>
  );
}
