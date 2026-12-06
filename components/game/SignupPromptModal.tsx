'use client';

import Link from 'next/link';
import { Cloud, Sparkles, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { NongBitMascot } from '@/components/ui/pixel-mascot';
import { cn } from '@/lib/utils';

export interface SignupPromptModalProps {
  open: boolean;
  completedCount: number;
  onDismiss: () => void;
}

export function SignupPromptModal({ open, completedCount, onDismiss }: SignupPromptModalProps) {
  const t = useTranslations('game.signupPrompt');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signup-prompt-title"
      data-testid="signup-prompt-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="border-border bg-surface relative w-full max-w-md rounded-[20px] border-2 p-6 shadow-2xl">
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('closeAria')}
          className="text-muted-foreground hover:bg-surface-muted absolute top-3 right-3 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center text-center">
          <NongBitMascot className="h-16 w-16" mood="celebrate" />

          <Badge variant="success" className="mt-3">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('badge', { count: completedCount })}</span>
          </Badge>

          <h2 id="signup-prompt-title" className="text-foreground mt-3 text-xl font-extrabold">
            {t('title')}
          </h2>

          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{t('description')}</p>

          <div className="mt-5 flex w-full flex-col gap-2.5">
            <Link
              href="/login?from=prompt"
              data-testid="signup-prompt-login-link"
              className={cn(buttonVariants({ variant: 'game3d', size: 'lg' }), 'w-full')}
            >
              <Cloud className="h-4 w-4" aria-hidden="true" />
              <span>{t('primaryCta')}</span>
            </Link>

            <Button
              type="button"
              variant="ghost"
              size="default"
              onClick={onDismiss}
              data-testid="signup-prompt-skip-btn"
              className="w-full"
            >
              {t('skipCta')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
