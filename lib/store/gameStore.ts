'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Lesson } from '@/lib/content/schema';
import {
  evaluateNewlyEarnedBadges,
  type BadgeDefinition,
  type BadgeEvaluationContext,
} from '@/lib/game/badges';
import {
  calculateLessonReward,
  REVIEW_COINS,
  REVIEW_XP,
  STARTING_GUEST_COINS,
  type LessonRewardResult,
} from '@/lib/game/rewards';
import {
  recordReviewOutcome,
  scheduleConceptReview,
  type ReviewItem,
} from '@/lib/game/spacedRepetition';
import {
  canBuyStreakFreeze,
  STREAK_FREEZE_COST,
  updateStreakOnActivity,
  type StreakState,
  type StreakUpdateResult,
} from '@/lib/game/streak';
import type { NotificationPrefs, UserSnapshot } from '@/lib/server/gameRepository';

export type LearningGoal = 'build-shop' | 'career-switch' | 'fun-hobby';
export type CodingExperience = 'none' | 'little' | 'some';
export type DifficultyVote = 'easy' | 'just-right' | 'hard';
export type SyncStatus = 'idle' | 'syncing' | 'offline_queued' | 'synced';

export interface AuthenticatedUserSummary {
  id: string;
  email: string;
  displayName: string;
}

export const CLIENT_DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: false,
  channel: 'email',
  time: '19:00',
  maxPerDay: 1,
};

export interface GuestProfile {
  avatarId: string;
  goal: LearningGoal | null;
  dailyMinutes: number;
  experience: CodingExperience | null;
  onboardingCompleted: boolean;
}

export interface LessonProgressRecord {
  status: 'in_progress' | 'completed';
  attempts: number;
  hintsUsed: number;
  stars: 0 | 1 | 2 | 3;
  completedAt: string | null;
}

export interface BossProjectRecord {
  lessonId: string;
  world: number;
  title: string;
  files: Record<string, string>;
  updatedAt: string;
}

export interface LessonFeedbackRecord {
  difficulty?: DifficultyVote;
  reportedIssue?: string;
  updatedAt: string;
}

export interface CompleteLessonPayload {
  lesson: Lesson;
  allLessons: Lesson[];
  attempts: number;
  hintsUsed: number;
  codeFiles?: Record<string, string>;
  now?: Date;
}

export interface CompleteLessonOutcome {
  reward: LessonRewardResult;
  streakUpdate: StreakUpdateResult;
  newlyEarnedBadges: BadgeDefinition[];
  previousXp: number;
  nextXp: number;
  milestoneCoins: number;
  isFirstCompletion: boolean;
}

interface GameStoreState {
  hasHydrated: boolean;
  authUser: AuthenticatedUserSummary | null;
  mergedForUserId: string | null;
  syncStatus: SyncStatus;
  notificationPrefs: NotificationPrefs;
  leaderboardOptOut: boolean;
  signupPromptDismissed: boolean;
  xp: number;
  coins: number;
  streak: StreakState;
  timezone: string;
  profile: GuestProfile;
  lessonProgress: Record<string, LessonProgressRecord>;
  earnedBadges: string[];
  pendingBadgeToasts: string[];
  reviewQueue: ReviewItem[];
  completedReviewsCount: number;
  bossProjects: Record<string, BossProjectRecord>;
  lessonFeedbacks: Record<string, LessonFeedbackRecord>;
  soundEnabled: boolean;

  setHasHydrated: (value: boolean) => void;
  setSyncStatus: (status: SyncStatus) => void;
  hydrateFromServerSnapshot: (snapshot: UserSnapshot) => void;
  clearAuthUser: () => void;
  markMergedForUser: (userId: string) => void;
  dismissSignupPrompt: () => void;
  updateAccountSettingsLocal: (patch: {
    displayName?: string;
    avatarId?: string;
    goal?: LearningGoal | null;
    dailyMinutes?: number;
    experience?: CodingExperience | null;
    notificationPrefs?: NotificationPrefs;
    leaderboardOptOut?: boolean;
  }) => void;
  recordAttempt: (lessonId: string) => void;
  spendCoins: (amount: number) => boolean;
  completeLesson: (payload: CompleteLessonPayload) => CompleteLessonOutcome;
  buyStreakFreeze: () => boolean;
  completeReview: (concept: string, passed: boolean, now?: Date) => { xp: number; coins: number };
  saveOnboarding: (input: {
    goal: LearningGoal | null;
    dailyMinutes: number;
    experience: CodingExperience | null;
    avatarId: string;
  }) => void;
  skipOnboarding: () => void;
  submitLessonDifficulty: (lessonId: string, difficulty: DifficultyVote) => void;
  reportLessonIssue: (lessonId: string, note: string) => void;
  toggleSound: () => void;
  dismissBadgeToast: (badgeId: string) => void;
  resetGuestProgress: () => void;
}

function detectBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Bangkok';
  } catch {
    return 'Asia/Bangkok';
  }
}

function createInitialState() {
  return {
    authUser: null as AuthenticatedUserSummary | null,
    mergedForUserId: null as string | null,
    syncStatus: 'idle' as SyncStatus,
    notificationPrefs: { ...CLIENT_DEFAULT_NOTIFICATION_PREFS },
    leaderboardOptOut: false,
    signupPromptDismissed: false,
    xp: 0,
    coins: STARTING_GUEST_COINS,
    streak: {
      current: 0,
      longest: 0,
      lastActiveDate: null,
      freezes: 0,
      claimedMilestones: [] as number[],
    },
    timezone: detectBrowserTimeZone(),
    profile: {
      avatarId: 'builder-cat',
      goal: null as LearningGoal | null,
      dailyMinutes: 10,
      experience: null as CodingExperience | null,
      onboardingCompleted: false,
    },
    lessonProgress: {} as Record<string, LessonProgressRecord>,
    earnedBadges: [] as string[],
    pendingBadgeToasts: [] as string[],
    reviewQueue: [] as ReviewItem[],
    completedReviewsCount: 0,
    bossProjects: {} as Record<string, BossProjectRecord>,
    lessonFeedbacks: {} as Record<string, LessonFeedbackRecord>,
    soundEnabled: true,
  };
}

function buildBadgeContext(
  allLessons: Lesson[],
  lessonProgress: Record<string, LessonProgressRecord>,
  streak: StreakState,
  completedReviewsCount: number,
): BadgeEvaluationContext {
  const completedIds = new Set(
    Object.entries(lessonProgress)
      .filter(([, rec]) => rec.status === 'completed')
      .map(([id]) => id),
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
      const rec = lessonProgress[l.id];
      return rec?.status === 'completed' && rec.hintsUsed === 0;
    });
    if (allCompletedNoHint) {
      completedWorldsWithoutHint.push(world);
    }
  }

  return {
    completedLessonCount: completedIds.size,
    completedBughuntCount,
    currentStreak: streak.current,
    longestStreak: streak.longest,
    completedWorldsWithoutHint,
    completedBossWorlds: [...completedBossWorlds],
    completedReviewsCount,
  };
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      ...createInitialState(),

      setHasHydrated: (value) => set({ hasHydrated: value }),

      setSyncStatus: (status) => set({ syncStatus: status }),

      hydrateFromServerSnapshot: (snapshot) => {
        set((state) => {
          const nextProgress: Record<string, LessonProgressRecord> = {};
          for (const [lessonId, rec] of Object.entries(snapshot.progress)) {
            nextProgress[lessonId] = {
              status: rec.status,
              attempts: rec.attempts,
              hintsUsed: rec.hintsUsed,
              stars: rec.stars,
              completedAt: rec.completedAt,
            };
          }

          const nextBossProjects: Record<string, BossProjectRecord> = { ...state.bossProjects };
          for (const [lessonId, proj] of Object.entries(snapshot.projects)) {
            const worldNum = Number(proj.worldId.replace('world-', '')) || 0;
            nextBossProjects[lessonId] = {
              lessonId: proj.lessonId,
              world: worldNum,
              title: proj.title,
              files: proj.files,
              updatedAt: proj.updatedAt,
            };
          }

          const goal =
            snapshot.user.goal === 'build-shop' ||
            snapshot.user.goal === 'career-switch' ||
            snapshot.user.goal === 'fun-hobby'
              ? snapshot.user.goal
              : null;

          const experience =
            snapshot.user.experience === 'none' ||
            snapshot.user.experience === 'little' ||
            snapshot.user.experience === 'some'
              ? snapshot.user.experience
              : null;

          return {
            authUser: {
              id: snapshot.user.id,
              email: snapshot.user.email,
              displayName: snapshot.user.displayName,
            },
            xp: snapshot.user.xp,
            coins: snapshot.user.coins,
            timezone: snapshot.user.timezone || state.timezone,
            notificationPrefs: snapshot.user.notificationPrefs,
            leaderboardOptOut: snapshot.user.leaderboardOptOut,
            streak: {
              current: snapshot.streak.current,
              longest: snapshot.streak.longest,
              lastActiveDate: snapshot.streak.lastActiveDate,
              freezes: snapshot.streak.freezes,
              claimedMilestones: snapshot.streak.milestonesClaimed,
            },
            profile: {
              avatarId: snapshot.user.avatar || state.profile.avatarId,
              goal,
              dailyMinutes: snapshot.user.dailyMinutes || 10,
              experience,
              onboardingCompleted: snapshot.user.onboardingCompleted,
            },
            lessonProgress: nextProgress,
            earnedBadges: snapshot.earnedBadges,
            bossProjects: nextBossProjects,
          };
        });
      },

      clearAuthUser: () => set({ authUser: null, syncStatus: 'idle' }),

      markMergedForUser: (userId) => set({ mergedForUserId: userId }),

      dismissSignupPrompt: () => set({ signupPromptDismissed: true }),

      updateAccountSettingsLocal: (patch) => {
        set((state) => ({
          authUser:
            state.authUser && patch.displayName
              ? { ...state.authUser, displayName: patch.displayName }
              : state.authUser,
          notificationPrefs: patch.notificationPrefs ?? state.notificationPrefs,
          leaderboardOptOut:
            patch.leaderboardOptOut !== undefined
              ? patch.leaderboardOptOut
              : state.leaderboardOptOut,
          profile: {
            ...state.profile,
            avatarId: patch.avatarId ?? state.profile.avatarId,
            goal: patch.goal !== undefined ? patch.goal : state.profile.goal,
            dailyMinutes: patch.dailyMinutes ?? state.profile.dailyMinutes,
            experience:
              patch.experience !== undefined ? patch.experience : state.profile.experience,
          },
        }));
      },

      recordAttempt: (lessonId) => {
        set((state) => {
          const existing = state.lessonProgress[lessonId];
          return {
            lessonProgress: {
              ...state.lessonProgress,
              [lessonId]: {
                status: existing?.status ?? 'in_progress',
                attempts: (existing?.attempts ?? 0) + 1,
                hintsUsed: existing?.hintsUsed ?? 0,
                stars: existing?.stars ?? 0,
                completedAt: existing?.completedAt ?? null,
              },
            },
          };
        });
      },

      spendCoins: (amount) => {
        if (amount <= 0) return true;
        const current = get().coins;
        if (current < amount) return false;
        set({ coins: current - amount });
        return true;
      },

      completeLesson: ({
        lesson,
        allLessons,
        attempts,
        hintsUsed,
        codeFiles,
        now = new Date(),
      }) => {
        const state = get();
        const existing = state.lessonProgress[lesson.id];
        const alreadyCompleted = existing?.status === 'completed';

        const reward = calculateLessonReward({
          lessonType: lesson.type,
          baseXp: lesson.rewards.xp,
          baseCoins: lesson.rewards.coins,
          attempts,
          hintsUsed,
          alreadyCompleted,
        });

        const streakUpdate = updateStreakOnActivity(state.streak, now, state.timezone);
        const milestoneCoins = streakUpdate.milestoneReached?.bonusCoins ?? 0;

        const nextProgressRecord: LessonProgressRecord = {
          status: 'completed',
          attempts: Math.max(existing?.attempts ?? 0, attempts),
          hintsUsed: alreadyCompleted
            ? Math.min(existing?.hintsUsed ?? hintsUsed, hintsUsed)
            : hintsUsed,
          stars: Math.max(existing?.stars ?? 0, reward.stars) as 0 | 1 | 2 | 3,
          completedAt: existing?.completedAt ?? now.toISOString(),
        };

        const nextLessonProgress: Record<string, LessonProgressRecord> = {
          ...state.lessonProgress,
          [lesson.id]: nextProgressRecord,
        };

        let nextReviewQueue = state.reviewQueue;
        if (attempts > 1 || hintsUsed > 0) {
          for (const concept of lesson.concepts) {
            nextReviewQueue = scheduleConceptReview(nextReviewQueue, {
              concept,
              lessonId: lesson.id,
              now,
              timeZone: state.timezone,
            });
          }
        }

        const nextBossProjects = { ...state.bossProjects };
        if (lesson.type === 'boss' && codeFiles) {
          nextBossProjects[lesson.id] = {
            lessonId: lesson.id,
            world: lesson.world,
            title: lesson.title,
            files: codeFiles,
            updatedAt: now.toISOString(),
          };
        }

        const badgeCtx = buildBadgeContext(
          allLessons,
          nextLessonProgress,
          streakUpdate.next,
          state.completedReviewsCount,
        );
        const newlyEarnedBadges = evaluateNewlyEarnedBadges(badgeCtx, state.earnedBadges);
        const newlyEarnedIds = newlyEarnedBadges.map((b) => b.id);

        const previousXp = state.xp;
        const nextXp = state.xp + reward.xp;

        set({
          xp: nextXp,
          coins: state.coins + reward.coins + milestoneCoins,
          streak: streakUpdate.next,
          lessonProgress: nextLessonProgress,
          reviewQueue: nextReviewQueue,
          bossProjects: nextBossProjects,
          earnedBadges: [...state.earnedBadges, ...newlyEarnedIds],
          pendingBadgeToasts: [...state.pendingBadgeToasts, ...newlyEarnedIds],
        });

        return {
          reward,
          streakUpdate,
          newlyEarnedBadges,
          previousXp,
          nextXp,
          milestoneCoins,
          isFirstCompletion: !alreadyCompleted,
        };
      },

      buyStreakFreeze: () => {
        const state = get();
        if (!canBuyStreakFreeze(state.streak.freezes, state.coins)) {
          return false;
        }
        set({
          coins: state.coins - STREAK_FREEZE_COST,
          streak: {
            ...state.streak,
            freezes: state.streak.freezes + 1,
          },
        });
        return true;
      },

      completeReview: (concept, passed, now = new Date()) => {
        const state = get();
        const nextQueue = recordReviewOutcome(state.reviewQueue, {
          concept,
          passed,
          now,
          timeZone: state.timezone,
        });

        const earnedXp = passed ? REVIEW_XP : 0;
        const earnedCoins = passed ? REVIEW_COINS : 0;
        const nextReviewsCount = state.completedReviewsCount + (passed ? 1 : 0);

        const streakUpdate = passed
          ? updateStreakOnActivity(state.streak, now, state.timezone)
          : { next: state.streak, milestoneReached: null };

        const newlyEarnedBadges = evaluateNewlyEarnedBadges(
          {
            completedLessonCount: Object.values(state.lessonProgress).filter(
              (p) => p.status === 'completed',
            ).length,
            completedBughuntCount: 0,
            currentStreak: streakUpdate.next.current,
            longestStreak: streakUpdate.next.longest,
            completedWorldsWithoutHint: [],
            completedBossWorlds: [],
            completedReviewsCount: nextReviewsCount,
          },
          state.earnedBadges,
        );
        const newlyEarnedIds = newlyEarnedBadges.map((b) => b.id);

        set({
          xp: state.xp + earnedXp,
          coins: state.coins + earnedCoins + (streakUpdate.milestoneReached?.bonusCoins ?? 0),
          streak: streakUpdate.next,
          reviewQueue: nextQueue,
          completedReviewsCount: nextReviewsCount,
          earnedBadges: [...state.earnedBadges, ...newlyEarnedIds],
          pendingBadgeToasts: [...state.pendingBadgeToasts, ...newlyEarnedIds],
        });

        return { xp: earnedXp, coins: earnedCoins };
      },

      saveOnboarding: ({ goal, dailyMinutes, experience, avatarId }) => {
        set((state) => ({
          profile: {
            ...state.profile,
            goal,
            dailyMinutes,
            experience,
            avatarId,
            onboardingCompleted: true,
          },
        }));
      },

      skipOnboarding: () => {
        set((state) => ({
          profile: {
            ...state.profile,
            onboardingCompleted: true,
          },
        }));
      },

      submitLessonDifficulty: (lessonId, difficulty) => {
        set((state) => ({
          lessonFeedbacks: {
            ...state.lessonFeedbacks,
            [lessonId]: {
              ...state.lessonFeedbacks[lessonId],
              difficulty,
              updatedAt: new Date().toISOString(),
            },
          },
        }));
      },

      reportLessonIssue: (lessonId, note) => {
        set((state) => ({
          lessonFeedbacks: {
            ...state.lessonFeedbacks,
            [lessonId]: {
              ...state.lessonFeedbacks[lessonId],
              reportedIssue: note,
              updatedAt: new Date().toISOString(),
            },
          },
        }));
      },

      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

      dismissBadgeToast: (badgeId) =>
        set((state) => ({
          pendingBadgeToasts: state.pendingBadgeToasts.filter((id) => id !== badgeId),
        })),

      resetGuestProgress: () => set({ ...createInitialState(), hasHydrated: true }),
    }),
    {
      name: 'codekub-guest-game-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        mergedForUserId: state.mergedForUserId,
        notificationPrefs: state.notificationPrefs,
        leaderboardOptOut: state.leaderboardOptOut,
        signupPromptDismissed: state.signupPromptDismissed,
        xp: state.xp,
        coins: state.coins,
        streak: state.streak,
        timezone: state.timezone,
        profile: state.profile,
        lessonProgress: state.lessonProgress,
        earnedBadges: state.earnedBadges,
        reviewQueue: state.reviewQueue,
        completedReviewsCount: state.completedReviewsCount,
        bossProjects: state.bossProjects,
        lessonFeedbacks: state.lessonFeedbacks,
        soundEnabled: state.soundEnabled,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
