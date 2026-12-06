import { describe, expect, it } from 'vitest';
import { checkRateLimit, resetMemoryRateLimiter } from '@/lib/security/rateLimit';
import { MemoryGameRepository } from '@/lib/server/gameRepository';
import { mergeGuestProgressOnServer } from '@/lib/server/gameService';

describe('Guest -> Account Merge & Rate Limiting (Phase 3)', () => {
  it('merges guest lessons, onboarding profile, streak, and boss projects idempotently', async () => {
    const repo = new MemoryGameRepository();
    const user = await repo.ensureUserByEmail('guest-merge@codekub.dev', 'มือใหม่');

    const guestPayload = {
      lessonProgress: {
        'w0-l1': {
          status: 'completed' as const,
          attempts: 1,
          hintsUsed: 0,
          stars: 3,
          completedAt: '2026-12-06T08:00:00Z',
        },
        'w1-l13': {
          status: 'completed' as const,
          attempts: 2,
          hintsUsed: 0,
          stars: 2,
          completedAt: '2026-12-06T08:15:00Z',
        },
      },
      profile: {
        avatarId: 'space-fox',
        goal: 'build-shop' as const,
        dailyMinutes: 15,
        experience: 'none' as const,
        onboardingCompleted: true,
      },
      streak: {
        current: 2,
        longest: 2,
        lastActiveDate: '2026-12-06',
        freezes: 1,
        milestonesClaimed: [],
      },
      timezone: 'Asia/Bangkok',
      bossProjects: {
        'w1-l13': {
          lessonId: 'w1-l13',
          world: 1,
          title: 'ร้านขนมป้าแดง',
          files: { 'index.html': '<h1>ร้านขนมป้าแดง</h1>' },
        },
      },
    };

    const firstMerge = await mergeGuestProgressOnServer(user.id, guestPayload, { repo });
    expect('error' in firstMerge).toBe(false);
    if ('error' in firstMerge) return;

    expect(firstMerge.mergedLessons).toBe(2);
    expect(firstMerge.xpAwarded).toBeGreaterThan(0);
    expect(firstMerge.snapshot.user.avatar).toBe('space-fox');
    expect(firstMerge.snapshot.user.goal).toBe('build-shop');
    expect(firstMerge.snapshot.user.onboardingCompleted).toBe(true);
    expect(firstMerge.snapshot.streak.current).toBe(2);
    expect(firstMerge.snapshot.projects['w1-l13']?.files['index.html']).toBe(
      '<h1>ร้านขนมป้าแดง</h1>',
    );
    expect(firstMerge.snapshot.earnedBadges).toContain('first-code');
    expect(firstMerge.snapshot.earnedBadges).toContain('world-1-boss');

    const xpAfterFirstMerge = firstMerge.snapshot.user.xp;
    const coinsAfterFirstMerge = firstMerge.snapshot.user.coins;

    // Running merge a second time with the exact same payload MUST be idempotent (0 duplicate XP)
    const secondMerge = await mergeGuestProgressOnServer(user.id, guestPayload, { repo });
    expect('error' in secondMerge).toBe(false);
    if ('error' in secondMerge) return;

    expect(secondMerge.mergedLessons).toBe(0);
    expect(secondMerge.xpAwarded).toBe(0);
    expect(secondMerge.coinsAwarded).toBe(0);
    expect(secondMerge.snapshot.user.xp).toBe(xpAfterFirstMerge);
    expect(secondMerge.snapshot.user.coins).toBe(coinsAfterFirstMerge);
  });

  it('enforces sliding-window rate limits and resets cleanly', async () => {
    resetMemoryRateLimiter();
    const id = 'test-user-rate-limit';

    // 'merge' bucket allows 10 requests per 60s window
    for (let i = 0; i < 10; i += 1) {
      const res = await checkRateLimit('merge', id);
      expect(res.allowed).toBe(true);
    }

    const blocked = await checkRateLimit('merge', id);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    resetMemoryRateLimiter();
    const afterReset = await checkRateLimit('merge', id);
    expect(afterReset.allowed).toBe(true);
  });
});
