import type { ChallengeType } from '@/lib/content/schema';

export const DEFAULT_NORMAL_XP = 10;
export const DEFAULT_NORMAL_COINS = 5;
export const DEFAULT_BOSS_XP = 50;
export const DEFAULT_BOSS_COINS = 20;
export const NO_HINT_BONUS_XP = 5;
export const FIRST_TRY_BONUS_XP = 5;
export const REVIEW_XP = 10;
export const REVIEW_COINS = 5;
export const STARTING_GUEST_COINS = 20;

export interface LessonRewardInput {
  lessonType: ChallengeType;
  baseXp?: number;
  baseCoins?: number;
  attempts: number;
  hintsUsed: number;
  alreadyCompleted: boolean;
}

export interface LessonRewardResult {
  xp: number;
  coins: number;
  stars: 1 | 2 | 3;
  breakdown: {
    baseXp: number;
    noHintBonus: number;
    firstTryBonus: number;
  };
}

export function calculateStars(attempts: number, hintsUsed: number): 1 | 2 | 3 {
  if (hintsUsed === 0 && attempts <= 1) return 3;
  if (hintsUsed <= 1 && attempts <= 3) return 2;
  return 1;
}

export function calculateLessonReward(input: LessonRewardInput): LessonRewardResult {
  const stars = calculateStars(input.attempts, input.hintsUsed);

  if (input.alreadyCompleted) {
    return {
      xp: 0,
      coins: 0,
      stars,
      breakdown: {
        baseXp: 0,
        noHintBonus: 0,
        firstTryBonus: 0,
      },
    };
  }

  const isBoss = input.lessonType === 'boss';
  const baseXp = isBoss
    ? Math.max(DEFAULT_BOSS_XP, input.baseXp ?? DEFAULT_BOSS_XP)
    : (input.baseXp ?? DEFAULT_NORMAL_XP);
  const coins = isBoss
    ? Math.max(DEFAULT_BOSS_COINS, input.baseCoins ?? DEFAULT_BOSS_COINS)
    : (input.baseCoins ?? DEFAULT_NORMAL_COINS);

  const noHintBonus = input.hintsUsed === 0 ? NO_HINT_BONUS_XP : 0;
  const firstTryBonus = input.attempts <= 1 ? FIRST_TRY_BONUS_XP : 0;

  return {
    xp: baseXp + noHintBonus + firstTryBonus,
    coins,
    stars,
    breakdown: {
      baseXp,
      noHintBonus,
      firstTryBonus,
    },
  };
}
