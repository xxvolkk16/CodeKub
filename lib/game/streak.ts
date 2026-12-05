export const MAX_STREAK_FREEZES = 2;
export const STREAK_FREEZE_COST = 50;
export const WELCOME_BACK_MIN_DAYS = 3;

export interface StreakMilestone {
  days: number;
  bonusCoins: number;
}

export const STREAK_MILESTONES: readonly StreakMilestone[] = [
  { days: 3, bonusCoins: 15 },
  { days: 7, bonusCoins: 30 },
  { days: 30, bonusCoins: 100 },
  { days: 100, bonusCoins: 300 },
] as const;

export interface StreakState {
  current: number;
  longest: number;
  lastActiveDate: string | null; // YYYY-MM-DD in user's local timezone
  freezes: number;
  claimedMilestones: number[];
}

export interface StreakUpdateResult {
  next: StreakState;
  changed: boolean;
  usedFreezes: number;
  streakReset: boolean;
  milestoneReached: StreakMilestone | null;
}

export function getLocalDateKey(date: Date, timeZone: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${year}-${month}-${day}`;
  } catch {
    const fallback = new Date(date.getTime());
    const y = fallback.getUTCFullYear();
    const m = String(fallback.getUTCMonth() + 1).padStart(2, '0');
    const d = String(fallback.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;

  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  const ny = utc.getUTCFullYear();
  const nm = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const nd = String(utc.getUTCDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function updateStreakOnActivity(
  state: StreakState,
  now: Date,
  timeZone: string,
): StreakUpdateResult {
  const todayKey = getLocalDateKey(now, timeZone);

  if (!state.lastActiveDate) {
    const next: StreakState = {
      ...state,
      current: 1,
      longest: Math.max(state.longest, 1),
      lastActiveDate: todayKey,
    };
    return {
      next,
      changed: true,
      usedFreezes: 0,
      streakReset: false,
      milestoneReached: null,
    };
  }

  const diffDays = daysBetweenDateKeys(state.lastActiveDate, todayKey);

  // Same calendar day (or clock moved backwards): keep streak as-is.
  if (diffDays <= 0) {
    return {
      next: state,
      changed: false,
      usedFreezes: 0,
      streakReset: false,
      milestoneReached: null,
    };
  }

  let nextCurrent = state.current;
  let nextFreezes = state.freezes;
  let usedFreezes = 0;
  let streakReset = false;

  if (diffDays === 1) {
    nextCurrent = state.current + 1;
  } else {
    const missedDays = diffDays - 1;
    if (state.freezes >= missedDays) {
      usedFreezes = missedDays;
      nextFreezes = state.freezes - missedDays;
      nextCurrent = state.current + 1;
    } else {
      nextCurrent = 1;
      streakReset = state.current > 0;
    }
  }

  const nextLongest = Math.max(state.longest, nextCurrent);
  const milestone =
    STREAK_MILESTONES.find(
      (m) => m.days === nextCurrent && !state.claimedMilestones.includes(m.days),
    ) ?? null;

  const nextClaimed = milestone
    ? [...state.claimedMilestones, milestone.days]
    : state.claimedMilestones;

  return {
    next: {
      current: nextCurrent,
      longest: nextLongest,
      lastActiveDate: todayKey,
      freezes: nextFreezes,
      claimedMilestones: nextClaimed,
    },
    changed: true,
    usedFreezes,
    streakReset,
    milestoneReached: milestone,
  };
}

export function canBuyStreakFreeze(freezes: number, coins: number): boolean {
  return freezes < MAX_STREAK_FREEZES && coins >= STREAK_FREEZE_COST;
}

export function shouldShowWelcomeBack(
  lastActiveDate: string | null,
  now: Date,
  timeZone: string,
): { show: boolean; daysAway: number } {
  if (!lastActiveDate) {
    return { show: false, daysAway: 0 };
  }
  const todayKey = getLocalDateKey(now, timeZone);
  const daysAway = Math.max(0, daysBetweenDateKeys(lastActiveDate, todayKey));
  return {
    show: daysAway >= WELCOME_BACK_MIN_DAYS,
    daysAway,
  };
}
