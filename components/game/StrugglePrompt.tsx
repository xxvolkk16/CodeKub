'use client';

import { Bot, Lightbulb, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

export interface StrugglePromptProps {
  open: boolean;
  onOpenHint: () => void;
  onDismiss: () => void;
}

/**
 * Soft nudge from น้องบิต when learner is idle >= 90s or retries 3 times in a row (FX-19).
 */
export function StrugglePrompt({ open, onOpenHint, onDismiss }: StrugglePromptProps) {
  const t = useTranslations('game.struggle');

  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="struggle-prompt"
      className="border-primary bg-surface fixed right-4 bottom-24 z-40 w-[calc(100%-2rem)] max-w-sm rounded-[var(--radius-card)] border-2 p-4 shadow-xl"
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="bg-primary-soft text-primary-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <Bot className="h-5 w-5" />
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-primary-ink text-sm font-bold">{t('title')}</p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label={t('dismiss')}
              className="text-muted-foreground hover:bg-surface-muted -mt-2 -mr-2 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-foreground text-xs leading-relaxed">{t('message')}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={onOpenHint}>
              <Lightbulb className="text-warning-ink h-4 w-4" aria-hidden="true" />
              <span>{t('openHint')}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={onDismiss}>
              {t('dismiss')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
