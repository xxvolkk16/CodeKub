export type BadgeCriteria =
  | { type: 'lessons_completed'; count: number }
  | { type: 'bughunt_completed'; count: number }
  | { type: 'streak_days'; days: number }
  | { type: 'world_no_hint'; world: number }
  | { type: 'boss_completed'; world: number }
  | { type: 'reviews_completed'; count: number };

export interface BadgeDefinition {
  id: string;
  icon: string;
  nameTh: string;
  descriptionTh: string;
  criteria: BadgeCriteria;
}

export const BADGE_DEFINITIONS: readonly BadgeDefinition[] = [
  {
    id: 'first-code',
    icon: '🏁',
    nameTh: 'First Code',
    descriptionTh: 'ผ่านภารกิจแรกในเมืองพิกเซลสำเร็จ',
    criteria: { type: 'lessons_completed', count: 1 },
  },
  {
    id: 'bug-squasher',
    icon: '🐛',
    nameTh: 'Bug Squasher',
    descriptionTh: 'ปราบบั๊กในด่าน Bug Hunt สำเร็จ',
    criteria: { type: 'bughunt_completed', count: 1 },
  },
  {
    id: 'streak-3',
    icon: '🔥',
    nameTh: 'เริ่มติดเครื่อง',
    descriptionTh: 'เรียนต่อเนื่องครบ 3 วัน',
    criteria: { type: 'streak_days', days: 3 },
  },
  {
    id: 'on-fire-7',
    icon: '🔥',
    nameTh: 'On Fire',
    descriptionTh: 'เรียนต่อเนื่องครบ 7 วัน',
    criteria: { type: 'streak_days', days: 7 },
  },
  {
    id: 'no-hint-world-1',
    icon: '🧠',
    nameTh: 'No Hint Hero',
    descriptionTh: 'ผ่านทุกด่านในโลก 1 โดยไม่ใช้คำใบ้',
    criteria: { type: 'world_no_hint', world: 1 },
  },
  {
    id: 'world-1-boss',
    icon: '🏆',
    nameTh: 'ผู้พิทักษ์ป้ายร้านป้าแดง',
    descriptionTh: 'ปราบเจ้าบั๊กไร้ป้าย ท้ายโลก 1 สำเร็จ',
    criteria: { type: 'boss_completed', world: 1 },
  },
  {
    id: 'world-2-boss',
    icon: '🎨',
    nameTh: 'เจ้าแฟชั่นย่านพิกเซล',
    descriptionTh: 'แปลงโฉมร้านป้าแดงและปราบ Boss โลก 2 สำเร็จ',
    criteria: { type: 'boss_completed', world: 2 },
  },
  {
    id: 'world-3-boss',
    icon: '⚡',
    nameTh: 'วิศวกรเครื่องคิดเงิน',
    descriptionTh: 'สร้างเครื่องคิดเงินร้านขนมและปราบ Boss โลก 3 สำเร็จ',
    criteria: { type: 'boss_completed', world: 3 },
  },
  {
    id: 'memory-keeper',
    icon: '🧩',
    nameTh: 'นักฝึกความจำ',
    descriptionTh: 'ทบทวนแนวคิดด้วย Spaced Repetition สำเร็จ',
    criteria: { type: 'reviews_completed', count: 1 },
  },
] as const;

export interface BadgeEvaluationContext {
  completedLessonCount: number;
  completedBughuntCount: number;
  currentStreak: number;
  longestStreak: number;
  completedWorldsWithoutHint: number[];
  completedBossWorlds: number[];
  completedReviewsCount: number;
}

export function matchesBadgeCriteria(
  criteria: BadgeCriteria,
  ctx: BadgeEvaluationContext,
): boolean {
  switch (criteria.type) {
    case 'lessons_completed':
      return ctx.completedLessonCount >= criteria.count;
    case 'bughunt_completed':
      return ctx.completedBughuntCount >= criteria.count;
    case 'streak_days':
      return Math.max(ctx.currentStreak, ctx.longestStreak) >= criteria.days;
    case 'world_no_hint':
      return ctx.completedWorldsWithoutHint.includes(criteria.world);
    case 'boss_completed':
      return ctx.completedBossWorlds.includes(criteria.world);
    case 'reviews_completed':
      return ctx.completedReviewsCount >= criteria.count;
  }
}

export function evaluateNewlyEarnedBadges(
  ctx: BadgeEvaluationContext,
  alreadyEarnedIds: readonly string[],
): BadgeDefinition[] {
  const earnedSet = new Set(alreadyEarnedIds);
  return BADGE_DEFINITIONS.filter(
    (badge) => !earnedSet.has(badge.id) && matchesBadgeCriteria(badge.criteria, ctx),
  );
}

export function getBadgeById(id: string): BadgeDefinition | undefined {
  return BADGE_DEFINITIONS.find((b) => b.id === id);
}
