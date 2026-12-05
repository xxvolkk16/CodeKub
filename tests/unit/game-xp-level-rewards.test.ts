import { describe, expect, it } from 'vitest';
import { getRankForLevel } from '@/lib/game/level';
import { calculateLessonReward, calculateStars } from '@/lib/game/rewards';
import { getLevelFromXp, getLevelProgress, xpRequiredForLevel } from '@/lib/game/xp';

describe('XP & Level formula: XP(n) = 50 * n * (n - 1)', () => {
  it('matches exact documented thresholds for Lv1..Lv5', () => {
    expect(xpRequiredForLevel(1)).toBe(0);
    expect(xpRequiredForLevel(2)).toBe(100);
    expect(xpRequiredForLevel(3)).toBe(300);
    expect(xpRequiredForLevel(4)).toBe(600);
    expect(xpRequiredForLevel(5)).toBe(1000);
  });

  it('computes exact level boundaries and handles negative/zero XP safely', () => {
    expect(getLevelFromXp(-50)).toBe(1);
    expect(getLevelFromXp(0)).toBe(1);
    expect(getLevelFromXp(99)).toBe(1);
    expect(getLevelFromXp(100)).toBe(2);
    expect(getLevelFromXp(299)).toBe(2);
    expect(getLevelFromXp(300)).toBe(3);
    expect(getLevelFromXp(999)).toBe(4);
    expect(getLevelFromXp(1000)).toBe(5);
  });

  it('calculates progress percentage and Thai ranks accurately', () => {
    const progress = getLevelProgress(200); // Lv2: 100..300 => 50%
    expect(progress.level).toBe(2);
    expect(progress.xpIntoLevel).toBe(100);
    expect(progress.xpNeededForNext).toBe(100);
    expect(progress.percent).toBe(50);

    expect(getRankForLevel(1).titleTh).toBe('ฝึกหัด');
    expect(getRankForLevel(3).titleTh).toBe('ช่างฝีมือ');
    expect(getRankForLevel(5).titleTh).toBe('ช่างใหญ่');
    expect(getRankForLevel(8).titleTh).toBe('สถาปนิก');
    expect(getRankForLevel(11).titleTh).toBe('ปรมาจารย์เว็บ');
  });
});

describe('Lesson rewards & idempotency', () => {
  it('grants full bonuses for first-try without hints', () => {
    const reward = calculateLessonReward({
      lessonType: 'code',
      baseXp: 10,
      baseCoins: 5,
      attempts: 1,
      hintsUsed: 0,
      alreadyCompleted: false,
    });

    expect(reward.xp).toBe(20); // 10 base + 5 no-hint + 5 first-try
    expect(reward.coins).toBe(5);
    expect(reward.stars).toBe(3);
  });

  it('grants 50+ XP for Boss Battle and stays idempotent on repeat completion', () => {
    const bossReward = calculateLessonReward({
      lessonType: 'boss',
      baseXp: 50,
      baseCoins: 20,
      attempts: 2,
      hintsUsed: 1,
      alreadyCompleted: false,
    });
    expect(bossReward.xp).toBe(50);
    expect(bossReward.coins).toBe(20);
    expect(bossReward.stars).toBe(2);

    const repeat = calculateLessonReward({
      lessonType: 'code',
      baseXp: 10,
      baseCoins: 5,
      attempts: 1,
      hintsUsed: 0,
      alreadyCompleted: true,
    });
    expect(repeat.xp).toBe(0);
    expect(repeat.coins).toBe(0);
    expect(calculateStars(5, 3)).toBe(1);
  });
});
