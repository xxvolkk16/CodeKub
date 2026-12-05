'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Check, ChevronUp, Crown, Lock, Play, Sparkles, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { BadgeToast } from '@/components/game/BadgeToast';
import { GameTopBar } from '@/components/game/GameTopBar';
import { ReviewModal } from '@/components/game/ReviewModal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  NongBitMascot,
  PixelBadgeRibbon,
  PixelCastleRocket,
  PixelShieldCrown,
  PixelWorldHeroArt,
} from '@/components/ui/pixel-mascot';
import type { Lesson } from '@/lib/content/schema';
import { BADGE_DEFINITIONS } from '@/lib/game/badges';
import { getAvatarById, getWorldMeta, WORLD_METADATA } from '@/lib/game/level';
import { getDueReviews, type ReviewItem } from '@/lib/game/spacedRepetition';
import { shouldShowWelcomeBack } from '@/lib/game/streak';
import { useGameStore } from '@/lib/store/gameStore';
import { cn } from '@/lib/utils';

export interface WorldMapProps {
  lessons: Lesson[];
}

interface LeagueEntry {
  id: string;
  name: string;
  emoji: string;
  xp: number;
  isUser?: boolean;
}

const PRACTICE_LEAGUE_PEERS: readonly LeagueEntry[] = [
  { id: 'maya', name: 'มายด์', emoji: '👩‍💻', xp: 240 },
  { id: 'leo', name: 'ลีโอ', emoji: '🧑‍🎨', xp: 120 },
  { id: 'sam', name: 'แซม', emoji: '🧑‍🚀', xp: 45 },
];

// Explicit 5x2 S-curve placement on sm+ mirroring docs/mockups/01-world-map-complete.jpg
// Mobile (< sm) flows cleanly as a 3-column grid with a SINGLE DOM element per world node.
const WORLD_GRID_CLASSES: Record<number, string> = {
  0: 'sm:col-start-1 sm:row-start-1',
  1: 'sm:col-start-2 sm:row-start-1',
  2: 'sm:col-start-2 sm:row-start-2',
  3: 'sm:col-start-3 sm:row-start-2',
  4: 'sm:col-start-3 sm:row-start-1',
  5: 'sm:col-start-4 sm:row-start-1',
  6: 'sm:col-start-4 sm:row-start-2',
  7: 'sm:col-start-5 sm:row-start-2',
  8: 'sm:col-start-5 sm:row-start-1',
};

export function WorldMap({ lessons }: WorldMapProps) {
  const t = useTranslations('game.map');
  const xp = useGameStore((s) => s.xp);
  const avatarId = useGameStore((s) => s.profile.avatarId);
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
  const avatar = getAvatarById(avatarId);

  // Determine unlocked/current/completed status sequentially across available lessons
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

  const lessonsByWorld = useMemo(() => {
    const grouped = new Map<number, Lesson[]>();
    for (const lesson of lessons) {
      const list = grouped.get(lesson.world) ?? [];
      list.push(lesson);
      grouped.set(lesson.world, list);
    }
    return grouped;
  }, [lessons]);

  const activeWorldNum = currentLesson?.world ?? 0;
  const activeWorldMeta = getWorldMeta(activeWorldNum);
  const activeWorldLessons = lessonsByWorld.get(activeWorldNum) ?? [];
  const activeWorldCompleted = activeWorldLessons.filter(
    (l) => lessonStatuses.get(l.id)?.state === 'completed',
  ).length;
  const activeWorldPercent =
    activeWorldLessons.length > 0
      ? Math.round((activeWorldCompleted / activeWorldLessons.length) * 100)
      : 0;

  const welcomeBack = useMemo(
    () => shouldShowWelcomeBack(streak.lastActiveDate, now, timezone),
    [streak.lastActiveDate, now, timezone],
  );

  const dueReviews = useMemo(
    () => getDueReviews(reviewQueue, now, timezone),
    [reviewQueue, now, timezone],
  );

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

  const leagueRows = useMemo(() => {
    const combined: LeagueEntry[] = [
      ...PRACTICE_LEAGUE_PEERS,
      { id: 'you', name: t('leagueYou'), emoji: avatar.emoji, xp, isUser: true },
    ];
    return combined.sort((a, b) => b.xp - a.xp);
  }, [avatar.emoji, t, xp]);

  const getWorldState = (worldNum: number) => {
    const worldLessons = lessonsByWorld.get(worldNum) ?? [];
    const hasLessons = worldLessons.length > 0;
    const completedCount = worldLessons.filter(
      (l) => lessonStatuses.get(l.id)?.state === 'completed',
    ).length;
    const isCompleted = hasLessons && completedCount === worldLessons.length;
    const isActive =
      hasLessons && worldLessons.some((l) => lessonStatuses.get(l.id)?.state === 'current');
    const isExpanded = expandedOverrides[worldNum] ?? (hasLessons && !isCompleted);

    return {
      worldLessons,
      hasLessons,
      completedCount,
      isCompleted,
      isActive,
      isExpanded,
    };
  };

  const renderWorldNode = (worldNum: number) => {
    const meta = getWorldMeta(worldNum);
    const { hasLessons, isCompleted, isActive, isExpanded } = getWorldState(worldNum);
    const panelId = `world-lessons-${worldNum}`;

    return (
      <div
        key={worldNum}
        className={cn(
          'relative z-10 flex flex-col items-center text-center',
          WORLD_GRID_CLASSES[worldNum],
        )}
      >
        {/* Floating 3 gold stars above completed worlds (D-09 mockup 01) */}
        <div className="mb-1 flex h-5 items-center justify-center gap-0.5" aria-hidden="true">
          {isCompleted && (
            <>
              <Star className="h-4 w-4 -translate-y-0.5 fill-[#FDCB6E] text-[#D99100]" />
              <Star className="h-4.5 w-4.5 -translate-y-1.5 fill-[#FDCB6E] text-[#D99100]" />
              <Star className="h-4 w-4 -translate-y-0.5 fill-[#FDCB6E] text-[#D99100]" />
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWorld(worldNum, isExpanded)}
          aria-expanded={isExpanded}
          aria-controls={panelId}
          aria-label={`${meta.nameTh} — ${t('worldNodeOpenHint')}`}
          data-testid={`world-toggle-${worldNum}`}
          className={cn(
            'group relative flex h-16 w-16 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 focus-visible:outline-none',
            worldNum === 8 || worldNum === 7
              ? 'bg-transparent'
              : isCompleted
                ? 'bg-[#00A884] text-white shadow-md ring-4 ring-[#00A884]/20'
                : isActive
                  ? 'bg-primary ring-primary/25 text-white shadow-lg ring-8'
                  : hasLessons
                    ? 'bg-primary/80 text-white shadow-sm ring-4 ring-white'
                    : 'bg-[#6F768E] text-white shadow-sm ring-4 ring-white/80',
            isExpanded && worldNum !== 7 && worldNum !== 8 && 'ring-primary ring-offset-2',
          )}
        >
          {worldNum === 8 ? (
            <PixelCastleRocket className="h-16 w-16 drop-shadow-sm" />
          ) : worldNum === 7 ? (
            <PixelShieldCrown className="h-16 w-16 drop-shadow-sm" />
          ) : isCompleted ? (
            <Check className="h-8 w-8 stroke-[3]" aria-hidden="true" />
          ) : isActive ? (
            <Play className="ml-0.5 h-7 w-7 fill-current" aria-hidden="true" />
          ) : hasLessons ? (
            <span className="text-2xl" aria-hidden="true">
              {meta.emoji}
            </span>
          ) : (
            <Lock className="h-6 w-6" aria-hidden="true" />
          )}
        </button>

        <span className="text-foreground mt-2 text-xs leading-tight font-bold">
          โลก {worldNum}:
        </span>
        <span className="text-foreground text-xs leading-tight font-semibold">
          {meta.shortTitleTh}
        </span>
      </div>
    );
  };

  const openWorlds = WORLD_METADATA.filter((meta) => getWorldState(meta.world).isExpanded);

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <GameTopBar variant="map" />
      <BadgeToast />

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:items-start lg:py-8">
        {/* LEFT COLUMN (8 cols): Hero World Card + Illustrated Winding Map + Expandable Lessons */}
        <div className="space-y-6 lg:col-span-8">
          {/* Hero Current-World Card (matches docs/mockups/01-world-map-complete.jpg) */}
          <section className="border-border/80 bg-surface relative overflow-hidden rounded-[20px] border p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-2">
                <h1 className="text-foreground text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {activeWorldMeta.nameTh}
                </h1>
                <p className="text-muted-foreground text-sm sm:text-base">
                  {activeWorldMeta.subtitleTh}
                </p>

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
                      <Play className="h-5 w-5 fill-current" aria-hidden="true" />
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

              {/* Right pixel server/shop art with overlapping emerald completion badge */}
              <div className="relative hidden shrink-0 self-end sm:block">
                <PixelWorldHeroArt world={activeWorldNum} className="h-28 w-32" />
                <span className="absolute right-0 bottom-1 rounded-[10px] bg-[#007E62] px-3 py-1 text-xs font-bold text-white shadow-sm">
                  {t('worldPercentComplete', { percent: activeWorldPercent })}
                </span>
              </div>
            </div>
          </section>

          {/* Welcome-back Banner when away >= 3 days (FX-04) */}
          {welcomeBack.show && (
            <section
              data-testid="welcome-back-banner"
              className="border-warning bg-warning-soft flex flex-col justify-between gap-4 rounded-[20px] border-2 p-5 sm:flex-row sm:items-center"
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

          {/* Illustrated Winding S-Curve Pixel Town Map (World 0 – World 8) */}
          <section
            aria-label={t('worldPathAria')}
            className="relative overflow-hidden rounded-[24px] px-2 py-4 sm:px-4 sm:py-6"
          >
            {/* Decorative pixel hills & winding S-curve sand road on sm+ */}
            <svg
              viewBox="0 0 800 320"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
            >
              {/* Soft pastel hills */}
              <path d="M10 110 L85 45 L165 110 Z" fill="#F2DEC6" fillOpacity="0.65" />
              <path d="M580 120 L650 65 L720 120 Z" fill="#E8D8EE" fillOpacity="0.55" />

              {/* Winding S-curve sand road connecting 0 -> 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8 */}
              <path
                d="M 80 90 L 240 90 C 285 90, 285 230, 240 230 L 400 230 C 440 230, 360 90, 400 90 L 560 90 C 605 90, 520 230, 560 230 L 720 230 C 760 230, 760 90, 720 90"
                stroke="#EFE1C8"
                strokeWidth="26"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Tiny pixel trees */}
              <g>
                <rect x="40" y="218" width="12" height="16" fill="#2EAE7A" />
                <rect x="44" y="234" width="4" height="8" fill="#8C6239" />
                <rect x="74" y="206" width="10" height="14" fill="#3CC28A" />
                <rect x="77" y="220" width="4" height="7" fill="#8C6239" />
                <rect x="305" y="40" width="10" height="14" fill="#2EAE7A" />
                <rect x="308" y="54" width="4" height="6" fill="#8C6239" />
                <rect x="752" y="135" width="10" height="14" fill="#2EAE7A" />
                <rect x="755" y="149" width="4" height="6" fill="#8C6239" />
              </g>
            </svg>

            {/* Single DOM 9-World Grid: 3x3 on mobile (< sm), 5x2 S-curve on sm+ */}
            <div className="relative grid grid-cols-3 gap-x-2 gap-y-6 sm:grid-cols-5 sm:grid-rows-2 sm:gap-y-8">
              {WORLD_METADATA.map((meta) => renderWorldNode(meta.world))}
            </div>
          </section>

          {/* Expandable Sub-Lesson Panels for Open Worlds */}
          {openWorlds.length > 0 && (
            <div className="space-y-4">
              {openWorlds.map((meta) => {
                const { worldLessons, hasLessons, completedCount, isCompleted } = getWorldState(
                  meta.world,
                );
                const panelId = `world-lessons-${meta.world}`;

                return (
                  <section
                    key={meta.world}
                    id={panelId}
                    className="border-border/80 bg-surface overflow-hidden rounded-[20px] border shadow-sm"
                  >
                    <div className="border-border/80 bg-surface-muted/50 flex items-center justify-between gap-3 border-b px-5 py-3.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="text-xl" aria-hidden="true">
                          {meta.emoji}
                        </span>
                        <h2 className="text-foreground truncate text-base font-bold">
                          {meta.nameTh}
                        </h2>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {hasLessons ? (
                          <Badge variant={isCompleted ? 'success' : 'neutral'}>
                            {t('worldProgress', {
                              completed: completedCount,
                              total: worldLessons.length,
                            })}
                          </Badge>
                        ) : (
                          <Badge variant="neutral">
                            {t('comingSoonBadge', { phase: meta.phaseLabelTh })}
                          </Badge>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleWorld(meta.world, true)}
                          aria-label={t('closeDrawer')}
                          className="text-muted-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full transition-colors"
                        >
                          <ChevronUp className="h-5 w-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {hasLessons ? (
                      <ol className="space-y-3 p-4 sm:p-5">
                        {worldLessons.map((lesson, idx) => {
                          const info = lessonStatuses.get(lesson.id) ?? {
                            state: 'locked' as const,
                            stars: 0 as const,
                          };
                          const isLocked = info.state === 'locked';
                          const isCurrent = info.state === 'current';
                          const isDone = info.state === 'completed';
                          const isBoss = lesson.type === 'boss';

                          const rowInner = (
                            <div className="flex w-full items-center gap-3.5">
                              <div
                                aria-hidden="true"
                                className={cn(
                                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 font-bold shadow-xs',
                                  isDone && 'border-[#00A884] bg-[#00A884] text-white',
                                  isCurrent &&
                                    'border-primary bg-primary ring-primary/20 text-white ring-4',
                                  isLocked &&
                                    'border-border bg-surface-muted text-muted-foreground',
                                  isBoss && !isLocked && 'bg-primary border-[#FDCB6E] text-white',
                                )}
                              >
                                {isLocked ? (
                                  <Lock className="h-4 w-4" />
                                ) : isBoss ? (
                                  <Crown className="h-5 w-5" />
                                ) : isDone ? (
                                  <Check className="h-5 w-5 stroke-[3]" />
                                ) : (
                                  <Play className="ml-0.5 h-4 w-4 fill-current" />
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
                                    variant={isDone ? 'success' : isCurrent ? 'primary' : 'neutral'}
                                  >
                                    {isDone
                                      ? t('statusCompleted')
                                      : isCurrent
                                        ? t('statusCurrent')
                                        : t('statusLocked')}
                                  </Badge>
                                </div>
                                <p className="text-foreground mt-0.5 text-sm font-bold sm:text-base">
                                  {lesson.title}
                                </p>
                              </div>

                              {isDone && (
                                <div className="flex shrink-0 items-center gap-0.5">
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
                                          ? 'fill-[#FDCB6E] text-[#D99100]'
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
                                  className="bg-border pointer-events-none absolute top-full left-[35px] z-0 h-3 w-1 -translate-x-1/2"
                                />
                              )}

                              {isLocked ? (
                                <div
                                  aria-disabled="true"
                                  data-testid={`map-node-${lesson.id}`}
                                  className="border-border bg-surface-muted/45 relative z-10 flex min-h-[68px] items-center rounded-[14px] border-2 border-dashed px-3.5 py-2.5"
                                >
                                  {rowInner}
                                </div>
                              ) : (
                                <Link
                                  href={`/lesson/${lesson.id}`}
                                  data-testid={`map-node-${lesson.id}`}
                                  className={cn(
                                    'relative z-10 flex min-h-[68px] items-center rounded-[14px] border-2 px-3.5 py-2.5 transition-colors',
                                    isCurrent
                                      ? 'border-primary bg-primary-soft/45 hover:bg-primary-soft/75'
                                      : 'border-border bg-background hover:border-primary/40 hover:bg-surface-muted/50',
                                  )}
                                >
                                  {rowInner}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <div className="p-5 text-sm">
                        <p className="text-foreground font-bold">{t('comingSoonTitle')}</p>
                        <p className="text-muted-foreground mt-1 leading-relaxed">
                          {t('comingSoonDesc', {
                            world: meta.nameTh,
                            phase: meta.phaseLabelTh,
                          })}
                        </p>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR (4 cols): Weekly League + Colorful Ribbon Badges + Nong Bit Bubble (D-09 mockup 01) */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:col-span-4">
          {/* Card 1: Weekly League */}
          <section className="border-border/80 bg-surface rounded-[20px] border p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-foreground text-base font-extrabold">{t('leagueTitle')}</h2>
              <Badge variant="neutral">{t('leaguePracticeTag')}</Badge>
            </div>

            <ol className="space-y-1.5">
              {leagueRows.map((entry, idx) => (
                <li
                  key={entry.id}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-sm',
                    entry.isUser ? 'bg-primary-soft/70 font-bold' : idx === 0 && 'bg-background',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="text-foreground w-4 font-mono text-xs font-bold">
                      {idx + 1}
                    </span>
                    <span
                      aria-hidden="true"
                      className="bg-surface border-border flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm shadow-2xs"
                    >
                      {entry.emoji}
                    </span>
                    <span className="text-foreground truncate font-semibold">{entry.name}</span>
                  </div>
                  <span className="text-foreground shrink-0 font-mono text-xs font-bold">
                    {entry.xp.toLocaleString()} XP
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {/* Card 2: Earned Badges (Colorful Pixel Ribbons Grid) */}
          <section className="border-border/80 bg-surface rounded-[20px] border p-5 shadow-sm">
            <h2 className="text-foreground mb-3 text-base font-extrabold">
              {t('badgesSectionTitle', {
                earned: earnedBadges.length,
                total: BADGE_DEFINITIONS.length,
              })}
            </h2>

            <div className="grid grid-cols-3 gap-3">
              {BADGE_DEFINITIONS.map((badge, index) => {
                const unlocked = earnedSet.has(badge.id);
                return (
                  <div
                    key={badge.id}
                    data-testid={`badge-card-${badge.id}`}
                    title={`${badge.nameTh} — ${badge.descriptionTh}`}
                    className="flex flex-col items-center text-center"
                  >
                    <PixelBadgeRibbon index={index} icon={badge.icon} unlocked={unlocked} />
                    <p
                      className={cn(
                        'mt-1 text-[11px] leading-tight font-bold',
                        unlocked ? 'text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {badge.nameTh}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Card 3: Nong Bit Speech Bubble Helper (bottom-right of D-09 mockup 01) */}
          <section className="flex items-center gap-3">
            <NongBitMascot
              className="h-12 w-12 shrink-0 drop-shadow-xs"
              mood={allCompleted ? 'celebrate' : 'happy'}
            />
            <div className="border-border/80 bg-surface min-w-0 flex-1 rounded-[18px] border px-4 py-3 shadow-sm">
              <p className="text-foreground text-sm leading-snug font-bold">
                {allCompleted || !currentLesson
                  ? t('mascotHelperAllDone')
                  : t('mascotHelperNext', {
                      world: currentLesson.world,
                      order: currentLesson.order,
                    })}
              </p>

              {dueReviews.length > 0 && (
                <div className="mt-2">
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
                </div>
              )}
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
