'use client';

import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AVATAR_OPTIONS } from '@/lib/game/level';
import { useGameStore, type CodingExperience, type LearningGoal } from '@/lib/store/gameStore';
import { sendOrQueueSyncAction } from '@/lib/store/syncQueue';
import { cn } from '@/lib/utils';

export interface OnboardingModalProps {
  open: boolean;
  onDone: () => void;
}

export function OnboardingModal({ open, onDone }: OnboardingModalProps) {
  const t = useTranslations('game.onboarding');
  const saveOnboarding = useGameStore((s) => s.saveOnboarding);
  const skipOnboarding = useGameStore((s) => s.skipOnboarding);

  const [goal, setGoal] = useState<LearningGoal | null>('build-shop');
  const [dailyMinutes, setDailyMinutes] = useState<number>(10);
  const [experience, setExperience] = useState<CodingExperience | null>('none');
  const [avatarId, setAvatarId] = useState<string>(AVATAR_OPTIONS[0]!.id);

  if (!open) return null;

  const handleSave = () => {
    saveOnboarding({ goal, dailyMinutes, experience, avatarId });
    if (useGameStore.getState().authUser) {
      void sendOrQueueSyncAction({
        type: 'profile',
        payload: {
          goal,
          dailyMinutes,
          experience,
          avatar: avatarId,
          onboardingCompleted: true,
        },
      });
    }
    onDone();
  };

  const handleSkip = () => {
    skipOnboarding();
    if (useGameStore.getState().authUser) {
      void sendOrQueueSyncAction({
        type: 'profile',
        payload: { onboardingCompleted: true },
      });
    }
    onDone();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      data-testid="onboarding-modal"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="border-border bg-surface my-auto w-full max-w-2xl space-y-5 rounded-[var(--radius-card)] border-2 p-6 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge variant="primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('badge')}</span>
            </Badge>
            <h2 id="onboarding-title" className="text-foreground mt-2 text-2xl font-bold">
              {t('title')}
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">{t('subtitle')}</p>
          </div>

          <Button variant="ghost" size="sm" onClick={handleSkip} data-testid="onboarding-skip-btn">
            {t('skipButton')}
          </Button>
        </div>

        {/* Q1: Goal */}
        <div className="space-y-2">
          <p className="text-foreground text-sm font-bold">{t('q1Label')}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {(
              [
                { id: 'build-shop', label: t('goalShop') },
                { id: 'career-switch', label: t('goalCareer') },
                { id: 'fun-hobby', label: t('goalHobby') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={goal === opt.id}
                onClick={() => setGoal(opt.id)}
                className={cn(
                  'min-h-[52px] cursor-pointer rounded-[12px] border-2 px-3 py-2.5 text-left text-sm font-semibold transition-colors',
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

        {/* Q2: Daily Minutes */}
        <div className="space-y-2">
          <p className="text-foreground text-sm font-bold">{t('q2Label')}</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: 5, label: t('min5') },
                { value: 10, label: t('min10') },
                { value: 15, label: t('min15') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={dailyMinutes === opt.value}
                onClick={() => setDailyMinutes(opt.value)}
                className={cn(
                  'min-h-[48px] cursor-pointer rounded-[12px] border-2 px-3 py-2 text-center text-sm font-semibold transition-colors',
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

        {/* Q3: Experience */}
        <div className="space-y-2">
          <p className="text-foreground text-sm font-bold">{t('q3Label')}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {(
              [
                { id: 'none', label: t('expNone') },
                { id: 'little', label: t('expLittle') },
                { id: 'some', label: t('expSome') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={experience === opt.id}
                onClick={() => setExperience(opt.id)}
                className={cn(
                  'min-h-[48px] cursor-pointer rounded-[12px] border-2 px-3 py-2 text-center text-sm font-semibold transition-colors',
                  experience === opt.id
                    ? 'border-primary bg-primary-soft text-primary-ink'
                    : 'border-border bg-background text-foreground hover:border-primary/40',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Q4: Avatar */}
        <div className="space-y-2">
          <p className="text-foreground text-sm font-bold">{t('avatarLabel')}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {AVATAR_OPTIONS.map((av) => (
              <button
                key={av.id}
                type="button"
                aria-pressed={avatarId === av.id}
                onClick={() => setAvatarId(av.id)}
                className={cn(
                  'flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[12px] border-2 p-2 text-center transition-colors',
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

        <Button
          variant="game3d"
          size="lg"
          onClick={handleSave}
          data-testid="onboarding-finish-btn"
          className="w-full"
        >
          <span>{t('finishButton')}</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
