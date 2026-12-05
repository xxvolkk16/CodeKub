import { describe, expect, it } from 'vitest';
import { evaluateNewlyEarnedBadges } from '@/lib/game/badges';
import {
  getDueReviews,
  recordReviewOutcome,
  scheduleConceptReview,
  type ReviewItem,
} from '@/lib/game/spacedRepetition';

const TZ = 'Asia/Bangkok';

describe('Declarative Badge engine', () => {
  it('awards badges matching JSON criteria and never duplicates already earned ones', () => {
    const first = evaluateNewlyEarnedBadges(
      {
        completedLessonCount: 1,
        completedBughuntCount: 0,
        currentStreak: 1,
        longestStreak: 1,
        completedWorldsWithoutHint: [],
        completedBossWorlds: [],
        completedReviewsCount: 0,
      },
      [],
    );
    expect(first.map((b) => b.id)).toEqual(['first-code']);

    const next = evaluateNewlyEarnedBadges(
      {
        completedLessonCount: 6,
        completedBughuntCount: 1,
        currentStreak: 7,
        longestStreak: 7,
        completedWorldsWithoutHint: [1],
        completedBossWorlds: [1],
        completedReviewsCount: 1,
      },
      ['first-code'],
    );
    const ids = next.map((b) => b.id);
    expect(ids).not.toContain('first-code');
    expect(ids).toEqual(
      expect.arrayContaining([
        'bug-squasher',
        'streak-3',
        'on-fire-7',
        'no-hint-world-1',
        'world-1-boss',
        'memory-keeper',
      ]),
    );
  });
});

describe('Spaced Repetition queue (1 → 3 → 7 → 14 days — FX-16)', () => {
  it('schedules at +1 day and advances intervals on pass, resets on retry', () => {
    let queue: ReviewItem[] = [];
    queue = scheduleConceptReview(queue, {
      concept: 'html.heading',
      lessonId: 'w0-l1',
      now: new Date('2026-12-01T10:00:00+07:00'),
      timeZone: TZ,
    });

    expect(queue[0]?.nextReviewDate).toBe('2026-12-02');
    expect(getDueReviews(queue, new Date('2026-12-01T20:00:00+07:00'), TZ)).toHaveLength(0);
    expect(getDueReviews(queue, new Date('2026-12-02T08:00:00+07:00'), TZ)).toHaveLength(1);

    // Pass at day 1 -> scheduled +3 days (Dec 5)
    queue = recordReviewOutcome(queue, {
      concept: 'html.heading',
      passed: true,
      now: new Date('2026-12-02T09:00:00+07:00'),
      timeZone: TZ,
    });
    expect(queue[0]?.nextReviewDate).toBe('2026-12-05');

    // Pass at day 3 -> +7 days (Dec 12)
    queue = recordReviewOutcome(queue, {
      concept: 'html.heading',
      passed: true,
      now: new Date('2026-12-05T09:00:00+07:00'),
      timeZone: TZ,
    });
    expect(queue[0]?.nextReviewDate).toBe('2026-12-12');

    // Retry resets back to +1 day (Dec 13)
    queue = recordReviewOutcome(queue, {
      concept: 'html.heading',
      passed: false,
      now: new Date('2026-12-12T09:00:00+07:00'),
      timeZone: TZ,
    });
    expect(queue[0]?.intervalIndex).toBe(0);
    expect(queue[0]?.nextReviewDate).toBe('2026-12-13');
  });
});
