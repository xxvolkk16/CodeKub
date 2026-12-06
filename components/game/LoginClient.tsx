'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Mail, Sparkles, Terminal, UserCheck } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import {
  buildGuestMergePayload,
  hasLocalGuestDataToMerge,
} from '@/components/game/AccountSyncBridge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NongBitMascot } from '@/components/ui/pixel-mascot';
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

      // Immediately merge local Guest progress into the signed-in account so /map shows everything seamlessly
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
    <div className="bg-background flex min-h-screen flex-col">
      <header className="border-border/80 bg-surface border-b">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/map"
            className="text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 text-sm font-bold transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('backToMap')}</span>
          </Link>

          <Link
            href="/"
            className="text-foreground inline-flex min-h-[44px] items-center gap-2 font-extrabold"
          >
            <NongBitMascot className="h-8 w-8" />
            <span>{tBrand('name')}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <section className="border-border/80 bg-surface rounded-[20px] border-2 p-6 shadow-md sm:p-8">
          <div className="flex items-start gap-4">
            <NongBitMascot className="h-14 w-14 shrink-0" mood="happy" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Badge variant="primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('badge')}</span>
              </Badge>
              <h1 className="text-foreground text-2xl font-extrabold tracking-tight">
                {t('title')}
              </h1>
              <p className="text-muted-foreground text-sm leading-relaxed">{t('subtitle')}</p>
            </div>
          </div>

          {completedCount > 0 && (
            <div
              data-testid="guest-merge-notice"
              className="border-success/30 bg-success-soft text-success-ink mt-4 flex items-start gap-2.5 rounded-[12px] border px-3.5 py-3 text-xs font-semibold sm:text-sm"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('guestMergeNote')}</span>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="border-warning bg-warning-soft text-warning-ink mt-4 rounded-[12px] border px-3.5 py-2.5 text-sm font-semibold"
            >
              {formError}
            </div>
          )}

          {emailSentTo ? (
            <div
              data-testid="magic-link-sent-card"
              className="border-success/40 bg-success-soft mt-5 space-y-2 rounded-[16px] border-2 p-5"
            >
              <h2 className="text-success-ink text-base font-bold">{t('emailSentTitle')}</h2>
              <p className="text-foreground text-sm leading-relaxed">
                {t('emailSentDesc', { email: emailSentTo })}
              </p>
              {devAuthEnabled && (
                <p className="text-muted-foreground text-xs leading-relaxed">{t('emailDevNote')}</p>
              )}
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {magicLinkEnabled && (
                <form onSubmit={handleMagicLinkSubmit} className="space-y-3">
                  <label
                    htmlFor="login-email-input"
                    className="text-foreground block text-sm font-bold"
                  >
                    {t('emailLabel')}
                  </label>
                  <input
                    id="login-email-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('emailPlaceholder')}
                    className="border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary min-h-[48px] w-full rounded-[12px] border-2 px-3.5 text-base focus:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="game3d"
                    size="lg"
                    disabled={emailSending}
                    data-testid="magic-link-submit-btn"
                    className="w-full"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    <span>{emailSending ? t('emailSending') : t('emailSubmit')}</span>
                  </Button>
                </form>
              )}

              {googleEnabled && (
                <>
                  <div className="flex items-center gap-3">
                    <div className="bg-border h-px flex-1" />
                    <span className="text-muted-foreground text-xs font-semibold">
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
                    className="w-full"
                  >
                    <UserCheck className="text-primary-ink h-4 w-4" aria-hidden="true" />
                    <span>{t('googleButton')}</span>
                  </Button>
                </>
              )}

              {devAuthEnabled && (
                <div
                  data-testid="dev-login-section"
                  className="border-primary/25 bg-primary-soft/40 space-y-3 rounded-[16px] border-2 border-dashed p-4"
                >
                  <div className="flex items-center gap-2">
                    <Terminal className="text-primary-ink h-4 w-4" aria-hidden="true" />
                    <h2 className="text-primary-ink text-sm font-extrabold">
                      {t('devSectionTitle')}
                    </h2>
                  </div>
                  <p className="text-muted-foreground text-xs leading-relaxed">
                    {t('devSectionDesc')}
                  </p>

                  <form onSubmit={handleDevLoginSubmit} className="space-y-2.5">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="dev-email-input"
                          className="text-foreground mb-1 block text-xs font-bold"
                        >
                          {t('emailLabel')}
                        </label>
                        <input
                          id="dev-email-input"
                          type="email"
                          value={devEmail}
                          onChange={(e) => setDevEmail(e.target.value)}
                          data-testid="dev-login-email-input"
                          className="border-border bg-surface text-foreground focus:border-primary min-h-[44px] w-full rounded-[10px] border px-3 text-sm focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="dev-name-input"
                          className="text-foreground mb-1 block text-xs font-bold"
                        >
                          {t('devNameLabel')}
                        </label>
                        <input
                          id="dev-name-input"
                          type="text"
                          value={devName}
                          onChange={(e) => setDevName(e.target.value)}
                          placeholder={t('devNamePlaceholder')}
                          data-testid="dev-login-name-input"
                          className="border-border bg-surface text-foreground focus:border-primary min-h-[44px] w-full rounded-[10px] border px-3 text-sm focus:outline-none"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="secondary"
                      size="default"
                      disabled={devLoading}
                      data-testid="dev-login-submit-btn"
                      className="w-full"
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
      </main>
    </div>
  );
}
