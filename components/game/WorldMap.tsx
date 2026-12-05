'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Award, Brain, ChevronDown, Crown, Lock, Play, Sparkles, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { BadgeToast } from '@/components/game/BadgeToast';
import { GameTopBar } from '@/components/game/GameTopBar';
import { ReviewModal } from '@/components/game/ReviewModal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NongBitMascot } from '@/components/ui/pixel-mascot';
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
  const [expandedOverrides, setExpandedOverrides] = useState<Record<number, boolean>>({});

  const toggleWorld = (worldNum: number, currentlyExpanded: boolean) => {
    setExpandedOverrides((prev) => ({
      ...prev,
      [worldNum]: !currentlyExpanded,
    }));
  };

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

  const completedTotal = useMemo(
    () => lessons.filter((l) => lessonStatuses.get(l.id)?.state === 'completed').length,
    [lessons, lessonStatuses],
  );
  const overallPercent =
    lessons.length > 0 ? Math.round((completedTotal / lessons.length) * 100) : 0;
  const activeWorldMeta = getWorldMeta(currentLesson?.world ?? 0);

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <GameTopBar />
      <BadgeToast />

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-start">
        {/* Left Main Column: Hero + World Path (D-09 mockup 01) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Hero & Prominent Resume CTA (FX-05) */}
          <section className="border-border bg-surface relative overflow-hidden rounded-[var(--radius-card)] border-2 p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success">
                    {t('worldPercentComplete', { percent: overallPercent })}
                  </Badge>
                  <Badge variant="neutral">
                    {t('worldProgress', { completed: completedTotal, total: lessons.length })}
                  </Badge>
                </div>
                <h1 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
                  {t('title')}
                </h1>
                <p className="text-muted-foreground text-sm sm:text-base">{t('subtitle')}</p>

                {currentLesson && (
                  <div className="pt-2">
                    <Link
                      href={`/lesson/${currentLesson.id}`}
                      data-testid="map-continue-cta"
                      className={cn(
                        buttonVariants({ variant: 'game3d', size: 'lg' }),
                        'w-full sm:w-auto',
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
                  </div>
                )}
              </div>

              <div
                aria-hidden="true"
                className="bg-primary-soft/60 border-primary/20 hidden h-28 w-28 shrink-0 flex-col items-center justify-center rounded-[20px] border-2 shadow-xs sm:flex"
              >
                <span className="text-4xl">{activeWorldMeta.emoji}</span>
                <span className="text-primary-ink mt-1 font-mono text-xs font-bold">
                  {overallPercent}%
                </span>
              </div>
            </div>
          </section>

          {/* Welcome-back Banner when away >= 3 days (FX-04) */}
          {welcomeBack.show && (
            <section
              data-testid="welcome-back-banner"
              className="border-warning bg-warning-soft flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border-2 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <h2 className="text-warning-ink text-base font-bold">{t('welcomeBackTitle')}</h2>
                <p className="text-foreground text-sm">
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
                  <Sparkles className="text-primary-ink h-4 w-4" aria-hidden="true" />
                  <span>{t('welcomeBackCta')}</span>
                </Button>
              )}
            </section>
          )}

          {/* Scrollable World Path */}
          <div className="space-y-6">
            {worlds.map(([worldNum, worldLessons]) => {
              const meta = getWorldMeta(worldNum);
              const completedInWorld = worldLessons.filter(
                (l) => lessonStatuses.get(l.id)?.state === 'completed',
              ).length;
              const isWorldCompleted =
                worldLessons.length > 0 && completedInWorld === worldLessons.length;
              const isExpanded = expandedOverrides[worldNum] ?? !isWorldCompleted;
              const panelId = `world-lessons-${worldNum}`;

              return (
                <Card key={worldNum} className="overflow-hidden">
                  <h2 className="m-0">
                    <button
                      type="button"
                      onClick={() => toggleWorld(worldNum, isExpanded)}
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      data-testid={`world-toggle-${worldNum}`}
                      className={cn(
                        'bg-surface-muted/60 hover:bg-surface-muted flex w-full cursor-pointer items-center justify-between gap-3 p-5 text-left transition-colors',
                        isExpanded && 'border-border border-b',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="bg-surface flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] text-2xl shadow-xs"
                        >
                          {meta.emoji}
                        </span>
                        <span className="min-w-0">
                          <span className="text-foreground block text-lg leading-snug font-bold tracking-tight sm:text-xl">
                            {meta.nameTh}
                          </span>
                          <span className="text-muted-foreground mt-0.5 block text-sm font-normal">
                            {meta.subtitleTh}
                          </span>
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-2.5">
                        <Badge
                          variant={completedInWorld === worldLessons.length ? 'success' : 'neutral'}
                        >
                          {t('worldProgress', {
                            completed: completedInWorld,
                            total: worldLessons.length,
                          })}
                        </Badge>
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            'text-muted-foreground h-5 w-5 transition-transform duration-200',
                            isExpanded && 'rotate-180',
                          )}
                        />
                      </span>
                    </button>
                  </h2>

                  {isExpanded && (
                    <CardContent id={panelId} className="p-6">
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
                                  isCurrent &&
                                    'border-primary bg-primary ring-primary-soft text-white ring-4',
                                  isLocked &&
                                    'border-border bg-surface-muted text-muted-foreground',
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
                                  <span className="text-primary-ink font-mono text-xs font-bold">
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
                                <p className="text-foreground mt-1 text-base font-bold">
                                  {lesson.title}
                                </p>
                              </div>

                              {isCompleted && (
                                <div className="text-warning-ink flex shrink-0 items-center gap-0.5">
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
                                  className="bg-border pointer-events-none absolute top-full left-[44px] z-0 h-4 w-1 -translate-x-1/2"
                                />
                              )}

                              {isLocked ? (
                                <div
                                  aria-disabled="true"
                                  data-testid={`map-node-${lesson.id}`}
                                  className="border-border bg-surface-muted/50 relative z-10 flex min-h-[76px] items-center rounded-[var(--radius-card)] border-2 border-dashed p-3.5"
                                >
                                  {nodeContent}
                                </div>
                              ) : (
                                <Link
                                  href={`/lesson/${lesson.id}`}
                                  data-testid={`map-node-${lesson.id}`}
                                  className={cn(
                                    'relative z-10 flex min-h-[76px] items-center rounded-[var(--radius-card)] border-2 p-3.5 transition-colors',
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
                  )}
                </Card>
              );
            })}
          </div>
        </div>

        {/* Right Sticky Sidebar: Badges + Spaced Repetition + Nong Bit Helper (D-09 mockup 01) */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:col-span-4">
          {/* Earned Badges Sidebar Card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="text-primary-ink h-5 w-5" aria-hidden="true" />
                <span>
                  {t('badgesSectionTitle', {
                    earned: earnedBadges.length,
                    total: BADGE_DEFINITIONS.length,
                  })}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
                {BADGE_DEFINITIONS.map((badge) => {
                  const unlocked = earnedSet.has(badge.id);
                  return (
                    <div
                      key={badge.id}
                      data-testid={`badge-card-${badge.id}`}
                      className={cn(
                        'flex flex-col items-center rounded-[12px] border-2 p-2.5 text-center',
                        unlocked
                          ? 'border-primary/40 bg-primary-soft/40 shadow-xs'
                          : 'border-border bg-surface-muted/50 border-dashed',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn('text-2xl', !unlocked && 'opacity-50 grayscale')}
                      >
                        {badge.icon}
                      </span>
                      <p className="text-foreground mt-1 text-xs font-bold">{badge.nameTh}</p>
                      <p className="text-muted-foreground mt-0.5 text-[11px] leading-snug">
                        {badge.descriptionTh}
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Compact Spaced Repetition Card (FX-16) */}
          <section className="border-border bg-surface flex flex-col gap-3 rounded-[var(--radius-card)] border-2 p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div
                aria-hidden="true"
                className="bg-primary-soft text-primary-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              >
                <Brain className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-foreground text-sm font-bold">{t('reviewCardTitle')}</h2>
                <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
                  {dueReviews.length > 0
                    ? t('reviewCardDesc', { count: dueReviews.length })
                    : t('reviewCardEmpty')}
                </p>
              </div>
            </div>

            {dueReviews.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setReviewOpen(true)}
                data-testid="start-review-btn"
                className="w-full"
              >
                <Sparkles className="text-primary-ink h-4 w-4" aria-hidden="true" />
                <span>{t('reviewCardCta')}</span>
              </Button>
            )}
          </section>

          {/* Nong Bit Helper Speech Bubble Card (D-09 mockup 01) */}
          <section className="border-border bg-surface flex items-center gap-3 rounded-[var(--radius-card)] border-2 p-4 shadow-sm">
            <div
              aria-hidden="true"
              className="bg-primary-soft flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-xs"
            >
              <NongBitMascot className="h-10 w-10" mood={allCompleted ? 'celebrate' : 'happy'} />
            </div>
            <div className="border-border bg-background min-w-0 flex-1 rounded-[12px] border px-3 py-2.5">
              <p className="text-primary-ink text-xs font-bold">{t('mascotHelperTitle')}</p>
              <p className="text-foreground mt-0.5 text-xs leading-relaxed font-medium">
                {allCompleted || !currentLesson
                  ? t('mascotHelperAllDone')
                  : t('mascotHelperNext', {
                      world: currentLesson.world,
                      order: currentLesson.order,
                    })}
              </p>
            </div>
          </section>
        </aside>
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
