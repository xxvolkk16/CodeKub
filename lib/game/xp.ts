/**
 * Cumulative XP required to reach level `n`:
 * XP(n) = 50 * n * (n - 1)
 * Lv1 = 0, Lv2 = 100, Lv3 = 300, Lv4 = 600, Lv5 = 1,000
 */
export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 50 * safeLevel * (safeLevel - 1);
}

export function getLevelFromXp(totalXp: number): number {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * safeXp) / 50)) / 2));

  while (xpRequiredForLevel(level + 1) <= safeXp) {
    level += 1;
  }
  while (level > 1 && xpRequiredForLevel(level) > safeXp) {
    level -= 1;
  }

  return level;
}

export interface LevelProgress {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  percent: number;
}

export function getLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = getLevelFromXp(safeXp);
  const currentLevelXp = xpRequiredForLevel(level);
  const nextLevelXp = xpRequiredForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const xpIntoLevel = safeXp - currentLevelXp;
  const xpNeededForNext = Math.max(0, nextLevelXp - safeXp);
  const percent = Math.min(100, Math.max(0, Math.round((xpIntoLevel / span) * 100)));

  return {
    level,
    totalXp: safeXp,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpNeededForNext,
    percent,
  };
}
