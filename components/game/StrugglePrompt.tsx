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
      className="fixed right-4 bottom-24 z-40 w-[calc(100%-2rem)] max-w-sm rounded-[var(--radius-card)] border-2 border-primary bg-surface p-4 shadow-xl"
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-ink"
        >
          <Bot className="h-5 w-5" />
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold text-primary-ink">{t('title')}</p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label={t('dismiss')}
              className="inline-flex min-h-[44px] min-w-[44px] -mt-2 -mr-2 cursor-pointer items-center justify-center rounded-[10px] text-muted-foreground hover:bg-surface-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs leading-relaxed text-foreground">{t('message')}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={onOpenHint}>
              <Lightbulb className="h-4 w-4 text-warning-ink" aria-hidden="true" />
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
