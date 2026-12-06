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
  Coins,
  Flame,
  LogOut,
  Mail,
  MessageCircle,
  Monitor,
  Shield,
  Sparkles,
  Store,
  Target,
  Trophy,
  User,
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
  const coins = useGameStore((s) => s.coins);
  const streak = useGameStore((s) => s.streak);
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

  const handleSignOut = async () => {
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

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        {/* Top Hero Profile Banner Card (D-09 Pixel Town cohesive style) */}
        <section className="border-border/80 bg-surface overflow-hidden rounded-[24px] border-2 shadow-sm">
          {/* Adventure Purple Header Strip */}
          <div className="bg-gradient-to-r from-[#6C5CE7] via-[#5B4AD1] to-[#4837BA] px-5 py-4 text-white sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  {t('title')}
                </h1>
                <p className="mt-0.5 text-xs text-[#EFEAFF] sm:text-sm">{t('subtitle')}</p>
              </div>
              <Link
                href="/map"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#3B2E9F] px-4 text-sm font-bold text-white transition-colors hover:bg-[#31258A]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t('backToMap')}</span>
              </Link>
            </div>
          </div>

          {/* Crisp White Profile Summary Strip */}
          <div className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-4">
              <div
                aria-hidden="true"
                className="bg-primary-soft ring-primary/25 flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-3xl shadow-xs ring-4"
              >
                {activeAvatar.emoji}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-foreground truncate text-lg font-extrabold">
                    {displayName.trim() || authUser?.displayName || t('guestDisplayName')}
                  </p>
                  {authUser ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#007E62] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Cloud className="h-3 w-3" aria-hidden="true" />
                      <span>{t('cloudSyncedBadge')}</span>
                    </span>
                  ) : (
                    <span className="bg-surface-muted text-foreground inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                      <span>{t('guestModeBadge')}</span>
                    </span>
                  )}
                </div>

                <p className="text-muted-foreground text-xs font-semibold">
                  {tTopBar('levelLabel', { level: progress.level, rank: rank.titleTh })}
                </p>

                <div className="flex items-center gap-2">
                  <div className="bg-primary-soft h-2 w-32 overflow-hidden rounded-full">
                    <div
                      className="bg-primary h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(8, progress.percent)}%` }}
                    />
                  </div>
                  <span className="text-muted-foreground font-mono text-[11px] font-bold">
                    {progress.percent}%
                  </span>
                </div>
              </div>
            </div>

            {/* 4 Quick Stat Mini-Pills */}
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <div className="bg-background border-border inline-flex items-center gap-1.5 rounded-[12px] border px-3 py-2 text-xs font-bold">
                <Trophy className="text-primary-ink h-4 w-4" aria-hidden="true" />
                <span>{t('statXp', { xp })}</span>
              </div>
              <div className="bg-background border-border inline-flex items-center gap-1.5 rounded-[12px] border px-3 py-2 text-xs font-bold">
                <Coins className="h-4 w-4 text-[#B87A00]" aria-hidden="true" />
                <span>{t('statCoins', { coins })}</span>
              </div>
              <div className="bg-background border-border inline-flex items-center gap-1.5 rounded-[12px] border px-3 py-2 text-xs font-bold">
                <Flame className="h-4 w-4 fill-[#FF9F43] text-[#E17055]" aria-hidden="true" />
                <span>{t('statStreak', { days: streak.current })}</span>
              </div>
              <div className="bg-background border-border inline-flex items-center gap-1.5 rounded-[12px] border px-3 py-2 text-xs font-bold">
                <CheckCircle2 className="text-success-ink h-4 w-4" aria-hidden="true" />
                <span>{t('statLessons', { count: completedLessonsCount })}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Guest Upgrade Invite Banner */}
        {!authUser && (
          <section
            data-testid="settings-guest-banner"
            className="border-primary/30 bg-primary-soft/60 flex flex-col justify-between gap-4 rounded-[20px] border-2 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3.5">
              <NongBitMascot className="h-12 w-12 shrink-0" mood="happy" />
              <div className="space-y-1">
                <h2 className="text-primary-ink text-base font-extrabold">{t('guestCardTitle')}</h2>
                <p className="text-foreground text-xs leading-relaxed sm:text-sm">
                  {t('guestCardDesc')}
                </p>
              </div>
            </div>
            <Link
              href="/login"
              data-testid="settings-login-link"
              className={cn(
                buttonVariants({ variant: 'game3d', size: 'default' }),
                'shrink-0 rounded-[14px]',
              )}
            >
              <Cloud className="h-4 w-4" aria-hidden="true" />
              <span>{t('guestLoginCta')}</span>
            </Link>
          </section>
        )}

        {/* Main 2-Column Settings Grid */}
        <form onSubmit={handleSave} className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT COLUMN (7 cols): Profile + Avatar + Learning Goal (FX-03) */}
          <div className="space-y-5 lg:col-span-7">
            {/* Profile & Avatar Card */}
            <section className="border-border/80 bg-surface space-y-5 rounded-[22px] border-2 p-5 shadow-xs sm:p-6">
              <div className="flex items-start gap-3">
                <span className="bg-primary-soft text-primary-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]">
                  <User className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-foreground text-base font-extrabold">
                    {t('profileSectionTitle')}
                  </h2>
                  <p className="text-muted-foreground text-xs">{t('profileSectionDesc')}</p>
                </div>
              </div>

              {authUser && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="settings-display-name"
                      className="text-foreground mb-1.5 block text-xs font-bold"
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
                      className="border-border bg-background text-foreground focus:border-primary focus:bg-surface min-h-[46px] w-full rounded-[12px] border-2 px-3.5 text-sm font-medium transition-colors focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="text-foreground mb-1.5 block text-xs font-bold">
                      {t('emailLabel')}
                    </span>
                    <div
                      data-testid="settings-email-value"
                      className="border-border bg-surface-muted/70 text-muted-foreground flex min-h-[46px] items-center gap-2 rounded-[12px] border-2 px-3.5 text-sm"
                    >
                      <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{authUser.email}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <p className="text-foreground text-xs font-bold">{t('avatarLabel')}</p>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {AVATAR_OPTIONS.map((av) => {
                    const selected = avatarId === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setAvatarId(av.id)}
                        className={cn(
                          'relative flex min-h-[82px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[16px] border-2 p-2.5 text-center transition-all hover:-translate-y-0.5',
                          selected
                            ? 'border-primary bg-primary-soft text-primary-ink shadow-sm'
                            : 'border-border bg-background text-foreground hover:border-primary/40',
                        )}
                      >
                        {selected && (
                          <span
                            aria-hidden="true"
                            className="bg-primary absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full text-white"
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        )}
                        <span aria-hidden="true" className="text-3xl">
                          {av.emoji}
                        </span>
                        <span className="text-[11px] leading-tight font-bold">{av.labelTh}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Learning Goal & Daily Rhythm Card (FX-03) */}
            <section className="border-border/80 bg-surface space-y-5 rounded-[22px] border-2 p-5 shadow-xs sm:p-6">
              <div className="flex items-start gap-3">
                <span className="bg-primary-soft text-primary-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]">
                  <Target className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-foreground text-base font-extrabold">
                    {t('goalSectionTitle')}
                  </h2>
                  <p className="text-muted-foreground text-xs">{t('goalSectionDesc')}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-foreground text-xs font-bold">{t('goalLabel')}</p>
                <div className="grid gap-2.5 sm:grid-cols-3">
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
                          'relative flex min-h-[84px] cursor-pointer flex-col items-start justify-between gap-2 rounded-[16px] border-2 p-3.5 text-left transition-all hover:-translate-y-0.5',
                          selected
                            ? 'border-primary bg-primary-soft text-primary-ink shadow-xs'
                            : 'border-border bg-background text-foreground hover:border-primary/40',
                        )}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            className={cn(
                              'flex h-8 w-8 items-center justify-center rounded-[10px]',
                              selected ? 'bg-primary text-white' : 'bg-surface text-primary-ink',
                            )}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          {selected && (
                            <span
                              aria-hidden="true"
                              className="bg-primary flex h-5 w-5 items-center justify-center rounded-full text-white"
                            >
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="text-xs leading-snug font-bold sm:text-sm">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-foreground text-xs font-bold">{t('dailyMinutesLabel')}</p>
                <div className="bg-background border-border grid grid-cols-3 gap-2 rounded-[16px] border p-1.5">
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
                          'min-h-[44px] cursor-pointer rounded-[12px] px-2.5 py-2 text-center text-xs font-bold transition-all sm:text-sm',
                          selected
                            ? 'bg-primary text-white shadow-sm'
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

          {/* RIGHT COLUMN (5 cols): Notifications (FX-25) + Privacy (NX-26) + Save */}
          <div className="space-y-5 lg:col-span-5">
            {/* Notification Preferences Card (FX-25) */}
            <section className="border-border/80 bg-surface space-y-4 rounded-[22px] border-2 p-5 shadow-xs sm:p-6">
              <div className="flex items-start gap-3">
                <span className="bg-warning-soft text-warning-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]">
                  <Bell className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-foreground text-base font-extrabold">
                    {t('notificationsSectionTitle')}
                  </h2>
                  <p className="text-muted-foreground text-xs">{t('notificationsHelper')}</p>
                </div>
              </div>

              {/* Accessible Toggle Switch (native checkbox styled as modern pill switch) */}
              <label className="border-border bg-background flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-[16px] border-2 px-4 py-3">
                <div className="min-w-0">
                  <span className="text-foreground block text-sm font-bold">
                    {t('notificationsEnabled')}
                  </span>
                  <span className="text-muted-foreground mt-0.5 block text-xs">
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
              <div className="space-y-2">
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="settings-notif-time"
                    className="text-foreground mb-1.5 flex items-center gap-1 text-xs font-bold"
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
                    className="text-foreground mb-1.5 block text-xs font-bold"
                  >
                    {t('maxPerDayLabel')}
                  </label>
                  <select
                    id="settings-notif-max"
                    value={notif.maxPerDay}
                    onChange={(e) =>
                      setNotif((prev) => ({ ...prev, maxPerDay: Number(e.target.value) }))
                    }
                    className="border-border bg-background text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 px-3 text-sm font-semibold focus:outline-none"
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

            {/* Privacy & Leaderboard Opt-Out Card (NX-26) */}
            <section className="border-border/80 bg-surface space-y-3.5 rounded-[22px] border-2 p-5 shadow-xs sm:p-6">
              <div className="flex items-start gap-3">
                <span className="bg-success-soft text-success-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]">
                  <Shield className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-foreground self-center text-base font-extrabold">
                  {t('privacySectionTitle')}
                </h2>
              </div>

              <label className="border-border bg-background flex min-h-[60px] cursor-pointer items-center justify-between gap-3 rounded-[16px] border-2 px-4 py-3">
                <div className="min-w-0">
                  <span className="text-foreground block text-sm font-bold">
                    {t('leaderboardOptOutLabel')}
                  </span>
                  <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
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
                    className="bg-border peer-focus-visible:ring-primary peer-checked:bg-primary h-7 w-12 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
                  />
                </span>
              </label>
            </section>

            {/* Save Action Card */}
            <div className="space-y-3">
              {statusMessage && (
                <div
                  role="status"
                  data-testid="settings-save-status"
                  className="border-success/40 bg-success-soft text-success-ink flex items-center gap-2.5 rounded-[14px] border-2 px-4 py-3 text-sm font-bold"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>
                    {statusMessage === 'saved' ? t('savedMessage') : t('saveRetryMessage')}
                  </span>
                </div>
              )}

              <Button
                type="submit"
                variant="game3d"
                size="lg"
                disabled={saving}
                data-testid="settings-save-btn"
                className="w-full rounded-[16px]"
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <span>{saving ? t('savingButton') : t('saveButton')}</span>
              </Button>
            </div>

            {/* Session Sign Out Card */}
            {authUser && (
              <section className="border-border/80 bg-surface flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 p-4 sm:px-5">
                <div className="min-w-0">
                  <h2 className="text-foreground text-sm font-extrabold">
                    {t('accountActionsTitle')}
                  </h2>
                  <p className="text-muted-foreground text-xs">{t('accountActionsDesc')}</p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="default"
                  onClick={handleSignOut}
                  data-testid="settings-signout-btn"
                  className="rounded-[12px]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{t('signOutButton')}</span>
                </Button>
              </section>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}
