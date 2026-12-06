'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Flame,
  Mail,
  Sparkles,
  Store,
  Terminal,
  User,
  UserCheck,
} from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import {
  buildGuestMergePayload,
  hasLocalGuestDataToMerge,
} from '@/components/game/AccountSyncBridge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NongBitMascot, PixelMountainRange, PixelPineTree } from '@/components/ui/pixel-mascot';
import type { UserSnapshot } from '@/lib/server/gameRepository';
import { useGameStore } from '@/lib/store/gameStore';

export interface LoginClientProps {
  googleEnabled: boolean;
  magicLinkEnabled: boolean;
  devAuthEnabled: boolean;
}

export function LoginClient({ googleEnabled, magicLinkEnabled, devAuthEnabled }: LoginClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations('game.auth');
  const tBrand = useTranslations('brand');

  const xp = useGameStore((s) => s.xp);
  const coins = useGameStore((s) => s.coins);
  const completedCount = useGameStore(
    (s) => Object.values(s.lessonProgress).filter((p) => p.status === 'completed').length,
  );
  const hydrateFromServerSnapshot = useGameStore((s) => s.hydrateFromServerSnapshot);
  const markMergedForUser = useGameStore((s) => s.markMergedForUser);

  const [email, setEmail] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [devEmail, setDevEmail] = useState('learner@codekub.dev');
  const [devName, setDevName] = useState('ช่างเว็บฝึกหัด');
  const [devLoading, setDevLoading] = useState(false);

  const handleMagicLinkSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setFormError(t('errorInvalidEmail'));
      return;
    }

    setEmailSending(true);
    try {
      const res = await signIn('email', {
        email: trimmed,
        callbackUrl: '/map',
        redirect: false,
      });
      if (res?.error) {
        setFormError(t('errorTryAgain'));
      } else {
        setEmailSentTo(trimmed);
      }
    } catch {
      setFormError(t('errorTryAgain'));
    } finally {
      setEmailSending(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    await signIn('google', { callbackUrl: '/map' });
  };

  const handleDevLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = devEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setFormError(t('errorInvalidEmail'));
      return;
    }

    setDevLoading(true);
    try {
      const res = await signIn('dev-login', {
        email: trimmed,
        displayName: devName.trim(),
        redirect: false,
      });

      if (!res || res.error) {
        setFormError(t('errorTryAgain'));
        setDevLoading(false);
        return;
      }

      if (hasLocalGuestDataToMerge()) {
        const mergeRes = await fetch('/api/guest/merge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildGuestMergePayload()),
        });
        if (mergeRes.ok) {
          const mergeData = (await mergeRes.json()) as { snapshot?: UserSnapshot };
          if (mergeData.snapshot) {
            markMergedForUser(mergeData.snapshot.user.id);
            hydrateFromServerSnapshot(mergeData.snapshot);
            queryClient.setQueryData(['me'], {
              authenticated: true,
              snapshot: mergeData.snapshot,
            });
          }
        }
      } else {
        await queryClient.invalidateQueries({ queryKey: ['me'] });
      }

      router.push('/map');
      router.refresh();
    } catch {
      setFormError(t('errorTryAgain'));
    } finally {
      setDevLoading(false);
    }
  };

  return (
    <div className="bg-background relative flex min-h-screen flex-col overflow-hidden">
      {/* Subtle decorative pastel glow blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#6C5CE7]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#FDCB6E]/20 blur-3xl"
      />

      {/* Top Navigation */}
      <header className="border-border/80 bg-surface/90 relative z-10 border-b backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link
            href="/map"
            className="border-border bg-background text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-bold shadow-2xs transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('backToMap')}</span>
          </Link>

          <Link
            href="/"
            className="text-foreground inline-flex min-h-[44px] items-center gap-2.5 font-extrabold tracking-tight"
          >
            <NongBitMascot className="h-9 w-9" />
            <span className="text-lg">{tBrand('name')}</span>
          </Link>
        </div>
      </header>

      {/* Main Split Adventure Card */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-6 sm:px-6 lg:py-10">
        <div className="border-border/80 bg-surface grid w-full overflow-hidden rounded-[26px] border-2 shadow-xl lg:grid-cols-12">
          {/* LEFT SHOWCASE PANEL — Pixel Town Adventure Vibe */}
          <section className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#6C5CE7] via-[#5A4BD4] to-[#4435B8] p-6 text-white sm:p-8 lg:col-span-5">
            {/* Subtle decorative pixel scenery at bottom */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 left-0 flex items-end justify-between px-4 opacity-25"
            >
              <PixelMountainRange tone="lavender" className="h-14 w-36" />
              <div className="flex items-end gap-2">
                <PixelPineTree variant="mint" className="h-11 w-8" />
                <PixelPineTree variant="emerald" className="h-8 w-6" />
              </div>
            </div>

            <div className="relative z-10 space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] bg-[#3B2E9F] p-2 shadow-inner ring-2 ring-[#FDCB6E]/60">
                  <NongBitMascot className="h-12 w-12" mood="happy" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3B2E9F] px-3 py-1 text-xs font-bold text-white">
                  <Sparkles className="h-3.5 w-3.5 text-[#FDCB6E]" aria-hidden="true" />
                  <span>{t('badge')}</span>
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl leading-snug font-extrabold tracking-tight text-white sm:text-3xl">
                  {t('showcaseTitle')}
                </h1>
                <p className="text-sm leading-relaxed text-[#EFEAFF]">{t('showcaseSubtitle')}</p>
              </div>

              {/* Value proposition list */}
              <ul className="space-y-2.5 pt-1">
                <li className="flex items-center gap-3 rounded-[14px] bg-[#3B2E9F]/85 px-3.5 py-2.5 text-sm font-semibold text-white">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#007E62] text-white">
                    <Cloud className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{t('perkCloud')}</span>
                </li>
                <li className="flex items-center gap-3 rounded-[14px] bg-[#3B2E9F]/85 px-3.5 py-2.5 text-sm font-semibold text-white">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#B86A00] text-white">
                    <Flame className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{t('perkStreak')}</span>
                </li>
                <li className="flex items-center gap-3 rounded-[14px] bg-[#3B2E9F]/85 px-3.5 py-2.5 text-sm font-semibold text-white">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#5B4AD1] text-white ring-1 ring-white/30">
                    <Store className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>{t('perkPortfolio')}</span>
                </li>
              </ul>
            </div>

            {/* Live Guest Progress Preview Card */}
            {completedCount > 0 && (
              <div
                data-testid="guest-merge-notice"
                className="relative z-10 mt-6 rounded-[16px] bg-[#007E62] p-4 text-white shadow-md"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#FDCB6E]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-xs font-extrabold tracking-wide text-white">
                      {t('guestStatsTitle')}
                    </p>
                    <p className="font-mono text-xs font-bold text-[#E6FFF8]">
                      {t('guestStatsSummary', { lessons: completedCount, xp, coins })}
                    </p>
                    <p className="text-xs leading-relaxed text-white">{t('guestMergeNote')}</p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* RIGHT FORM PANEL — Crisp White Card */}
          <section className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="space-y-1.5">
              <h2 className="text-foreground text-2xl font-extrabold tracking-tight">
                {t('title')}
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">{t('formHint')}</p>
            </div>

            {formError && (
              <div
                role="alert"
                className="border-warning bg-warning-soft text-warning-ink mt-4 rounded-[14px] border-2 px-4 py-3 text-sm font-bold"
              >
                {formError}
              </div>
            )}

            {emailSentTo ? (
              <div
                data-testid="magic-link-sent-card"
                className="border-success/40 bg-success-soft mt-6 flex flex-col items-center space-y-3 rounded-[20px] border-2 p-6 text-center"
              >
                <NongBitMascot className="h-16 w-16" mood="celebrate" />
                <h3 className="text-success-ink text-lg font-extrabold">{t('emailSentTitle')}</h3>
                <p className="text-foreground max-w-md text-sm leading-relaxed">
                  {t('emailSentDesc', { email: emailSentTo })}
                </p>
                {devAuthEnabled && (
                  <p className="bg-surface text-muted-foreground rounded-[12px] px-3.5 py-2 text-xs leading-relaxed">
                    {t('emailDevNote')}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {magicLinkEnabled && (
                  <form onSubmit={handleMagicLinkSubmit} className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="login-email-input"
                        className="text-foreground mb-1.5 block text-sm font-bold"
                      >
                        {t('emailLabel')}
                      </label>
                      <div className="relative">
                        <Mail
                          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <input
                          id="login-email-input"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={t('emailPlaceholder')}
                          className="border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface min-h-[50px] w-full rounded-[14px] border-2 pr-4 pl-11 text-base transition-colors focus:outline-none"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="game3d"
                      size="lg"
                      disabled={emailSending}
                      data-testid="magic-link-submit-btn"
                      className="w-full rounded-[14px]"
                    >
                      <Mail className="h-5 w-5" aria-hidden="true" />
                      <span>{emailSending ? t('emailSending') : t('emailSubmit')}</span>
                    </Button>
                  </form>
                )}

                {googleEnabled && (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="bg-border h-px flex-1" />
                      <span className="text-muted-foreground text-xs font-bold">
                        {t('orDivider')}
                      </span>
                      <div className="bg-border h-px flex-1" />
                    </div>

                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      onClick={handleGoogleSignIn}
                      data-testid="google-login-btn"
                      className="w-full rounded-[14px]"
                    >
                      <UserCheck className="text-primary-ink h-5 w-5" aria-hidden="true" />
                      <span>{t('googleButton')}</span>
                    </Button>
                  </>
                )}

                {devAuthEnabled && (
                  <div
                    data-testid="dev-login-section"
                    className="border-primary/20 bg-background mt-2 space-y-3.5 rounded-[18px] border-2 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-primary-soft text-primary-ink flex h-8 w-8 items-center justify-center rounded-[10px]">
                          <Terminal className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <h3 className="text-foreground text-sm font-extrabold">
                            {t('devSectionTitle')}
                          </h3>
                          <p className="text-muted-foreground text-xs">{t('devSectionDesc')}</p>
                        </div>
                      </div>
                      <Badge variant="primary">{t('devBadge')}</Badge>
                    </div>

                    <form onSubmit={handleDevLoginSubmit} className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="dev-email-input"
                            className="text-foreground mb-1 block text-xs font-bold"
                          >
                            {t('emailLabel')}
                          </label>
                          <div className="relative">
                            <Mail
                              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                              aria-hidden="true"
                            />
                            <input
                              id="dev-email-input"
                              type="email"
                              value={devEmail}
                              onChange={(e) => setDevEmail(e.target.value)}
                              data-testid="dev-login-email-input"
                              className="border-border bg-surface text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 pr-3 pl-9 text-sm transition-colors focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="dev-name-input"
                            className="text-foreground mb-1 block text-xs font-bold"
                          >
                            {t('devNameLabel')}
                          </label>
                          <div className="relative">
                            <User
                              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                              aria-hidden="true"
                            />
                            <input
                              id="dev-name-input"
                              type="text"
                              value={devName}
                              onChange={(e) => setDevName(e.target.value)}
                              placeholder={t('devNamePlaceholder')}
                              data-testid="dev-login-name-input"
                              className="border-border bg-surface text-foreground focus:border-primary min-h-[44px] w-full rounded-[12px] border-2 pr-3 pl-9 text-sm transition-colors focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <Button
                        type="submit"
                        variant="secondary"
                        size="default"
                        disabled={devLoading}
                        data-testid="dev-login-submit-btn"
                        className="w-full rounded-[12px]"
                      >
                        <UserCheck className="text-primary-ink h-4 w-4" aria-hidden="true" />
                        <span>{devLoading ? t('devSubmitting') : t('devSubmit')}</span>
                      </Button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
