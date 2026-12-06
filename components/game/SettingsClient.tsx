'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  LogOut,
  Mail,
  MessageCircle,
  Monitor,
  Shield,
  Sparkles,
  Store,
  Target,
  User,
  X,
} from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { GameTopBar } from '@/components/game/GameTopBar';
import { Button, buttonVariants } from '@/components/ui/button';
import { NongBitMascot } from '@/components/ui/pixel-mascot';
import { AVATAR_OPTIONS, getAvatarById, getRankForLevel } from '@/lib/game/level';
import { getLevelProgress } from '@/lib/game/xp';
import type { NotificationPrefs } from '@/lib/server/gameRepository';
import { useGameStore, type LearningGoal } from '@/lib/store/gameStore';
import { clearSyncQueue, sendOrQueueSyncAction } from '@/lib/store/syncQueue';
import { cn } from '@/lib/utils';

export function SettingsClient() {
  const queryClient = useQueryClient();
  const t = useTranslations('game.settings');
  const tOnboarding = useTranslations('game.onboarding');
  const tTopBar = useTranslations('game.topBar');

  const authUser = useGameStore((s) => s.authUser);
  const xp = useGameStore((s) => s.xp);
  const completedLessonsCount = useGameStore(
    (s) => Object.values(s.lessonProgress).filter((p) => p.status === 'completed').length,
  );
  const profile = useGameStore((s) => s.profile);
  const storedNotif = useGameStore((s) => s.notificationPrefs);
  const storedOptOut = useGameStore((s) => s.leaderboardOptOut);
  const updateAccountSettingsLocal = useGameStore((s) => s.updateAccountSettingsLocal);
  const hydrateFromServerSnapshot = useGameStore((s) => s.hydrateFromServerSnapshot);
  const clearAuthUser = useGameStore((s) => s.clearAuthUser);
  const setSyncStatus = useGameStore((s) => s.setSyncStatus);

  const [displayName, setDisplayName] = useState(authUser?.displayName ?? '');
  const [avatarId, setAvatarId] = useState(profile.avatarId);
  const [goal, setGoal] = useState<LearningGoal | null>(profile.goal);
  const [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes);
  const [notif, setNotif] = useState<NotificationPrefs>(storedNotif);
  const [leaderboardOptOut, setLeaderboardOptOut] = useState(storedOptOut);

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<'saved' | 'queued' | null>(null);
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setDisplayName(authUser?.displayName ?? '');
    setAvatarId(profile.avatarId);
    setGoal(profile.goal);
    setDailyMinutes(profile.dailyMinutes);
    setNotif(storedNotif);
    setLeaderboardOptOut(storedOptOut);
  }, [
    authUser?.displayName,
    profile.avatarId,
    profile.goal,
    profile.dailyMinutes,
    storedNotif,
    storedOptOut,
  ]);

  const progress = getLevelProgress(xp);
  const rank = getRankForLevel(progress.level);
  const activeAvatar = getAvatarById(avatarId);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    const trimmedName = displayName.trim() || authUser?.displayName || 'นักผจญภัยโค้ด';

    // Optimistic local update (NX-05)
    updateAccountSettingsLocal({
      displayName: trimmedName,
      avatarId,
      goal,
      dailyMinutes,
      notificationPrefs: notif,
      leaderboardOptOut,
    });

    if (!authUser) {
      setSaving(false);
      setStatusMessage('saved');
      return;
    }

    setSyncStatus('syncing');
    const res = await sendOrQueueSyncAction({
      type: 'profile',
      payload: {
        displayName: trimmedName,
        avatar: avatarId,
        goal,
        dailyMinutes,
        notificationPrefs: notif,
        leaderboardOptOut,
      },
    });

    if (res.ok && res.snapshot) {
      hydrateFromServerSnapshot(res.snapshot);
      queryClient.setQueryData(['me'], { authenticated: true, snapshot: res.snapshot });
      await queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      setSyncStatus('synced');
      setStatusMessage('saved');
    } else if (res.networkError) {
      setSyncStatus('offline_queued');
      setStatusMessage('queued');
    } else {
      setSyncStatus('synced');
      setStatusMessage('saved');
    }

    setSaving(false);
  };

  useEffect(() => {
    if (!signOutModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !signingOut) {
        setSignOutModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [signOutModalOpen, signingOut]);

  const handleConfirmSignOut = async () => {
    setSigningOut(true);
    clearSyncQueue();
    clearAuthUser();
    await signOut({ callbackUrl: '/map' });
  };

  const goalOptions = [
    { id: 'build-shop' as const, label: tOnboarding('goalShop'), icon: Store },
    { id: 'career-switch' as const, label: tOnboarding('goalCareer'), icon: Briefcase },
    { id: 'fun-hobby' as const, label: tOnboarding('goalHobby'), icon: Sparkles },
  ];

  const channelOptions = [
    { id: 'email' as const, label: t('channelEmail'), icon: Mail },
    { id: 'web' as const, label: t('channelWeb'), icon: Monitor },
    { id: 'line' as const, label: t('channelLine'), icon: MessageCircle },
  ];

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <GameTopBar variant="map" />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-3.5 px-4 pt-3.5 pb-24 sm:px-6">
        {/* Compact Single-Row Profile Hero Bar (keeps entire Settings above the fold on 1280x720!) */}
        <section className="overflow-hidden rounded-[20px] bg-gradient-to-r from-[#6C5CE7] via-[#5B4AD1] to-[#4837BA] px-4 py-3 text-white shadow-sm sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Avatar + Name + Cloud Badge + Level */}
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#3B2E9F] text-2xl shadow-inner ring-2 ring-[#FDCB6E]/70"
              >
                {activeAvatar.emoji}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-lg leading-tight font-extrabold text-white">
                    {t('title')}
                  </h1>
                  {authUser ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#007E62] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Cloud className="h-3 w-3" aria-hidden="true" />
                      <span>{t('cloudSyncedBadge')}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-[#3B2E9F] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {t('guestModeBadge')}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#EFEAFF]">
                  <span className="font-bold text-white">
                    {displayName.trim() || authUser?.displayName || t('guestDisplayName')}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>
                    {tTopBar('levelLabel', { level: progress.level, rank: rank.titleTh })}
                  </span>
                  <span aria-hidden="true">•</span>
                  <span>{t('statLessons', { count: completedLessonsCount })}</span>
                </div>
              </div>
            </div>

            {/* Right: Clean Navigation & Session Actions only (no duplicate XP/Coins/Streak from TopBar) */}
            <div className="flex items-center gap-2.5">
              <Link
                href="/map"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#4837BA] shadow-xs transition-colors hover:bg-[#F5F3FF] sm:text-sm"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t('backToMap')}</span>
              </Link>

              {authUser && (
                <button
                  type="button"
                  onClick={() => setSignOutModalOpen(true)}
                  data-testid="settings-signout-btn"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-[#3B2E9F] px-4 text-xs font-bold text-white transition-colors hover:bg-[#2F2483] sm:text-sm"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{t('signOutButton')}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Compact Guest Upgrade Strip */}
        {!authUser && (
          <section
            data-testid="settings-guest-banner"
            className="border-primary/30 bg-primary-soft/60 flex flex-col justify-between gap-3 rounded-[16px] border-2 px-4 py-3 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-3">
              <NongBitMascot className="h-10 w-10 shrink-0" mood="happy" />
              <div className="min-w-0">
                <h2 className="text-primary-ink text-sm font-extrabold">{t('guestCardTitle')}</h2>
                <p className="text-foreground text-xs leading-snug">{t('guestCardDesc')}</p>
              </div>
            </div>
            <Link
              href="/login"
              data-testid="settings-login-link"
              className={cn(
                buttonVariants({ variant: 'game3d', size: 'sm' }),
                'shrink-0 rounded-[12px]',
              )}
            >
              <Cloud className="h-4 w-4" aria-hidden="true" />
              <span>{t('guestLoginCta')}</span>
            </Link>
          </section>
        )}

        {/* Balanced Compact 2-Column Settings Grid (zero scrolling needed on 1280x720!) */}
        <form
          id="settings-form"
          onSubmit={handleSave}
          className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-start"
        >
          {/* LEFT COLUMN (7 cols): Profile + Avatar + Learning Goal (FX-03) */}
          <div className="space-y-3.5 lg:col-span-7">
            {/* Card 1: Profile & Avatar */}
            <section className="border-border/80 bg-surface space-y-3 rounded-[20px] border-2 p-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="bg-primary-soft text-primary-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-foreground text-sm font-extrabold sm:text-base">
                    {t('profileSectionTitle')}
                  </h2>
                  <p className="text-muted-foreground text-xs">{t('profileSectionDesc')}</p>
                </div>
              </div>

              {authUser && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="settings-display-name"
                      className="text-foreground mb-1 block text-xs font-bold"
                    >
                      {t('displayNameLabel')}
                    </label>
                    <input
                      id="settings-display-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t('displayNamePlaceholder')}
                      data-testid="settings-display-name-input"
                      className="border-border bg-background text-foreground focus:border-primary focus:bg-surface min-h-[44px] w-full rounded-[12px] border-2 px-3 text-sm font-medium transition-colors focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="text-foreground mb-1 block text-xs font-bold">
                      {t('emailLabel')}
                    </span>
                    <div
                      data-testid="settings-email-value"
                      className="border-border bg-surface-muted/70 text-muted-foreground flex min-h-[44px] items-center gap-2 rounded-[12px] border-2 px-3 text-sm"
                    >
                      <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{authUser.email}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-foreground text-xs font-bold">{t('avatarLabel')}</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {AVATAR_OPTIONS.map((av) => {
                    const selected = avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setAvatarId(av.id)}
                        className={cn(
                          'relative flex min-h-[58px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[14px] border-2 px-2 py-1.5 text-center transition-all hover:-translate-y-0.5',
                          selected
                            ? 'border-primary bg-primary-soft text-primary-ink shadow-xs'
                            : 'border-border bg-background text-foreground hover:border-primary/40',
                        )}
                      >
                        {selected && (
                          <span
                            aria-hidden="true"
                            className="bg-primary absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full text-white"
                          >
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}
                        <span aria-hidden="true" className="text-2xl leading-none">
                          {av.emoji}
                        </span>
                        <span className="text-[11px] leading-tight font-bold">{av.labelTh}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Card 2: Learning Goal & Daily Rhythm (FX-03) */}
            <section
              data-testid="settings-goal-section"
              className="border-border/80 bg-surface space-y-3 rounded-[20px] border-2 p-4 shadow-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="bg-primary-soft text-primary-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]">
                  <Target className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-foreground text-sm font-extrabold sm:text-base">
                    {t('goalSectionTitle')}
                  </h2>
                  <p className="text-muted-foreground text-xs">{t('goalSectionDesc')}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-foreground text-xs font-bold">{t('goalLabel')}</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {goalOptions.map((opt) => {
                    const Icon = opt.icon;
                    const selected = goal === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setGoal(opt.id)}
                        className={cn(
                          'flex min-h-[54px] cursor-pointer items-center gap-2.5 rounded-[14px] border-2 px-3 py-2 text-left transition-colors',
                          selected
                            ? 'border-primary bg-primary-soft text-primary-ink shadow-xs'
                            : 'border-border bg-background text-foreground hover:border-primary/40',
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px]',
                            selected ? 'bg-primary text-white' : 'bg-surface text-primary-ink',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="text-xs leading-snug font-bold">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-foreground text-xs font-bold">{t('dailyMinutesLabel')}</p>
                <div className="bg-background border-border grid grid-cols-3 gap-1.5 rounded-[14px] border p-1">
                  {(
                    [
                      { value: 5, label: tOnboarding('min5') },
                      { value: 10, label: tOnboarding('min10') },
                      { value: 15, label: tOnboarding('min15') },
                    ] as const
                  ).map((opt) => {
                    const selected = dailyMinutes === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setDailyMinutes(opt.value)}
                        className={cn(
                          'min-h-[44px] cursor-pointer rounded-[10px] px-2 py-1.5 text-center text-xs font-bold transition-all sm:text-sm',
                          selected
                            ? 'bg-primary text-white shadow-xs'
                            : 'text-foreground hover:bg-surface',
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (5 cols): Notifications (FX-25) + Privacy (NX-26) */}
          <div className="space-y-3.5 lg:col-span-5">
            {/* Card 3: Notification Preferences (FX-25) */}
            <section className="border-border/80 bg-surface space-y-3 rounded-[20px] border-2 p-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="bg-warning-soft text-warning-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-foreground text-sm font-extrabold sm:text-base">
                    {t('notificationsSectionTitle')}
                  </h2>
                  <p className="text-muted-foreground text-xs">{t('notificationsHelper')}</p>
                </div>
              </div>

              {/* Accessible Toggle Switch */}
              <label className="border-border bg-background flex min-h-[50px] cursor-pointer items-center justify-between gap-3 rounded-[14px] border-2 px-3.5 py-2">
                <div className="min-w-0">
                  <span className="text-foreground block text-xs font-bold sm:text-sm">
                    {t('notificationsEnabled')}
                  </span>
                  <span className="text-muted-foreground block text-[11px]">
                    {t('notificationsEnabledDesc')}
                  </span>
                </div>
                <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
                  <input
                    type="checkbox"
                    checked={notif.enabled}
                    onChange={(e) => setNotif((prev) => ({ ...prev, enabled: e.target.checked }))}
                    data-testid="settings-notif-enabled"
                    className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className="bg-border peer-focus-visible:ring-primary h-7 w-12 rounded-full transition-colors peer-checked:bg-[#007E62] peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
                  />
                </span>
              </label>

              {/* Channel Pill Selector */}
              <div className="space-y-1.5">
                <span className="text-foreground block text-xs font-bold">{t('channelLabel')}</span>
                <div className="grid grid-cols-3 gap-2">
                  {channelOptions.map((ch) => {
                    const Icon = ch.icon;
                    const selected = notif.channel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setNotif((prev) => ({ ...prev, channel: ch.id }))}
                        className={cn(
                          'flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[12px] border-2 px-2 text-xs font-bold transition-colors',
                          selected
                            ? 'border-primary bg-primary-soft text-primary-ink'
                            : 'border-border bg-background text-foreground hover:border-primary/40',
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{ch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time + Max Per Day */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="settings-notif-time"
                    className="text-foreground mb-1 flex items-center gap-1 text-xs font-bold"
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('timeLabel')}</span>
                  </label>
                  <input
                    id="settings-notif-time"
                    type="time"
                    value={notif.time}
                    onChange={(e) => setNotif((prev) => ({ ...prev, time: e.target.value }))}
                    className="border-border bg-background text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 px-3 text-sm font-semibold focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-notif-max"
                    className="text-foreground mb-1 block text-xs font-bold"
                  >
                    {t('maxPerDayLabel')}
                  </label>
                  <select
                    id="settings-notif-max"
                    value={notif.maxPerDay}
                    onChange={(e) =>
                      setNotif((prev) => ({ ...prev, maxPerDay: Number(e.target.value) }))
                    }
                    className="border-border bg-background text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 px-2.5 text-xs font-semibold focus:outline-none sm:text-sm"
                  >
                    {[1, 2, 3].map((count) => (
                      <option key={count} value={count}>
                        {t('maxPerDayOption', { count })}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Card 4: Privacy & Leaderboard Opt-Out (NX-26) */}
            <section
              data-testid="settings-privacy-section"
              className="border-border/80 bg-surface space-y-2.5 rounded-[20px] border-2 p-4 shadow-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="bg-success-soft text-success-ink flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]">
                  <Shield className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-foreground text-sm font-extrabold sm:text-base">
                  {t('privacySectionTitle')}
                </h2>
              </div>

              <label className="border-border bg-background flex min-h-[54px] cursor-pointer items-center justify-between gap-3 rounded-[14px] border-2 px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="text-foreground block text-xs font-bold sm:text-sm">
                    {t('leaderboardOptOutLabel')}
                  </span>
                  <span className="text-muted-foreground block text-[11px] leading-snug">
                    {t('leaderboardOptOutDesc')}
                  </span>
                </div>
                <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
                  <input
                    type="checkbox"
                    checked={leaderboardOptOut}
                    onChange={(e) => setLeaderboardOptOut(e.target.checked)}
                    data-testid="settings-leaderboard-optout"
                    className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  />
                  <span
                    aria-hidden="true"
                    className="bg-border peer-checked:bg-primary peer-focus-visible:ring-primary h-7 w-12 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
                  />
                </span>
              </label>
            </section>
          </div>
        </form>
      </main>

      {/* Always-Visible Sticky Bottom Save Bar (matches LessonPlayer ergonomics!) */}
      <footer className="border-border/80 bg-surface/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 py-2.5 shadow-sm backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            {statusMessage ? (
              <div
                role="status"
                data-testid="settings-save-status"
                className="text-success-ink inline-flex items-center gap-2 text-xs font-bold sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {statusMessage === 'saved' ? t('savedMessage') : t('saveRetryMessage')}
                </span>
              </div>
            ) : (
              <p className="text-muted-foreground hidden text-xs sm:block">{t('subtitle')}</p>
            )}
          </div>

          <Button
            type="submit"
            form="settings-form"
            variant="game3d"
            size="default"
            disabled={saving}
            data-testid="settings-save-btn"
            className="shrink-0 rounded-[14px] px-6"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? t('savingButton') : t('saveButton')}</span>
          </Button>
        </div>
      </footer>

      {/* Sign Out Confirmation Popup */}
      {signOutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-modal-title"
          data-testid="signout-confirm-modal"
          onClick={() => {
            if (!signingOut) setSignOutModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="border-border bg-surface relative w-full max-w-md rounded-[24px] border-2 p-6 shadow-2xl"
          >
            <button
              type="button"
              disabled={signingOut}
              onClick={() => setSignOutModalOpen(false)}
              aria-label={t('signOutCloseAria')}
              className="text-muted-foreground hover:bg-surface-muted absolute top-3 right-3 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="bg-primary-soft ring-primary/20 flex h-16 w-16 items-center justify-center rounded-full p-2 ring-4">
                <NongBitMascot className="h-12 w-12" mood="happy" />
              </div>

              <h2
                id="signout-modal-title"
                className="text-foreground mt-4 text-xl font-extrabold tracking-tight"
              >
                {t('signOutModalTitle')}
              </h2>

              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                {t('signOutModalDesc')}
              </p>

              <div className="mt-6 grid w-full grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="default"
                  disabled={signingOut}
                  onClick={() => setSignOutModalOpen(false)}
                  data-testid="signout-cancel-btn"
                  className="rounded-[14px]"
                >
                  {t('signOutCancel')}
                </Button>

                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleConfirmSignOut}
                  data-testid="signout-confirm-btn"
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[#B83B28] px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#9E3120] disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{signingOut ? t('signOutLoading') : t('signOutConfirm')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
