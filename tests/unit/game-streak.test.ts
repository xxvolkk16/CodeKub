import { describe, expect, it } from 'vitest';
import {
  canBuyStreakFreeze,
  daysBetweenDateKeys,
  getLocalDateKey,
  shouldShowWelcomeBack,
  updateStreakOnActivity,
  type StreakState,
} from '@/lib/game/streak';

const TZ_BANGKOK = 'Asia/Bangkok';

function baseStreak(overrides: Partial<StreakState> = {}): StreakState {
  return {
    current: 0,
    longest: 0,
    lastActiveDate: null,
    freezes: 0,
    claimedMilestones: [],
    ...overrides,
  };
}

describe('Timezone-aware Streak engine & Freeze edge cases', () => {
  it('computes local date correctly across UTC midnight in Asia/Bangkok (+07:00)', () => {
    // 2026-12-05T18:30:00Z is already 2026-12-06 01:30 in Bangkok!
    const instant = new Date('2026-12-05T18:30:00Z');
    expect(getLocalDateKey(instant, 'UTC')).toBe('2026-12-05');
    expect(getLocalDateKey(instant, TZ_BANGKOK)).toBe('2026-12-06');
  });

  it('starts at 1, keeps same-day idempotent, increments consecutive day, and awards 3-day milestone', () => {
    const day1 = updateStreakOnActivity(
      baseStreak(),
      new Date('2026-12-01T10:00:00+07:00'),
      TZ_BANGKOK,
    );
    expect(day1.next.current).toBe(1);
    expect(day1.changed).toBe(true);

    // Second lesson same day does not double-increment
    const day1Again = updateStreakOnActivity(
      day1.next,
      new Date('2026-12-01T22:00:00+07:00'),
      TZ_BANGKOK,
    );
    expect(day1Again.next.current).toBe(1);
    expect(day1Again.changed).toBe(false);

    const day2 = updateStreakOnActivity(
      day1.next,
      new Date('2026-12-02T09:00:00+07:00'),
      TZ_BANGKOK,
    );
    expect(day2.next.current).toBe(2);

    const day3 = updateStreakOnActivity(
      day2.next,
      new Date('2026-12-03T09:00:00+07:00'),
      TZ_BANGKOK,
    );
    expect(day3.next.current).toBe(3);
    expect(day3.milestoneReached?.days).toBe(3);
    expect(day3.milestoneReached?.bonusCoins).toBe(15);
  });

  it('consumes Streak Freeze when missing 1 or 2 days, and resets gracefully when out of freezes', () => {
    const active = baseStreak({
      current: 5,
      longest: 5,
      lastActiveDate: '2026-12-30',
      freezes: 2,
    });

    // Crosses New Year boundary: active Dec 30 -> returns Jan 2 (missed Dec 31 & Jan 1 = 2 days)
    const savedByFreeze = updateStreakOnActivity(
      active,
      new Date('2027-01-02T12:00:00+07:00'),
      TZ_BANGKOK,
    );
    expect(savedByFreeze.usedFreezes).toBe(2);
    expect(savedByFreeze.next.freezes).toBe(0);
    expect(savedByFreeze.next.current).toBe(6);
    expect(savedByFreeze.streakReset).toBe(false);

    // Misses 2 days with 0 freezes left -> resets to 1, preserves longest
    const reset = updateStreakOnActivity(
      savedByFreeze.next,
      new Date('2027-01-05T12:00:00+07:00'),
      TZ_BANGKOK,
    );
    expect(reset.streakReset).toBe(true);
    expect(reset.next.current).toBe(1);
    expect(reset.next.longest).toBe(6);
  });

  it('enforces max 2 freezes and triggers Welcome-back flow after >= 3 days away (FX-04)', () => {
    expect(canBuyStreakFreeze(0, 50)).toBe(true);
    expect(canBuyStreakFreeze(1, 49)).toBe(false);
    expect(canBuyStreakFreeze(2, 100)).toBe(false);

    expect(daysBetweenDateKeys('2026-12-01', '2026-12-04')).toBe(3);
    expect(
      shouldShowWelcomeBack('2026-12-01', new Date('2026-12-03T10:00:00+07:00'), TZ_BANGKOK),
    ).toEqual({ show: false, daysAway: 2 });
    expect(
      shouldShowWelcomeBack('2026-12-01', new Date('2026-12-04T10:00:00+07:00'), TZ_BANGKOK),
    ).toEqual({ show: true, daysAway: 3 });
  });
});
