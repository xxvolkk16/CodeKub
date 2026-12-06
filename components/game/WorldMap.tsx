'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Crown, Lock, Play, Sparkles, Star } from 'lucide-react';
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
  PixelMountainRange,
  PixelPineTree,
  PixelRockMound,
  PixelShieldCrown,
  PixelWorldHeroArt,
} from '@/components/ui/pixel-mascot';
import type { Lesson } from '@/lib/content/schema';
import { BADGE_DEFINITIONS } from '@/lib/game/badges';
import { getAvatarById, getWorldMeta, WORLD_METADATA } from '@/lib/game/level';
import { getDueReviews, type ReviewItem } from '@/lib/game/spacedRepetition';
import { shouldShowWelcomeBack } from '@/lib/game/streak';
import type { LeaderboardRow } from '@/lib/server/gameRepository';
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

// Unified 800x310 map coordinates matching docs/mockups/01-world-map-complete.jpg 100%
// Every node circle center locks mathematically onto the SVG road curve below.
const WORLD_MAP_COORDS: Record<number, { x: number; y: number }> = {
  0: { x: 88, y: 118 },
  1: { x: 212, y: 84 },
  2: { x: 212, y: 222 },
  3: { x: 332, y: 222 },
  4: { x: 452, y: 72 },
  5: { x: 572, y: 88 },
  6: { x: 572, y: 222 },
  7: { x: 704, y: 222 },
  8: { x: 704, y: 80 },
};

const MAP_VIEWBOX_W = 800;
const MAP_VIEWBOX_H = 310;

export function WorldMap({ lessons }: WorldMapProps) {
  const t = useTranslations('game.map');
  const xp = useGameStore((s) => s.xp);
  const avatarId = useGameStore((s) => s.profile.avatarId);
  const authUser = useGameStore((s) => s.authUser);
  const leaderboardOptOut = useGameStore((s) => s.leaderboardOptOut);
  const lessonProgress = useGameStore((s) => s.lessonProgress);
  const earnedBadges = useGameStore((s) => s.earnedBadges);
  const reviewQueue = useGameStore((s) => s.reviewQueue);
  const streak = useGameStore((s) => s.streak);
  const timezone = useGameStore((s) => s.timezone);

  const { data: leaderboardData } = useQuery<{ scope: string; rows: LeaderboardRow[] }>({
    queryKey: ['leaderboard', 'weekly'],
    queryFn: async () => {
      const res = await fetch('/api/leaderboard?scope=weekly');
      if (!res.ok) return { scope: 'weekly', rows: [] };
      return (await res.json()) as { scope: string; rows: LeaderboardRow[] };
    },
    staleTime: 60_000,
  });

  const [reviewOpen, setReviewOpen] = useState(false);
  // Single-select world override: null always defaults to the latest active world
  const [selectedWorldOverride, setSelectedWorldOverride] = useState<number | null>(null);

  const now = useMemo(() => new Date(), []);
  const avatar = getAvatarById(avatarId);

  // Determine unlocked/current/completed status STRICTLY sequentially across all worlds:
  // Once we reach the first uncompleted lesson (currentLesson), EVERY later lesson & later world is strictly locked!
  const { lessonStatuses, currentLesson, allCompleted, highestUnlockedWorld } = useMemo(() => {
    const map = new Map<
      string,
      { state: 'locked' | 'current' | 'completed'; stars: 0 | 1 | 2 | 3 }
    >();
    let foundCurrent: Lesson | null = null;

    for (const lesson of lessons) {
      const rec = lessonProgress[lesson.id];
      if (!foundCurrent && rec?.status === 'completed') {
        map.set(lesson.id, { state: 'completed', stars: rec.stars });
      } else if (!foundCurrent) {
        map.set(lesson.id, { state: 'current', stars: 0 });
        foundCurrent = lesson;
      } else {
        map.set(lesson.id, { state: 'locked', stars: 0 });
      }
    }

    const doneAll = foundCurrent === null && lessons.length > 0;
    const activeLesson = foundCurrent ?? lessons[lessons.length - 1] ?? lessons[0];
    const maxPlayableWorld = lessons.reduce((max, l) => Math.max(max, l.world), 0);
    const maxUnlocked = doneAll ? maxPlayableWorld : (activeLesson?.world ?? 0);

    return {
      lessonStatuses: map,
      currentLesson: activeLesson,
      allCompleted: doneAll,
      highestUnlockedWorld: maxUnlocked,
    };
  }, [lessons, lessonProgress]);

  const lessonsByWorld = useMemo(() => {
    const grouped = new Map<number, Lesson[]>();
    for (const lesson of lessons) {
      const list = grouped.get(lesson.world) ?? [];
      list.push(lesson);
      grouped.set(lesson.world, list);
    }
    return grouped;
  }, [lessons]);

  // Default selected world is ALWAYS the latest active world (or latest playable world if all done)
  const latestActiveWorldNum = currentLesson?.world ?? 0;
  const selectedWorldNum = selectedWorldOverride ?? latestActiveWorldNum;
  const selectedWorldMeta = getWorldMeta(selectedWorldNum);
  const selectedWorldLessons = useMemo(
    () => lessonsByWorld.get(selectedWorldNum) ?? [],
    [lessonsByWorld, selectedWorldNum],
  );
  const selectedWorldHasLessons = selectedWorldLessons.length > 0;
  const selectedWorldCompleted = selectedWorldLessons.filter(
    (l) => lessonStatuses.get(l.id)?.state === 'completed',
  ).length;
  const selectedWorldPercent = selectedWorldHasLessons
    ? Math.round((selectedWorldCompleted / selectedWorldLessons.length) * 100)
    : 0;

  const selectedWorldUnlocked = selectedWorldHasLessons && selectedWorldNum <= highestUnlockedWorld;

  // Primary CTA inside Hero Card ONLY targets unlocked lessons — never allows jumping into a locked world!
  const selectedWorldPrimaryLesson = useMemo(() => {
    if (!selectedWorldHasLessons || !selectedWorldUnlocked) return null;
    return (
      selectedWorldLessons.find((l) => lessonStatuses.get(l.id)?.state === 'current') ??
      selectedWorldLessons[0] ??
      null
    );
  }, [lessonStatuses, selectedWorldHasLessons, selectedWorldUnlocked, selectedWorldLessons]);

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

  const hasLiveLeaderboard = (leaderboardData?.rows?.length ?? 0) > 0;

  const leagueRows = useMemo(() => {
    const remoteRows = leaderboardData?.rows ?? [];
    if (remoteRows.length > 0) {
      const mapped: LeagueEntry[] = remoteRows.slice(0, 5).map((row) => ({
        id: row.userId,
        name:
          row.userId === authUser?.id ? `${row.displayName} (${t('leagueYou')})` : row.displayName,
        emoji: getAvatarById(row.avatar).emoji,
        xp: row.xp,
        isUser: row.userId === authUser?.id,
      }));
      if (!leaderboardOptOut && !authUser) {
        mapped.push({ id: 'you', name: t('leagueYou'), emoji: avatar.emoji, xp, isUser: true });
      }
      return mapped.sort((a, b) => b.xp - a.xp).slice(0, 5);
    }

    const combined: LeagueEntry[] = [...PRACTICE_LEAGUE_PEERS];
    if (!leaderboardOptOut) {
      combined.push({ id: 'you', name: t('leagueYou'), emoji: avatar.emoji, xp, isUser: true });
    }
    return combined.sort((a, b) => b.xp - a.xp);
  }, [authUser, avatar.emoji, leaderboardData?.rows, leaderboardOptOut, t, xp]);

  const getWorldState = (worldNum: number) => {
    const worldLessons = lessonsByWorld.get(worldNum) ?? [];
    const hasLessons = worldLessons.length > 0;
    const isUnlocked = hasLessons && worldNum <= highestUnlockedWorld;
    const completedCount = worldLessons.filter(
      (l) => lessonStatuses.get(l.id)?.state === 'completed',
    ).length;
    const isCompleted = isUnlocked && completedCount === worldLessons.length;
    const isActive =
      isUnlocked && worldLessons.some((l) => lessonStatuses.get(l.id)?.state === 'current');
    const isSelected = selectedWorldNum === worldNum;

    return {
      worldLessons,
      hasLessons,
      completedCount,
      isCompleted,
      isActive,
      isUnlocked,
      isSelected,
    };
  };

  const renderWorldNode = (worldNum: number) => {
    const meta = getWorldMeta(worldNum);
    const { hasLessons, isCompleted, isActive, isUnlocked, isSelected } = getWorldState(worldNum);
    const coord = WORLD_MAP_COORDS[worldNum] ?? { x: 400, y: 155 };

    return (
      <div
        key={worldNum}
        style={
          {
            '--node-x': `${(coord.x / MAP_VIEWBOX_W) * 100}%`,
            '--node-y': `${(coord.y / MAP_VIEWBOX_H) * 100}%`,
          } as React.CSSProperties
        }
        className="relative z-10 flex flex-col items-center text-center sm:absolute sm:top-[var(--node-y)] sm:left-[var(--node-x)] sm:w-[96px] sm:-translate-x-1/2 sm:-translate-y-[46px]"
      >
        {/* Floating 3 gold stars above completed worlds (D-09 mockup 01) */}
        <div className="mb-0.5 flex h-4 items-center justify-center gap-0.5" aria-hidden="true">
          {isCompleted && (
            <>
              <Star className="h-3.5 w-3.5 -translate-y-0.5 fill-[#FDCB6E] text-[#D99100]" />
              <Star className="h-4 w-4 -translate-y-1 fill-[#FDCB6E] text-[#D99100]" />
              <Star className="h-3.5 w-3.5 -translate-y-0.5 fill-[#FDCB6E] text-[#D99100]" />
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSelectedWorldOverride(worldNum)}
          aria-pressed={isSelected}
          aria-expanded={isSelected}
          aria-controls="selected-world-panel"
          aria-label={`${meta.nameTh} — ${t('worldNodeOpenHint')}`}
          data-testid={`world-toggle-${worldNum}`}
          className={cn(
            'group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 focus-visible:outline-none',
            worldNum === 8 || worldNum === 7
              ? 'bg-transparent'
              : isCompleted
                ? 'bg-[#00A884] text-white shadow-md ring-4 ring-[#00A884]/20'
                : isActive
                  ? 'bg-primary ring-primary/25 text-white shadow-lg ring-8'
                  : isUnlocked && hasLessons
                    ? 'bg-primary/80 text-white shadow-sm ring-4 ring-white'
                    : 'bg-[#6F768E] text-white shadow-sm ring-4 ring-white/80',
            isSelected && 'ring-primary ring-4 ring-offset-2',
          )}
        >
          {worldNum === 8 ? (
            <PixelCastleRocket className="h-14 w-14 drop-shadow-sm" />
          ) : worldNum === 7 ? (
            <PixelShieldCrown className="h-14 w-14 drop-shadow-sm" />
          ) : isCompleted ? (
            <Check className="h-7 w-7 stroke-[3]" aria-hidden="true" />
          ) : isActive ? (
            <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
          ) : isUnlocked && hasLessons ? (
            <span className="text-xl" aria-hidden="true">
              {meta.emoji}
            </span>
          ) : (
            <Lock className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <span
          className={cn(
            'mt-1 text-[11px] leading-tight font-bold whitespace-nowrap',
            isSelected ? 'text-primary-ink' : 'text-foreground',
          )}
        >
          โลก {worldNum}:
        </span>
        <span
          className={cn(
            'text-[11px] leading-tight font-semibold whitespace-nowrap',
            isSelected ? 'text-primary-ink' : 'text-foreground',
          )}
        >
          {meta.shortTitleTh}
        </span>
      </div>
    );
  };

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <GameTopBar variant="map" />
      <BadgeToast />

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-5 px-4 py-4 sm:px-6 lg:grid-cols-12 lg:items-start lg:py-5">
        {/* LEFT COLUMN (8 cols): Integrated Selected-World Hero + Inline Sub-Lessons + Compact 9-World Winding Map */}
        <div className="space-y-4 lg:col-span-8">
          {/* Welcome-back Banner when away >= 3 days (FX-04) */}
          {welcomeBack.show && (
            <section
              data-testid="welcome-back-banner"
              className="border-warning bg-warning-soft flex flex-col justify-between gap-3 rounded-[20px] border-2 px-5 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="space-y-0.5">
                <h2 className="text-warning-ink text-sm font-bold">{t('welcomeBackTitle')}</h2>
                <p className="text-foreground text-xs">
                  {t('welcomeBackMessage', { days: welcomeBack.daysAway })}
                </p>
              </div>
              {welcomeBackItems.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setReviewOpen(true)}
                  className="shrink-0"
                >
                  <Sparkles className="text-primary-ink h-4 w-4" aria-hidden="true" />
                  <span>{t('welcomeBackCta')}</span>
                </Button>
              )}
            </section>
          )}

          {/* Integrated Selected-World Hero Card with Inline Sub-Lessons (Approach 1: 1 world selected, zero scroll!) */}
          <section
            id="selected-world-panel"
            data-testid="selected-world-panel"
            className="border-border/80 bg-surface overflow-hidden rounded-[20px] border shadow-sm"
          >
            {/* Top Hero Row */}
            <div className="flex flex-col justify-between gap-4 px-5 pt-4 pb-3.5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-foreground text-xl font-extrabold tracking-tight sm:text-2xl">
                    {selectedWorldMeta.nameTh}
                  </h1>
                  {selectedWorldHasLessons ? (
                    <Badge
                      variant={
                        selectedWorldCompleted === selectedWorldLessons.length
                          ? 'success'
                          : 'neutral'
                      }
                    >
                      {t('worldProgress', {
                        completed: selectedWorldCompleted,
                        total: selectedWorldLessons.length,
                      })}
                    </Badge>
                  ) : (
                    <Badge variant="neutral">
                      {t('comingSoonBadge', { phase: selectedWorldMeta.phaseLabelTh })}
                    </Badge>
                  )}
                </div>

                <p className="text-muted-foreground text-xs sm:text-sm">
                  {selectedWorldMeta.subtitleTh}
                </p>

                {selectedWorldPrimaryLesson ? (
                  <div className="pt-1">
                    <Link
                      href={`/lesson/${selectedWorldPrimaryLesson.id}`}
                      data-testid="map-continue-cta"
                      className={cn(
                        buttonVariants({ variant: 'game3d', size: 'default' }),
                        'w-full sm:w-auto',
                      )}
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>
                        {allCompleted && selectedWorldNum === latestActiveWorldNum
                          ? t('allDoneCta')
                          : t('continueCta', {
                              world: selectedWorldPrimaryLesson.world,
                              order: selectedWorldPrimaryLesson.order,
                              title: selectedWorldPrimaryLesson.title,
                            })}
                      </span>
                    </Link>
                  </div>
                ) : selectedWorldHasLessons && !selectedWorldUnlocked && currentLesson ? (
                  <div
                    data-testid="world-locked-banner"
                    className="flex flex-wrap items-center gap-2 pt-1"
                  >
                    <span className="bg-surface-muted text-muted-foreground inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold">
                      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t('worldLockedNotice', { world: currentLesson.world })}</span>
                    </span>
                    <Link
                      href={`/lesson/${currentLesson.id}`}
                      data-testid="map-back-to-current-cta"
                      className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
                    >
                      <Play
                        className="text-primary-ink h-3.5 w-3.5 fill-current"
                        aria-hidden="true"
                      />
                      <span>
                        {t('goBackToCurrentCta', {
                          world: currentLesson.world,
                          order: currentLesson.order,
                        })}
                      </span>
                    </Link>
                  </div>
                ) : null}
              </div>

              {/* Right pixel art + emerald completion pill */}
              <div className="relative hidden shrink-0 self-end sm:block">
                <PixelWorldHeroArt world={selectedWorldNum} className="h-22 w-26" />
                <span className="absolute right-0 bottom-0.5 rounded-[8px] bg-[#007E62] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
                  {t('worldPercentComplete', { percent: selectedWorldPercent })}
                </span>
              </div>
            </div>

            {/* Compact Inline Sub-Lessons Strip inside the Hero Card (bounded height so 13-19 lesson worlds keep Map above the fold!) */}
            <div className="border-border/70 bg-background/60 border-t px-4 py-3 sm:px-5">
              {selectedWorldHasLessons ? (
                <ol
                  className={cn(
                    'grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3',
                    selectedWorldLessons.length > 6 && 'max-h-[148px] overflow-y-auto pr-1',
                  )}
                >
                  {selectedWorldLessons.map((lesson) => {
                    const info = lessonStatuses.get(lesson.id) ?? {
                      state: 'locked' as const,
                      stars: 0 as const,
                    };
                    const isLocked = info.state === 'locked';
                    const isCurrent = info.state === 'current';
                    const isDone = info.state === 'completed';
                    const isBoss = lesson.type === 'boss';

                    const tileInner = (
                      <div className="flex w-full items-center gap-2.5">
                        <div
                          aria-hidden="true"
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
                            isDone && 'border-[#00A884] bg-[#00A884] text-white',
                            isCurrent &&
                              'border-primary bg-primary ring-primary/20 text-white ring-2',
                            isLocked && 'border-border bg-surface-muted text-muted-foreground',
                            isBoss && !isLocked && 'bg-primary border-[#FDCB6E] text-white',
                          )}
                        >
                          {isLocked ? (
                            <Lock className="h-3.5 w-3.5" />
                          ) : isBoss ? (
                            <Crown className="h-4 w-4" />
                          ) : isDone ? (
                            <Check className="h-4 w-4 stroke-[3]" />
                          ) : (
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-primary-ink font-mono text-[11px] font-bold">
                              {lesson.world}.{lesson.order}
                              {isBoss ? ' • Boss' : ''}
                            </span>
                            <span
                              className={cn(
                                'text-[10px] font-bold',
                                isDone
                                  ? 'text-success-ink'
                                  : isCurrent
                                    ? 'text-primary-ink'
                                    : 'text-muted-foreground',
                              )}
                            >
                              {isDone
                                ? t('statusCompleted')
                                : isCurrent
                                  ? t('statusCurrent')
                                  : t('statusLocked')}
                            </span>
                          </div>
                          <p className="text-foreground truncate text-xs font-bold">
                            {lesson.title}
                          </p>
                          {isDone && (
                            <div className="mt-0.5 flex items-center gap-0.5">
                              <span className="sr-only">
                                {t('starsLabel', { stars: info.stars })}
                              </span>
                              {[1, 2, 3].map((starNum) => (
                                <Star
                                  key={starNum}
                                  aria-hidden="true"
                                  className={cn(
                                    'h-3 w-3',
                                    starNum <= info.stars
                                      ? 'fill-[#FDCB6E] text-[#D99100]'
                                      : 'text-border',
                                  )}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );

                    return (
                      <li key={lesson.id}>
                        {isLocked ? (
                          <div
                            aria-disabled="true"
                            data-testid={`map-node-${lesson.id}`}
                            className="border-border bg-surface-muted/50 flex min-h-[54px] items-center rounded-[12px] border border-dashed px-3 py-2"
                          >
                            {tileInner}
                          </div>
                        ) : (
                          <Link
                            href={`/lesson/${lesson.id}`}
                            data-testid={`map-node-${lesson.id}`}
                            className={cn(
                              'flex min-h-[54px] items-center rounded-[12px] border-2 px-3 py-2 transition-colors',
                              isCurrent
                                ? 'border-primary bg-primary-soft/50 hover:bg-primary-soft'
                                : 'border-border bg-surface hover:border-primary/50 hover:bg-surface-muted/40',
                            )}
                          >
                            {tileInner}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="py-1 text-xs sm:text-sm">
                  <p className="text-foreground font-bold">{t('comingSoonTitle')}</p>
                  <p className="text-muted-foreground mt-0.5 leading-relaxed">
                    {t('comingSoonDesc', {
                      world: selectedWorldMeta.nameTh,
                      phase: selectedWorldMeta.phaseLabelTh,
                    })}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Illustrated Winding Pixel Town Map — 100% locked to docs/mockups/01-world-map-complete.jpg */}
          <section
            aria-label={t('worldPathAria')}
            className="relative overflow-hidden rounded-[22px] px-2 py-2 sm:p-0"
          >
            {/* Unified 800x310 aspect-locked canvas on sm+, clean 3-column grid on mobile */}
            <div className="relative grid grid-cols-3 gap-x-2 gap-y-4 sm:block sm:aspect-[800/310] sm:w-full">
              {/* Exact smooth winding sand road from docs/mockups/01-world-map-complete.jpg */}
              <svg
                viewBox="0 0 800 310"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
              >
                <path
                  d="M 88 118 Q 148 84, 212 84 C 282 84, 282 158, 224 176 C 188 188, 194 222, 212 222 L 332 222 C 394 222, 384 72, 452 72 Q 512 72, 572 88 L 572 222 L 704 222 L 704 88"
                  stroke="#E8D8BC"
                  strokeWidth="28"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 88 118 Q 148 84, 212 84 C 282 84, 282 158, 224 176 C 188 188, 194 222, 212 222 L 332 222 C 394 222, 384 72, 452 72 Q 512 72, 572 88 L 572 222 L 704 222 L 704 88"
                  stroke="#F4E8D2"
                  strokeWidth="22"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Exact mountains, trees & rock mounds from docs/mockups/01-world-map-complete.jpg (zero node overlap) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 hidden sm:block"
              >
                {/* Top-left 3-peak pastel peach/lavender mountains above World 0 */}
                <PixelMountainRange
                  data-map-prop="true"
                  tone="peach"
                  className="absolute top-0 left-[1%] h-10 w-28 opacity-90"
                />

                {/* Top-right pastel lavender mountains above World 5–8 */}
                <PixelMountainRange
                  data-map-prop="true"
                  tone="lavender"
                  className="absolute top-0 left-[73%] h-9 w-24 opacity-85"
                />

                {/* Top-left pine tree next to peach mountains */}
                <div data-map-prop="true" className="absolute top-[18%] left-[2%]">
                  <PixelPineTree variant="emerald" className="h-8 w-6" />
                </div>

                {/* Top-center small pine tree between World 1 & World 4 */}
                <div data-map-prop="true" className="absolute top-[11%] left-[41.5%]">
                  <PixelPineTree variant="mint" className="h-7 w-5" />
                </div>

                {/* Top-right small pine tree beside World 8 */}
                <div data-map-prop="true" className="absolute top-[19%] right-[1.5%]">
                  <PixelPineTree variant="emerald" className="h-7 w-5" />
                </div>

                {/* Bottom-left twin pixel pine trees in open meadow */}
                <div
                  data-map-prop="true"
                  className="absolute bottom-[6%] left-[5%] flex items-end gap-2.5"
                >
                  <PixelPineTree variant="emerald" className="h-10 w-7" />
                  <PixelPineTree variant="mint" className="mb-1.5 h-8 w-6" />
                </div>

                {/* Center-left pixel rock mound in pocket between World 1, 2 & 3 */}
                <div data-map-prop="true" className="absolute top-[51%] left-[33.5%]">
                  <PixelRockMound className="h-3.5 w-7" />
                </div>

                {/* Bottom-center pixel rock mound + tiny sprout between World 3 & World 6 */}
                <div
                  data-map-prop="true"
                  className="absolute bottom-[5%] left-[53%] flex items-end gap-1.5"
                >
                  <PixelRockMound className="h-4 w-8" />
                  <PixelPineTree variant="emerald" className="h-6 w-4" />
                </div>
              </div>

              {/* Single DOM 9 World Nodes locked to exact road centers */}
              {WORLD_METADATA.map((meta) => renderWorldNode(meta.world))}
            </div>
          </section>
        </div>

        {/* RIGHT SIDEBAR (4 cols): Weekly League + Colorful Ribbon Badges + Nong Bit Bubble (D-09 mockup 01) */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-4">
          {/* Card 1: Weekly League */}
          <section className="border-border/80 bg-surface rounded-[20px] border p-4 shadow-sm">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h2 className="text-foreground text-base font-extrabold">{t('leagueTitle')}</h2>
              <Badge variant="neutral">
                {hasLiveLeaderboard ? t('leagueLiveTag') : t('leaguePracticeTag')}
              </Badge>
            </div>

            {leaderboardOptOut && (
              <p
                data-testid="leaderboard-optout-note"
                className="bg-background text-muted-foreground mb-2 rounded-[10px] px-2.5 py-1.5 text-[11px] leading-snug"
              >
                {t('leagueOptedOutNote')}
              </p>
            )}

            <ol className="space-y-1">
              {leagueRows.map((entry, idx) => (
                <li
                  key={entry.id}
                  className={cn(
                    'flex items-center justify-between gap-2.5 rounded-[10px] px-2.5 py-1.5 text-sm',
                    entry.isUser ? 'bg-primary-soft/70 font-bold' : idx === 0 && 'bg-background',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-foreground w-4 font-mono text-xs font-bold">
                      {idx + 1}
                    </span>
                    <span
                      aria-hidden="true"
                      className="bg-surface border-border flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm shadow-2xs"
                    >
                      {entry.emoji}
                    </span>
                    <span className="text-foreground truncate text-xs font-semibold sm:text-sm">
                      {entry.name}
                    </span>
                  </div>
                  <span className="text-foreground shrink-0 font-mono text-xs font-bold">
                    {entry.xp.toLocaleString()} XP
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {/* Card 2: Earned Badges (Colorful Pixel Ribbons Grid) */}
          <section className="border-border/80 bg-surface rounded-[20px] border p-4 shadow-sm">
            <h2 className="text-foreground mb-2.5 text-base font-extrabold">
              {t('badgesSectionTitle', {
                earned: earnedBadges.length,
                total: BADGE_DEFINITIONS.length,
              })}
            </h2>

            <div className="grid grid-cols-3 gap-2">
              {BADGE_DEFINITIONS.map((badge, index) => {
                const unlocked = earnedSet.has(badge.id);
                return (
                  <div
                    key={badge.id}
                    data-testid={`badge-card-${badge.id}`}
                    title={`${badge.nameTh} — ${badge.descriptionTh}`}
                    className="flex flex-col items-center text-center"
                  >
                    <PixelBadgeRibbon
                      index={index}
                      icon={badge.icon}
                      unlocked={unlocked}
                      className="h-14 w-12"
                    />
                    <p
                      className={cn(
                        'mt-0.5 text-[11px] leading-tight font-bold',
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

          {/* Card 3: Nong Bit Speech Bubble Helper */}
          <section className="flex items-center gap-3">
            <NongBitMascot
              className="h-11 w-11 shrink-0 drop-shadow-xs"
              mood={allCompleted ? 'celebrate' : 'happy'}
            />
            <div className="border-border/80 bg-surface min-w-0 flex-1 rounded-[16px] border px-3.5 py-2.5 shadow-sm">
              <p className="text-foreground text-xs leading-snug font-bold sm:text-sm">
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
