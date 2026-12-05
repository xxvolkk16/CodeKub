'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Award, Brain, Crown, Lock, Play, Sparkles, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { BadgeToast } from '@/components/game/BadgeToast';
import { GameTopBar } from '@/components/game/GameTopBar';
import { ReviewModal } from '@/components/game/ReviewModal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Lesson } from '@/lib/content/schema';
import { BADGE_DEFINITIONS } from '@/lib/game/badges';
import { getWorldMeta } from '@/lib/game/level';
import { getDueReviews, type ReviewItem } from '@/lib/game/spacedRepetition';
import { shouldShowWelcomeBack } from '@/lib/game/streak';
import { useGameStore } from '@/lib/store/gameStore';
import { cn } from '@/lib/utils';

export interface WorldMapProps {
  lessons: Lesson[];
}

export function WorldMap({ lessons }: WorldMapProps) {
  const t = useTranslations('game.map');
  const lessonProgress = useGameStore((s) => s.lessonProgress);
  const earnedBadges = useGameStore((s) => s.earnedBadges);
  const reviewQueue = useGameStore((s) => s.reviewQueue);
  const streak = useGameStore((s) => s.streak);
  const timezone = useGameStore((s) => s.timezone);

  const [reviewOpen, setReviewOpen] = useState(false);

  const now = useMemo(() => new Date(), []);

  // Determine unlocked/current/completed status sequentially
  const lessonStatuses = useMemo(() => {
    const map = new Map<
      string,
      { state: 'locked' | 'current' | 'completed'; stars: 0 | 1 | 2 | 3 }
    >();
    let foundCurrent = false;

    for (const lesson of lessons) {
      const rec = lessonProgress[lesson.id];
      if (rec?.status === 'completed') {
        map.set(lesson.id, { state: 'completed', stars: rec.stars });
      } else if (!foundCurrent) {
        map.set(lesson.id, { state: 'current', stars: 0 });
        foundCurrent = true;
      } else {
        map.set(lesson.id, { state: 'locked', stars: 0 });
      }
    }

    return map;
  }, [lessons, lessonProgress]);

  const currentLesson = useMemo(
    () => lessons.find((l) => lessonStatuses.get(l.id)?.state === 'current') ?? lessons[0],
    [lessons, lessonStatuses],
  );

  const allCompleted = useMemo(
    () => lessons.every((l) => lessonStatuses.get(l.id)?.state === 'completed'),
    [lessons, lessonStatuses],
  );

  const worlds = useMemo(() => {
    const grouped = new Map<number, Lesson[]>();
    for (const lesson of lessons) {
      const list = grouped.get(lesson.world) ?? [];
      list.push(lesson);
      grouped.set(lesson.world, list);
    }
    return [...grouped.entries()].sort(([a], [b]) => a - b);
  }, [lessons]);

  const welcomeBack = useMemo(
    () => shouldShowWelcomeBack(streak.lastActiveDate, now, timezone),
    [streak.lastActiveDate, now, timezone],
  );

  const dueReviews = useMemo(
    () => getDueReviews(reviewQueue, now, timezone),
    [reviewQueue, now, timezone],
  );

  // Fallback 2-minute review items for Welcome-back flow (FX-04) using completed lessons
  const welcomeBackItems = useMemo<ReviewItem[]>(() => {
    if (dueReviews.length > 0) return dueReviews;
    return lessons
      .filter((l) => lessonProgress[l.id]?.status === 'completed')
      .slice(-3)
      .map((l) => ({
        concept: l.concepts[0] ?? l.id,
        lessonId: l.id,
        intervalIndex: 0,
        nextReviewDate: '2026-01-01',
        mastered: false,
      }));
  }, [dueReviews, lessons, lessonProgress]);

  const earnedSet = useMemo(() => new Set(earnedBadges), [earnedBadges]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <GameTopBar />
      <BadgeToast />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {/* Hero & Prominent Resume CTA (FX-05) */}
        <section className="flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border-2 border-border bg-surface p-6 shadow-sm sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('title')}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">{t('subtitle')}</p>
          </div>

          {currentLesson && (
            <Link
              href={`/lesson/${currentLesson.id}`}
              data-testid="map-continue-cta"
              className={cn(
                buttonVariants({ variant: 'game3d', size: 'lg' }),
                'w-full shrink-0 sm:w-auto',
              )}
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              <span>
                {allCompleted
                  ? t('allDoneCta')
                  : t('continueCta', {
                      world: currentLesson.world,
                      order: currentLesson.order,
                      title: currentLesson.title,
                    })}
              </span>
            </Link>
          )}
        </section>

        {/* Welcome-back Banner when away >= 3 days (FX-04) */}
        {welcomeBack.show && (
          <section
            data-testid="welcome-back-banner"
            className="flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border-2 border-warning bg-warning-soft p-5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <h2 className="text-base font-bold text-warning-ink">{t('welcomeBackTitle')}</h2>
              <p className="text-sm text-foreground">
                {t('welcomeBackMessage', { days: welcomeBack.daysAway })}
              </p>
            </div>
            {welcomeBackItems.length > 0 && (
              <Button
                variant="secondary"
                size="default"
                onClick={() => setReviewOpen(true)}
                className="shrink-0"
              >
                <Sparkles className="h-4 w-4 text-primary-ink" aria-hidden="true" />
                <span>{t('welcomeBackCta')}</span>
              </Button>
            )}
          </section>
        )}

        {/* Spaced Repetition Card (FX-16) */}
        <section className="flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border-2 border-border bg-surface p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink"
            >
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">{t('reviewCardTitle')}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {dueReviews.length > 0
                  ? t('reviewCardDesc', { count: dueReviews.length })
                  : t('reviewCardEmpty')}
              </p>
            </div>
          </div>

          {dueReviews.length > 0 && (
            <Button
              variant="secondary"
              size="default"
              onClick={() => setReviewOpen(true)}
              data-testid="start-review-btn"
              className="shrink-0"
            >
              <Sparkles className="h-4 w-4 text-primary-ink" aria-hidden="true" />
              <span>{t('reviewCardCta')}</span>
            </Button>
          )}
        </section>

        {/* Scrollable World Path */}
        <div className="space-y-8">
          {worlds.map(([worldNum, worldLessons]) => {
            const meta = getWorldMeta(worldNum);
            return (
              <Card key={worldNum} className="overflow-hidden">
                <CardHeader className="border-b border-border bg-surface-muted/60">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-surface text-2xl shadow-xs"
                    >
                      {meta.emoji}
                    </span>
                    <div>
                      <CardTitle>{meta.nameTh}</CardTitle>
                      <p className="mt-0.5 text-sm text-muted-foreground">{meta.subtitleTh}</p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-6">
                  <ol className="relative space-y-4">
                    {worldLessons.map((lesson, idx) => {
                      const info = lessonStatuses.get(lesson.id) ?? {
                        state: 'locked' as const,
                        stars: 0 as const,
                      };
                      const isLocked = info.state === 'locked';
                      const isCurrent = info.state === 'current';
                      const isCompleted = info.state === 'completed';
                      const isBoss = lesson.type === 'boss';

                      const nodeContent = (
                        <div className="flex w-full items-center gap-4">
                          {/* Circular Path Node */}
                          <div
                            aria-hidden="true"
                            className={cn(
                              'flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 text-lg font-bold shadow-xs',
                              isCompleted && 'border-success bg-success text-white',
                              isCurrent && 'border-primary bg-primary text-white ring-4 ring-primary-soft',
                              isLocked && 'border-border bg-surface-muted text-muted-foreground',
                              isBoss && !isLocked && 'border-warning bg-primary text-white',
                            )}
                          >
                            {isLocked ? (
                              <Lock className="h-5 w-5" />
                            ) : isBoss ? (
                              <Crown className="h-6 w-6" />
                            ) : isCompleted ? (
                              <Star className="h-6 w-6 fill-current" />
                            ) : (
                              <Play className="h-5 w-5 fill-current" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-primary-ink">
                                {lesson.world}.{lesson.order}
                              </span>
                              {isBoss && (
                                <Badge variant="warning">
                                  <Crown className="h-3 w-3" aria-hidden="true" />
                                  <span>{t('bossBadge')}</span>
                                </Badge>
                              )}
                              <Badge
                                variant={
                                  isCompleted ? 'success' : isCurrent ? 'primary' : 'neutral'
                                }
                              >
                                {isCompleted
                                  ? t('statusCompleted')
                                  : isCurrent
                                    ? t('statusCurrent')
                                    : t('statusLocked')}
                              </Badge>
                            </div>
                            <p className="mt-1 text-base font-bold text-foreground">
                              {lesson.title}
                            </p>
                          </div>

                          {isCompleted && (
                            <div className="flex shrink-0 items-center gap-0.5 text-warning-ink">
                              <span className="sr-only">
                                {t('starsLabel', { stars: info.stars })}
                              </span>
                              {[1, 2, 3].map((starNum) => (
                                <Star
                                  key={starNum}
                                  aria-hidden="true"
                                  className={cn(
                                    'h-4 w-4',
                                    starNum <= info.stars
                                      ? 'fill-warning text-warning-ink'
                                      : 'text-border',
                                  )}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );

                      return (
                        <li key={lesson.id} className="relative">
                          {idx < worldLessons.length - 1 && (
                            <div
                              aria-hidden="true"
                              className="absolute top-14 left-10 -bottom-4 w-1 -translate-x-1/2 bg-border"
                            />
                          )}

                          {isLocked ? (
                            <div
                              aria-disabled="true"
                              data-testid={`map-node-${lesson.id}`}
                              className="flex min-h-[76px] items-center rounded-[var(--radius-card)] border-2 border-border bg-background/60 p-3.5 opacity-75"
                            >
                              {nodeContent}
                            </div>
                          ) : (
                            <Link
                              href={`/lesson/${lesson.id}`}
                              data-testid={`map-node-${lesson.id}`}
                              className={cn(
                                'flex min-h-[76px] items-center rounded-[var(--radius-card)] border-2 p-3.5 transition-colors',
                                isCurrent
                                  ? 'border-primary bg-primary-soft/50 hover:bg-primary-soft'
                                  : 'border-border bg-background hover:border-primary/40 hover:bg-surface-muted/50',
                              )}
                            >
                              {nodeContent}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Badge Wall Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Award className="h-5 w-5 text-primary-ink" aria-hidden="true" />
              <span>
                {t('badgesSectionTitle', {
                  earned: earnedBadges.length,
                  total: BADGE_DEFINITIONS.length,
                })}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {BADGE_DEFINITIONS.map((badge) => {
                const unlocked = earnedSet.has(badge.id);
                return (
                  <div
                    key={badge.id}
                    data-testid={`badge-card-${badge.id}`}
                    className={cn(
                      'flex flex-col items-center rounded-[12px] border-2 p-3 text-center',
                      unlocked
                        ? 'border-primary/40 bg-primary-soft/40'
                        : 'border-border bg-background opacity-60',
                    )}
                  >
                    <span aria-hidden="true" className="text-2xl">
                      {badge.icon}
                    </span>
                    <p className="mt-1.5 text-xs font-bold text-foreground">{badge.nameTh}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {badge.descriptionTh}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </main>

      <ReviewModal
        open={reviewOpen}
        items={welcomeBackItems}
        allLessons={lessons}
        onClose={() => setReviewOpen(false)}
      />
    </div>
  );
}
