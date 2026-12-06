import { z } from 'zod';
import { getAllLessons, getLessonById } from '@/lib/content/loader';
import type { Lesson } from '@/lib/content/schema';
import {
  evaluateNewlyEarnedBadges,
  type BadgeDefinition,
  type BadgeEvaluationContext,
} from '@/lib/game/badges';
import { calculateLessonReward, type LessonRewardResult } from '@/lib/game/rewards';
import { updateStreakOnActivity, type StreakUpdateResult } from '@/lib/game/streak';
import { getLevelFromXp } from '@/lib/game/xp';
import {
  DEFAULT_NOTIFICATION_PREFS,
  getGameRepository,
  type GameRepository,
  type LeaderboardRow,
  type NotificationPrefs,
  type StoredLessonProgress,
  type UserSnapshot,
} from '@/lib/server/gameRepository';
import {
  evaluateBlocksOrder,
  evaluateFillAnswers,
  evaluateQuizAnswer,
} from '@/lib/testing/evaluate';

export const HINT_COSTS: Record<1 | 2 | 3, number> = {
  1: 0,
  2: 5,
  3: 15,
};

export const attemptPayloadSchema = z.object({
  code: z.record(z.string(), z.string()).optional(),
  passed: z.boolean().optional(),
  hintsUsed: z.number().int().min(0).max(3).optional(),
});

export const completePayloadSchema = z.object({
  attempts: z.number().int().min(1).max(999).default(1),
  hintsUsed: z.number().int().min(0).max(3).default(0),
  code: z.record(z.string(), z.string()).optional(),
  // Optional non-code verification fields (server-side anti-cheat per 04-TECH-ARCHITECTURE)
  selectedOptionId: z.string().optional(),
  blocksOrder: z.array(z.string()).optional(),
  fillAnswers: z.record(z.string(), z.string()).optional(),
});

export const guestMergePayloadSchema = z.object({
  lessonProgress: z
    .record(
      z.string(),
      z.object({
        status: z.enum(['in_progress', 'completed']),
        attempts: z.number().int().min(0).max(999).default(1),
        hintsUsed: z.number().int().min(0).max(3).default(0),
        stars: z.number().int().min(0).max(3).default(0),
        completedAt: z.string().nullable().optional(),
      }),
    )
    .default({}),
  profile: z
    .object({
      avatarId: z.string().max(40).optional(),
      goal: z.enum(['build-shop', 'career-switch', 'fun-hobby']).nullable().optional(),
      dailyMinutes: z.number().int().min(5).max(120).optional(),
      experience: z.enum(['none', 'little', 'some']).nullable().optional(),
      onboardingCompleted: z.boolean().optional(),
    })
    .optional(),
  streak: z
    .object({
      current: z.number().int().min(0).max(3650).default(0),
      longest: z.number().int().min(0).max(3650).default(0),
      lastActiveDate: z.string().nullable().default(null),
      freezes: z.number().int().min(0).max(2).default(0),
      milestonesClaimed: z.array(z.number().int()).default([]),
    })
    .optional(),
  timezone: z.string().max(80).optional(),
  bossProjects: z
    .record(
      z.string(),
      z.object({
        lessonId: z.string(),
        world: z.number().int().min(0).max(20),
        title: z.string().max(120),
        files: z.record(z.string(), z.string()),
      }),
    )
    .optional(),
});

export const profilePatchSchema = z.object({
  displayName: z.string().trim().min(1).max(60).optional(),
  avatar: z.string().trim().min(1).max(40).optional(),
  goal: z.enum(['build-shop', 'career-switch', 'fun-hobby']).nullable().optional(),
  dailyMinutes: z.number().int().min(5).max(120).optional(),
  experience: z.enum(['none', 'little', 'some']).nullable().optional(),
  onboardingCompleted: z.boolean().optional(),
  timezone: z.string().trim().min(1).max(80).optional(),
  leaderboardOptOut: z.boolean().optional(),
  notificationPrefs: z
    .object({
      enabled: z.boolean(),
      channel: z.enum(['web', 'email', 'line']),
      time: z.string().regex(/^\d{2}:\d{2}$/),
      maxPerDay: z.number().int().min(1).max(3),
    })
    .optional(),
});

export interface ServerCompleteResult {
  alreadyClaimed: boolean;
  reward: LessonRewardResult;
  streakUpdate: StreakUpdateResult;
  newlyEarnedBadges: BadgeDefinition[];
  milestoneCoins: number;
  snapshot: UserSnapshot;
}

export interface ServerHintResult {
  ok: boolean;
  reason?: 'insufficient_coins' | 'lesson_not_found' | 'user_not_found';
  level: 1 | 2 | 3;
  cost: number;
  coinsRemaining: number;
  alreadyUnlocked: boolean;
  hintText?: string;
  solution?: Record<string, string>;
  solutionExplanation?: Lesson['solutionExplanation'];
}

export interface ServerMergeResult {
  mergedLessons: number;
  xpAwarded: number;
  coinsAwarded: number;
  snapshot: UserSnapshot;
}

function buildBadgeContext(snapshot: UserSnapshot, allLessons: Lesson[]): BadgeEvaluationContext {
  const completedIds = new Set(
    Object.values(snapshot.progress)
      .filter((p) => p.status === 'completed')
      .map((p) => p.lessonId),
  );

  let completedBughuntCount = 0;
  const completedBossWorlds = new Set<number>();
  const lessonsByWorld = new Map<number, Lesson[]>();

  for (const lesson of allLessons) {
    const list = lessonsByWorld.get(lesson.world) ?? [];
    list.push(lesson);
    lessonsByWorld.set(lesson.world, list);

    if (completedIds.has(lesson.id)) {
      if (lesson.type === 'bughunt') {
        completedBughuntCount += 1;
      }
      if (lesson.type === 'boss') {
        completedBossWorlds.add(lesson.world);
      }
    }
  }

  const completedWorldsWithoutHint: number[] = [];
  for (const [world, worldLessons] of lessonsByWorld.entries()) {
    if (worldLessons.length === 0) continue;
    const allCompletedNoHint = worldLessons.every((l) => {
      const rec = snapshot.progress[l.id];
      return rec?.status === 'completed' && rec.hintsUsed === 0;
    });
    if (allCompletedNoHint) {
      completedWorldsWithoutHint.push(world);
    }
  }

  return {
    completedLessonCount: completedIds.size,
    completedBughuntCount,
    currentStreak: snapshot.streak.current,
    longestStreak: snapshot.streak.longest,
    completedWorldsWithoutHint,
    completedBossWorlds: [...completedBossWorlds],
    completedReviewsCount: 0,
  };
}

function verifyNonCodeSubmission(
  lesson: Lesson,
  payload: z.infer<typeof completePayloadSchema>,
): boolean {
  if (lesson.type === 'quiz' || lesson.type === 'predict') {
    if (payload.selectedOptionId === undefined) return true; // backwards-compatible if already validated
    return evaluateQuizAnswer(lesson, payload.selectedOptionId).passed;
  }
  if (lesson.type === 'blocks') {
    if (payload.blocksOrder === undefined) return true;
    return evaluateBlocksOrder(lesson, payload.blocksOrder).passed;
  }
  if (lesson.type === 'fill') {
    if (payload.fillAnswers === undefined) return true;
    return evaluateFillAnswers(lesson, payload.fillAnswers).passed;
  }
  return true;
}

export async function recordLessonAttemptOnServer(
  userId: string,
  lessonId: string,
  payload: z.infer<typeof attemptPayloadSchema>,
  repo: GameRepository = getGameRepository(),
): Promise<StoredLessonProgress | null> {
  const lesson = getLessonById(lessonId);
  if (!lesson) return null;

  const snapshot = await repo.getUserSnapshot(userId);
  if (!snapshot) return null;

  const existing = snapshot.progress[lessonId];
  const nextRecord: StoredLessonProgress = {
    lessonId,
    status: existing?.status === 'completed' ? 'completed' : 'in_progress',
    attempts: (existing?.attempts ?? 0) + 1,
    hintsUsed: Math.max(existing?.hintsUsed ?? 0, payload.hintsUsed ?? 0),
    stars: existing?.stars ?? 0,
    lastCode: payload.code ?? existing?.lastCode ?? null,
    completedAt: existing?.completedAt ?? null,
  };

  return repo.upsertLessonProgress(userId, nextRecord);
}

/**
 * Server Authority lesson completion:
 * - Never trusts client XP/coin totals; computes rewards strictly from lessonId + hintsUsed + attempts.
 * - Enforces idempotency via XPEvent unique (userId, 'lesson', lessonId).
 */
export async function completeLessonOnServer(
  userId: string,
  lessonId: string,
  payload: z.infer<typeof completePayloadSchema>,
  options: { repo?: GameRepository; now?: Date } = {},
): Promise<
  ServerCompleteResult | { error: 'lesson_not_found' | 'user_not_found' | 'answer_invalid' }
> {
  const repo = options.repo ?? getGameRepository();
  const now = options.now ?? new Date();

  const lesson = getLessonById(lessonId);
  if (!lesson) return { error: 'lesson_not_found' };

  if (!verifyNonCodeSubmission(lesson, payload)) {
    return { error: 'answer_invalid' };
  }

  const snapshot = await repo.getUserSnapshot(userId);
  if (!snapshot) return { error: 'user_not_found' };

  const existingProgress = snapshot.progress[lessonId];
  const alreadyCompleted = existingProgress?.status === 'completed';

  // Server calculates rewards strictly from lesson definition + verified hints/attempts
  const hintsUsed = Math.max(existingProgress?.hintsUsed ?? 0, payload.hintsUsed);
  const attempts = Math.max(1, payload.attempts);
  const reward = calculateLessonReward({
    lessonType: lesson.type,
    baseXp: lesson.rewards.xp,
    baseCoins: lesson.rewards.coins,
    alreadyCompleted,
    hintsUsed,
    attempts,
  });

  // Idempotent XP ledger write: unique (userId, 'lesson', lessonId)
  const claimedNow = await repo.recordIdempotentXPEvent({
    userId,
    source: 'lesson',
    refId: lessonId,
    xp: reward.xp,
    coins: reward.coins,
  });

  const awardedXp = claimedNow ? reward.xp : 0;
  const awardedCoins = claimedNow ? reward.coins : 0;
  const effectiveReward: LessonRewardResult = claimedNow
    ? reward
    : {
        xp: 0,
        coins: 0,
        stars: reward.stars,
        breakdown: {
          baseXp: 0,
          noHintBonus: 0,
          firstTryBonus: 0,
        },
      };

  // Update streak in learner's timezone (NX-09)
  const streakUpdate = updateStreakOnActivity(
    {
      current: snapshot.streak.current,
      longest: snapshot.streak.longest,
      lastActiveDate: snapshot.streak.lastActiveDate,
      freezes: snapshot.streak.freezes,
      claimedMilestones: snapshot.streak.milestonesClaimed,
    },
    now,
    snapshot.user.timezone,
  );
  let milestoneCoins = 0;
  if (streakUpdate.milestoneReached) {
    const milestoneClaimed = await repo.recordIdempotentXPEvent({
      userId,
      source: 'streak_milestone',
      refId: `streak-${streakUpdate.milestoneReached.days}`,
      xp: 0,
      coins: streakUpdate.milestoneReached.bonusCoins,
    });
    if (milestoneClaimed) {
      milestoneCoins = streakUpdate.milestoneReached.bonusCoins;
    }
  }

  const nextStreak = await repo.upsertStreak(userId, {
    current: streakUpdate.next.current,
    longest: streakUpdate.next.longest,
    lastActiveDate: streakUpdate.next.lastActiveDate,
    freezes: streakUpdate.next.freezes,
    milestonesClaimed: streakUpdate.next.claimedMilestones,
  });

  // Upsert lesson progress keeping highest stars
  const bestStars = Math.max(existingProgress?.stars ?? 0, reward.stars) as 0 | 1 | 2 | 3;
  const savedProgress = await repo.upsertLessonProgress(userId, {
    lessonId,
    status: 'completed',
    attempts: Math.max(existingProgress?.attempts ?? 0, attempts),
    hintsUsed,
    stars: bestStars,
    lastCode: payload.code ?? existingProgress?.lastCode ?? null,
    completedAt: existingProgress?.completedAt ?? now.toISOString(),
  });

  // Save Boss capstone project files when applicable
  if (lesson.type === 'boss' && payload.code) {
    await repo.upsertProject(userId, {
      lessonId: lesson.id,
      worldId: `w${lesson.world}`,
      title: lesson.title,
      files: payload.code,
      updatedAt: now.toISOString(),
    });
  }

  const nextXp = snapshot.user.xp + awardedXp;
  const nextLevel = getLevelFromXp(nextXp);
  const nextCoins = snapshot.user.coins + awardedCoins + milestoneCoins;

  const updatedUser = await repo.updateUserFields(userId, {
    xp: nextXp,
    level: nextLevel,
    coins: nextCoins,
  });

  const intermediateSnapshot: UserSnapshot = {
    ...snapshot,
    user: updatedUser,
    streak: nextStreak,
    progress: {
      ...snapshot.progress,
      [lessonId]: savedProgress,
    },
  };

  const allLessons = getAllLessons();
  const badgeCtx = buildBadgeContext(intermediateSnapshot, allLessons);
  const newlyEarnedBadges = evaluateNewlyEarnedBadges(badgeCtx, snapshot.earnedBadges);
  if (newlyEarnedBadges.length > 0) {
    await repo.awardBadges(
      userId,
      newlyEarnedBadges.map((b) => b.id),
    );
  }

  const finalSnapshot = (await repo.getUserSnapshot(userId)) ?? {
    ...intermediateSnapshot,
    earnedBadges: [...new Set([...snapshot.earnedBadges, ...newlyEarnedBadges.map((b) => b.id)])],
  };

  return {
    alreadyClaimed: !claimedNow,
    reward: effectiveReward,
    streakUpdate,
    newlyEarnedBadges,
    milestoneCoins,
    snapshot: finalSnapshot,
  };
}

/**
 * Server-authoritative hint unlock:
 * - Level 1 is free; Level 2 costs 5 coins; Level 3 costs 15 coins (free if lesson already completed).
 * - Uses XPEvent ('hint_spend', `${lessonId}:L${level}`) so re-requesting the same hint never double-charges!
 */
export async function unlockHintOnServer(
  userId: string,
  lessonId: string,
  level: 1 | 2 | 3,
  repo: GameRepository = getGameRepository(),
): Promise<ServerHintResult> {
  const lesson = getLessonById(lessonId);
  if (!lesson) {
    return {
      ok: false,
      reason: 'lesson_not_found',
      level,
      cost: 0,
      coinsRemaining: 0,
      alreadyUnlocked: false,
    };
  }

  const snapshot = await repo.getUserSnapshot(userId);
  if (!snapshot) {
    return {
      ok: false,
      reason: 'user_not_found',
      level,
      cost: 0,
      coinsRemaining: 0,
      alreadyUnlocked: false,
    };
  }

  const progress = snapshot.progress[lessonId];
  const isAlreadyCompleted = progress?.status === 'completed';
  const refId = `${lessonId}:L${level}`;
  const alreadyCharged = await repo.hasXPEvent(userId, 'hint_spend', refId);
  const alreadyUnlocked = alreadyCharged || (progress?.hintsUsed ?? 0) >= level;
  const cost = alreadyUnlocked || (level === 3 && isAlreadyCompleted) ? 0 : HINT_COSTS[level];

  if (cost > 0 && snapshot.user.coins < cost) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      level,
      cost,
      coinsRemaining: snapshot.user.coins,
      alreadyUnlocked: false,
    };
  }

  let nextCoins = snapshot.user.coins;
  if (cost > 0) {
    const inserted = await repo.recordIdempotentXPEvent({
      userId,
      source: 'hint_spend',
      refId,
      xp: 0,
      coins: -cost,
    });
    if (inserted) {
      nextCoins = Math.max(0, snapshot.user.coins - cost);
      await repo.updateUserFields(userId, { coins: nextCoins });
    }
  }

  if (!isAlreadyCompleted && (progress?.hintsUsed ?? 0) < level) {
    await repo.upsertLessonProgress(userId, {
      lessonId,
      status: progress?.status ?? 'in_progress',
      attempts: progress?.attempts ?? 0,
      hintsUsed: level,
      stars: progress?.stars ?? 0,
      lastCode: progress?.lastCode ?? null,
      completedAt: progress?.completedAt ?? null,
    });
  }

  if (level === 1) {
    return {
      ok: true,
      level,
      cost,
      coinsRemaining: nextCoins,
      alreadyUnlocked,
      hintText: lesson.hints[0],
    };
  }
  if (level === 2) {
    return {
      ok: true,
      level,
      cost,
      coinsRemaining: nextCoins,
      alreadyUnlocked,
      hintText: lesson.hints[1],
    };
  }

  return {
    ok: true,
    level,
    cost,
    coinsRemaining: nextCoins,
    alreadyUnlocked,
    solution: lesson.solution,
    solutionExplanation: lesson.solutionExplanation,
  };
}

/**
 * Idempotent Guest-to-Account Merge:
 * - Recomputes every completed lesson reward on the server using XPEvent unique (userId, 'lesson', lessonId).
 * - Calling /api/guest/merge twice never duplicates XP/coins.
 * - Preserves onboarding profile, higher streak, boss projects, and earned badges.
 */
export async function mergeGuestProgressOnServer(
  userId: string,
  payload: z.infer<typeof guestMergePayloadSchema>,
  options: { repo?: GameRepository; now?: Date } = {},
): Promise<ServerMergeResult | { error: 'user_not_found' }> {
  const repo = options.repo ?? getGameRepository();
  const now = options.now ?? new Date();

  const initial = await repo.getUserSnapshot(userId);
  if (!initial) return { error: 'user_not_found' };

  const allLessons = getAllLessons();
  let mergedLessons = 0;
  let totalAwardedXp = 0;
  let totalAwardedCoins = 0;

  for (const [lessonId, guestRec] of Object.entries(payload.lessonProgress)) {
    const lesson = getLessonById(lessonId);
    if (!lesson) continue;

    const existing = initial.progress[lessonId];
    if (guestRec.status === 'completed') {
      const reward = calculateLessonReward({
        lessonType: lesson.type,
        baseXp: lesson.rewards.xp,
        baseCoins: lesson.rewards.coins,
        alreadyCompleted: false,
        hintsUsed: guestRec.hintsUsed,
        attempts: Math.max(1, guestRec.attempts),
      });

      const claimed = await repo.recordIdempotentXPEvent({
        userId,
        source: 'lesson',
        refId: lessonId,
        xp: reward.xp,
        coins: reward.coins,
      });

      if (claimed) {
        totalAwardedXp += reward.xp;
        totalAwardedCoins += reward.coins;
        mergedLessons += 1;
      }

      const bestStars = Math.max(existing?.stars ?? 0, reward.stars, guestRec.stars) as
        0 | 1 | 2 | 3;
      await repo.upsertLessonProgress(userId, {
        lessonId,
        status: 'completed',
        attempts: Math.max(existing?.attempts ?? 0, guestRec.attempts, 1),
        hintsUsed: Math.max(existing?.hintsUsed ?? 0, guestRec.hintsUsed),
        stars: bestStars,
        lastCode: existing?.lastCode ?? null,
        completedAt: existing?.completedAt ?? guestRec.completedAt ?? now.toISOString(),
      });
    } else if (!existing) {
      await repo.upsertLessonProgress(userId, {
        lessonId,
        status: 'in_progress',
        attempts: guestRec.attempts,
        hintsUsed: guestRec.hintsUsed,
        stars: 0,
        lastCode: null,
        completedAt: null,
      });
    }
  }

  // Merge boss projects
  if (payload.bossProjects) {
    for (const project of Object.values(payload.bossProjects)) {
      if (!getLessonById(project.lessonId)) continue;
      await repo.upsertProject(userId, {
        lessonId: project.lessonId,
        worldId: `w${project.world}`,
        title: project.title,
        files: project.files,
        updatedAt: now.toISOString(),
      });
    }
  }

  // Merge streak (keep higher active streak / freezes / claimed milestones)
  if (payload.streak) {
    const mergedMilestones = [
      ...new Set([...initial.streak.milestonesClaimed, ...payload.streak.milestonesClaimed]),
    ];
    await repo.upsertStreak(userId, {
      current: Math.max(initial.streak.current, payload.streak.current),
      longest: Math.max(initial.streak.longest, payload.streak.longest),
      lastActiveDate: payload.streak.lastActiveDate ?? initial.streak.lastActiveDate,
      freezes: Math.min(2, Math.max(initial.streak.freezes, payload.streak.freezes)),
      milestonesClaimed: mergedMilestones,
    });
  }

  // Merge XP/coins & onboarding profile
  const nextXp = initial.user.xp + totalAwardedXp;
  const nextLevel = getLevelFromXp(nextXp);
  const nextCoins = initial.user.coins + totalAwardedCoins;

  await repo.updateUserFields(userId, {
    xp: nextXp,
    level: nextLevel,
    coins: nextCoins,
    avatar: payload.profile?.avatarId ?? initial.user.avatar,
    goal: payload.profile?.goal ?? initial.user.goal,
    dailyMinutes: payload.profile?.dailyMinutes ?? initial.user.dailyMinutes,
    experience: payload.profile?.experience ?? initial.user.experience,
    onboardingCompleted:
      Boolean(payload.profile?.onboardingCompleted) || initial.user.onboardingCompleted,
    timezone: payload.timezone ?? initial.user.timezone,
  });

  // Re-evaluate badges after merge
  const afterMerge = await repo.getUserSnapshot(userId);
  if (afterMerge) {
    const badgeCtx = buildBadgeContext(afterMerge, allLessons);
    const newlyEarned = evaluateNewlyEarnedBadges(badgeCtx, afterMerge.earnedBadges);
    if (newlyEarned.length > 0) {
      await repo.awardBadges(
        userId,
        newlyEarned.map((b) => b.id),
      );
    }
  }

  const finalSnapshot = (await repo.getUserSnapshot(userId)) ?? initial;
  return {
    mergedLessons,
    xpAwarded: totalAwardedXp,
    coinsAwarded: totalAwardedCoins,
    snapshot: finalSnapshot,
  };
}

export async function updateUserProfileOnServer(
  userId: string,
  patch: z.infer<typeof profilePatchSchema>,
  repo: GameRepository = getGameRepository(),
): Promise<UserSnapshot | null> {
  const existing = await repo.getUserSnapshot(userId);
  if (!existing) return null;

  const notificationPrefs: NotificationPrefs | undefined = patch.notificationPrefs
    ? {
        ...DEFAULT_NOTIFICATION_PREFS,
        ...patch.notificationPrefs,
      }
    : undefined;

  await repo.updateUserFields(userId, {
    displayName: patch.displayName,
    avatar: patch.avatar,
    goal: patch.goal,
    dailyMinutes: patch.dailyMinutes,
    experience: patch.experience,
    onboardingCompleted: patch.onboardingCompleted,
    timezone: patch.timezone,
    leaderboardOptOut: patch.leaderboardOptOut,
    notificationPrefs,
  });

  return repo.getUserSnapshot(userId);
}

export async function getLeaderboardOnServer(
  limit: number = 10,
  repo: GameRepository = getGameRepository(),
): Promise<LeaderboardRow[]> {
  return repo.getWeeklyLeaderboard(limit);
}
