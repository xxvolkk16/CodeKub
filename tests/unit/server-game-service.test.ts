import { describe, expect, it } from 'vitest';
import { MemoryGameRepository } from '@/lib/server/gameRepository';
import {
  completeLessonOnServer,
  getLeaderboardOnServer,
  unlockHintOnServer,
  updateUserProfileOnServer,
} from '@/lib/server/gameService';

describe('Server Authority Game Service (Phase 3)', () => {
  it('computes lesson rewards on the server and enforces XPEvent idempotency', async () => {
    const repo = new MemoryGameRepository();
    const user = await repo.ensureUserByEmail('hero@codekub.dev', 'ฮีโร่โค้ด');
    const now = new Date('2026-12-06T10:00:00Z');

    // First completion of w0-l1 (code lesson: base 10 XP + 5 no-hint + 5 first-try = 20 XP, 5 coins)
    const first = await completeLessonOnServer(
      user.id,
      'w0-l1',
      { attempts: 1, hintsUsed: 0 },
      { repo, now },
    );

    expect('error' in first).toBe(false);
    if ('error' in first) return;

    expect(first.alreadyClaimed).toBe(false);
    expect(first.reward.xp).toBe(20);
    expect(first.reward.coins).toBe(5);
    expect(first.snapshot.user.xp).toBe(20);
    expect(first.snapshot.user.coins).toBe(25); // 20 starting + 5 earned
    expect(first.snapshot.progress['w0-l1']?.status).toBe('completed');
    expect(first.snapshot.streak.current).toBe(1);

    // Duplicate POST to complete the same lesson MUST NOT grant double XP or double coins
    const duplicate = await completeLessonOnServer(
      user.id,
      'w0-l1',
      { attempts: 1, hintsUsed: 0 },
      { repo, now },
    );

    expect('error' in duplicate).toBe(false);
    if ('error' in duplicate) return;

    expect(duplicate.alreadyClaimed).toBe(true);
    expect(duplicate.reward.xp).toBe(0);
    expect(duplicate.reward.coins).toBe(0);
    expect(duplicate.snapshot.user.xp).toBe(20);
    expect(duplicate.snapshot.user.coins).toBe(25);
  });

  it('rejects invalid non-code quiz submissions on the server', async () => {
    const repo = new MemoryGameRepository();
    const user = await repo.ensureUserByEmail('quiz@codekub.dev');

    // w0-l2 is a quiz lesson; passing a wrong option id should fail with answer_invalid
    const invalid = await completeLessonOnServer(
      user.id,
      'w0-l2',
      { attempts: 1, hintsUsed: 0, selectedOptionId: 'definitely-wrong-option' },
      { repo },
    );

    expect('error' in invalid).toBe(true);
    if ('error' in invalid) {
      expect(invalid.error).toBe('answer_invalid');
    }

    const snap = await repo.getUserSnapshot(user.id);
    expect(snap?.user.xp).toBe(0);
    expect(snap?.progress['w0-l2']).toBeUndefined();
  });

  it('deducts hint coins atomically once, refunds nothing on repeat, and rejects when insufficient', async () => {
    const repo = new MemoryGameRepository();
    const user = await repo.ensureUserByEmail('hints@codekub.dev');

    // Starting coins = 20. Level 1 is free
    const h1 = await unlockHintOnServer(user.id, 'w0-l1', 1, repo);
    expect(h1.ok).toBe(true);
    expect(h1.cost).toBe(0);
    expect(h1.coinsRemaining).toBe(20);

    // Level 2 costs 5 coins -> 15 remaining
    const h2 = await unlockHintOnServer(user.id, 'w0-l1', 2, repo);
    expect(h2.ok).toBe(true);
    expect(h2.cost).toBe(5);
    expect(h2.coinsRemaining).toBe(15);

    // Requesting Level 2 again is idempotent (0 extra cost)
    const h2Repeat = await unlockHintOnServer(user.id, 'w0-l1', 2, repo);
    expect(h2Repeat.ok).toBe(true);
    expect(h2Repeat.alreadyUnlocked).toBe(true);
    expect(h2Repeat.cost).toBe(0);
    expect(h2Repeat.coinsRemaining).toBe(15);

    // Level 3 costs 15 coins -> 0 remaining
    const h3 = await unlockHintOnServer(user.id, 'w0-l1', 3, repo);
    expect(h3.ok).toBe(true);
    expect(h3.cost).toBe(15);
    expect(h3.coinsRemaining).toBe(0);

    // On another lesson with 0 coins left, Level 2 must fail with insufficient_coins
    const blocked = await unlockHintOnServer(user.id, 'w1-l1', 2, repo);
    expect(blocked.ok).toBe(false);
    expect(blocked.reason).toBe('insufficient_coins');

    // On an already-completed lesson (review replay), ALL hint levels (2 & 3) MUST be 100% free (0 coins)
    await completeLessonOnServer(user.id, 'w0-l1', { attempts: 1, hintsUsed: 0 }, { repo });
    const afterComplete = await repo.getUserSnapshot(user.id);
    const coinsBeforeReplay = afterComplete!.user.coins;

    const replayL2 = await unlockHintOnServer(user.id, 'w0-l1', 2, repo);
    const replayL3 = await unlockHintOnServer(user.id, 'w0-l1', 3, repo);
    expect(replayL2.ok).toBe(true);
    expect(replayL2.cost).toBe(0);
    expect(replayL2.coinsRemaining).toBe(coinsBeforeReplay);
    expect(replayL3.ok).toBe(true);
    expect(replayL3.cost).toBe(0);
    expect(replayL3.coinsRemaining).toBe(coinsBeforeReplay);
  });

  it('respects leaderboard opt-out (NX-26) and updates notification prefs (FX-25)', async () => {
    const repo = new MemoryGameRepository();
    const alice = await repo.ensureUserByEmail('alice@codekub.dev', 'อลิซ');
    const bob = await repo.ensureUserByEmail('bob@codekub.dev', 'บ๊อบ');

    await completeLessonOnServer(alice.id, 'w0-l1', { attempts: 1, hintsUsed: 0 }, { repo });
    await completeLessonOnServer(bob.id, 'w0-l1', { attempts: 1, hintsUsed: 0 }, { repo });

    // Both appear initially
    const initialBoard = await getLeaderboardOnServer(10, repo);
    expect(initialBoard.map((r) => r.userId)).toContain(alice.id);
    expect(initialBoard.map((r) => r.userId)).toContain(bob.id);

    // Bob opts out + sets notification prefs
    const updated = await updateUserProfileOnServer(
      bob.id,
      {
        leaderboardOptOut: true,
        notificationPrefs: { enabled: true, channel: 'email', time: '20:30', maxPerDay: 1 },
      },
      repo,
    );
    expect(updated?.user.leaderboardOptOut).toBe(true);
    expect(updated?.user.notificationPrefs).toEqual({
      enabled: true,
      channel: 'email',
      time: '20:30',
      maxPerDay: 1,
    });

    const filteredBoard = await getLeaderboardOnServer(10, repo);
    expect(filteredBoard.map((r) => r.userId)).toContain(alice.id);
    expect(filteredBoard.map((r) => r.userId)).not.toContain(bob.id);
  });
});
