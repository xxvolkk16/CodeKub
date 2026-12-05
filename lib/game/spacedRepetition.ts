import { addDaysToDateKey, getLocalDateKey } from '@/lib/game/streak';

/**
 * Spaced Repetition intervals in days (FX-16): 1 → 3 → 7 → 14 days
 */
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14] as const;

export interface ReviewItem {
  concept: string;
  lessonId: string;
  intervalIndex: number; // 0..3
  nextReviewDate: string; // YYYY-MM-DD
  mastered: boolean;
}

export function scheduleConceptReview(
  queue: readonly ReviewItem[],
  params: {
    concept: string;
    lessonId: string;
    now: Date;
    timeZone: string;
  },
): ReviewItem[] {
  const todayKey = getLocalDateKey(params.now, params.timeZone);
  const nextReviewDate = addDaysToDateKey(todayKey, REVIEW_INTERVALS_DAYS[0]);

  const existingIndex = queue.findIndex((item) => item.concept === params.concept);
  const updatedItem: ReviewItem = {
    concept: params.concept,
    lessonId: params.lessonId,
    intervalIndex: 0,
    nextReviewDate,
    mastered: false,
  };

  if (existingIndex === -1) {
    return [...queue, updatedItem];
  }

  return queue.map((item, idx) => (idx === existingIndex ? updatedItem : item));
}

export function getDueReviews(
  queue: readonly ReviewItem[],
  now: Date,
  timeZone: string,
): ReviewItem[] {
  const todayKey = getLocalDateKey(now, timeZone);
  return queue.filter((item) => !item.mastered && item.nextReviewDate <= todayKey);
}

export function recordReviewOutcome(
  queue: readonly ReviewItem[],
  params: {
    concept: string;
    passed: boolean;
    now: Date;
    timeZone: string;
  },
): ReviewItem[] {
  const todayKey = getLocalDateKey(params.now, params.timeZone);

  return queue.map((item) => {
    if (item.concept !== params.concept) return item;

    if (!params.passed) {
      return {
        ...item,
        intervalIndex: 0,
        nextReviewDate: addDaysToDateKey(todayKey, REVIEW_INTERVALS_DAYS[0]),
        mastered: false,
      };
    }

    const nextIndex = item.intervalIndex + 1;
    if (nextIndex >= REVIEW_INTERVALS_DAYS.length) {
      return {
        ...item,
        intervalIndex: REVIEW_INTERVALS_DAYS.length - 1,
        mastered: true,
      };
    }

    const days = REVIEW_INTERVALS_DAYS[nextIndex] ?? 14;
    return {
      ...item,
      intervalIndex: nextIndex,
      nextReviewDate: addDaysToDateKey(todayKey, days),
      mastered: false,
    };
  });
}
