'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bell, CheckCircle2, Cloud, LogOut, Shield, Target, User } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { GameTopBar } from '@/components/game/GameTopBar';
import { Button, buttonVariants } from '@/components/ui/button';
import { AVATAR_OPTIONS } from '@/lib/game/level';
import type { NotificationPrefs } from '@/lib/server/gameRepository';
import { useGameStore, type LearningGoal } from '@/lib/store/gameStore';
import { clearSyncQueue, sendOrQueueSyncAction } from '@/lib/store/syncQueue';
import { cn } from '@/lib/utils';

export function SettingsClient() {
  const queryClient = useQueryClient();
  const t = useTranslations('game.settings');
  const tOnboarding = useTranslations('game.onboarding');

  const authUser = useGameStore((s) => s.authUser);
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

  // Sync local form state once server snapshot hydrates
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

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <GameTopBar variant="map" />

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-foreground text-2xl font-extrabold tracking-tight">{t('title')}</h1>
            <p className="text-muted-foreground mt-1 text-sm">{t('subtitle')}</p>
          </div>
          <Link
            href="/map"
            className="border-border bg-surface text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('backToMap')}</span>
          </Link>
        </div>

        {!authUser && (
          <section
            data-testid="settings-guest-banner"
            className="border-primary/30 bg-primary-soft/50 flex flex-col justify-between gap-3 rounded-[16px] border-2 p-5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <h2 className="text-primary-ink text-base font-extrabold">{t('guestCardTitle')}</h2>
              <p className="text-foreground text-xs leading-relaxed sm:text-sm">
                {t('guestCardDesc')}
              </p>
            </div>
            <Link
              href="/login"
              data-testid="settings-login-link"
              className={cn(buttonVariants({ variant: 'game3d', size: 'default' }), 'shrink-0')}
            >
              <Cloud className="h-4 w-4" aria-hidden="true" />
              <span>{t('guestLoginCta')}</span>
            </Link>
          </section>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          {/* Profile Section */}
          <section className="border-border/80 bg-surface space-y-4 rounded-[16px] border p-5 shadow-xs">
            <h2 className="text-foreground flex items-center gap-2 text-base font-extrabold">
              <User className="text-primary-ink h-4 w-4" aria-hidden="true" />
              <span>{t('profileSectionTitle')}</span>
            </h2>

            {authUser && (
              <div className="grid gap-4 sm:grid-cols-2">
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
                    className="border-border bg-background text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 px-3 text-sm focus:outline-none"
                  />
                </div>

                <div>
                  <span className="text-foreground mb-1 block text-xs font-bold">
                    {t('emailLabel')}
                  </span>
                  <div
                    data-testid="settings-email-value"
                    className="border-border bg-surface-muted/60 text-muted-foreground flex min-h-[44px] items-center rounded-[12px] border px-3 text-sm"
                  >
                    {authUser.email}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-foreground text-xs font-bold">{t('avatarLabel')}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    aria-pressed={avatarId === av.id}
                    onClick={() => setAvatarId(av.id)}
                    className={cn(
                      'flex min-h-[64px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[12px] border-2 p-2 text-center transition-colors',
                      avatarId === av.id
                        ? 'border-primary bg-primary-soft text-primary-ink'
                        : 'border-border bg-background text-foreground hover:border-primary/40',
                    )}
                  >
                    <span aria-hidden="true" className="text-2xl">
                      {av.emoji}
                    </span>
                    <span className="text-[11px] leading-tight font-semibold">{av.labelTh}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Learning Goal (FX-03) */}
          <section className="border-border/80 bg-surface space-y-4 rounded-[16px] border p-5 shadow-xs">
            <h2 className="text-foreground flex items-center gap-2 text-base font-extrabold">
              <Target className="text-primary-ink h-4 w-4" aria-hidden="true" />
              <span>{t('goalSectionTitle')}</span>
            </h2>

            <div className="space-y-2">
              <p className="text-foreground text-xs font-bold">{t('goalLabel')}</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    { id: 'build-shop', label: tOnboarding('goalShop') },
                    { id: 'career-switch', label: tOnboarding('goalCareer') },
                    { id: 'fun-hobby', label: tOnboarding('goalHobby') },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={goal === opt.id}
                    onClick={() => setGoal(opt.id)}
                    className={cn(
                      'min-h-[48px] cursor-pointer rounded-[12px] border-2 px-3 py-2 text-left text-xs font-semibold transition-colors sm:text-sm',
                      goal === opt.id
                        ? 'border-primary bg-primary-soft text-primary-ink'
                        : 'border-border bg-background text-foreground hover:border-primary/40',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-foreground text-xs font-bold">{t('dailyMinutesLabel')}</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 5, label: tOnboarding('min5') },
                    { value: 10, label: tOnboarding('min10') },
                    { value: 15, label: tOnboarding('min15') },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={dailyMinutes === opt.value}
                    onClick={() => setDailyMinutes(opt.value)}
                    className={cn(
                      'min-h-[44px] cursor-pointer rounded-[12px] border-2 px-3 py-2 text-center text-xs font-semibold transition-colors sm:text-sm',
                      dailyMinutes === opt.value
                        ? 'border-primary bg-primary-soft text-primary-ink'
                        : 'border-border bg-background text-foreground hover:border-primary/40',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Notification Preferences (FX-25) */}
          <section className="border-border/80 bg-surface space-y-4 rounded-[16px] border p-5 shadow-xs">
            <div>
              <h2 className="text-foreground flex items-center gap-2 text-base font-extrabold">
                <Bell className="text-primary-ink h-4 w-4" aria-hidden="true" />
                <span>{t('notificationsSectionTitle')}</span>
              </h2>
              <p className="text-muted-foreground mt-1 text-xs">{t('notificationsHelper')}</p>
            </div>

            <label className="border-border bg-background flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-3.5 py-2.5">
              <span className="text-foreground text-sm font-semibold">
                {t('notificationsEnabled')}
              </span>
              <input
                type="checkbox"
                checked={notif.enabled}
                onChange={(e) => setNotif((prev) => ({ ...prev, enabled: e.target.checked }))}
                data-testid="settings-notif-enabled"
                className="accent-primary h-5 w-5 cursor-pointer"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="settings-notif-channel"
                  className="text-foreground mb-1 block text-xs font-bold"
                >
                  {t('channelLabel')}
                </label>
                <select
                  id="settings-notif-channel"
                  value={notif.channel}
                  onChange={(e) =>
                    setNotif((prev) => ({
                      ...prev,
                      channel: e.target.value as NotificationPrefs['channel'],
                    }))
                  }
                  className="border-border bg-background text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 px-3 text-sm focus:outline-none"
                >
                  <option value="email">{t('channelEmail')}</option>
                  <option value="web">{t('channelWeb')}</option>
                  <option value="line">{t('channelLine')}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-notif-time"
                  className="text-foreground mb-1 block text-xs font-bold"
                >
                  {t('timeLabel')}
                </label>
                <input
                  id="settings-notif-time"
                  type="time"
                  value={notif.time}
                  onChange={(e) => setNotif((prev) => ({ ...prev, time: e.target.value }))}
                  className="border-border bg-background text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 px-3 text-sm focus:outline-none"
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
                  className="border-border bg-background text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 px-3 text-sm focus:outline-none"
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

          {/* Privacy & Leaderboard Opt-Out (NX-26) */}
          <section className="border-border/80 bg-surface space-y-3 rounded-[16px] border p-5 shadow-xs">
            <h2 className="text-foreground flex items-center gap-2 text-base font-extrabold">
              <Shield className="text-primary-ink h-4 w-4" aria-hidden="true" />
              <span>{t('privacySectionTitle')}</span>
            </h2>

            <label className="border-border bg-background flex min-h-[52px] cursor-pointer items-start justify-between gap-3 rounded-[12px] border px-3.5 py-3">
              <div>
                <span className="text-foreground block text-sm font-bold">
                  {t('leaderboardOptOutLabel')}
                </span>
                <span className="text-muted-foreground mt-0.5 block text-xs">
                  {t('leaderboardOptOutDesc')}
                </span>
              </div>
              <input
                type="checkbox"
                checked={leaderboardOptOut}
                onChange={(e) => setLeaderboardOptOut(e.target.checked)}
                data-testid="settings-leaderboard-optout"
                className="accent-primary mt-1 h-5 w-5 shrink-0 cursor-pointer"
              />
            </label>
          </section>

          {statusMessage && (
            <div
              role="status"
              data-testid="settings-save-status"
              className="border-success/40 bg-success-soft text-success-ink flex items-center gap-2 rounded-[12px] border px-4 py-3 text-sm font-bold"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage === 'saved' ? t('savedMessage') : t('saveRetryMessage')}</span>
            </div>
          )}

          <Button
            type="submit"
            variant="game3d"
            size="lg"
            disabled={saving}
            data-testid="settings-save-btn"
            className="w-full"
          >
            {saving ? t('savingButton') : t('saveButton')}
          </Button>
        </form>

        {authUser && (
          <section className="border-border/80 bg-surface flex flex-wrap items-center justify-between gap-3 rounded-[16px] border p-5">
            <h2 className="text-foreground text-sm font-extrabold">{t('accountActionsTitle')}</h2>
            <Button
              type="button"
              variant="secondary"
              size="default"
              onClick={handleSignOut}
              data-testid="settings-signout-btn"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{t('signOutButton')}</span>
            </Button>
          </section>
        )}
      </main>
    </div>
  );
}
