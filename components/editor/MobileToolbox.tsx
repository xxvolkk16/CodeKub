'use client';

import { Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

const QUICK_SYMBOLS = ['<', '>', '/', '"', '=', '{', '}', '(', ')', ';'] as const;

export interface MobileToolboxProps {
  snippets?: Array<{ label: string; code: string }>;
  onInsert: (text: string) => void;
}

export function MobileToolbox({ snippets = [], onInsert }: MobileToolboxProps) {
  const t = useTranslations('lesson.toolbox');

  return (
    <div className="space-y-2.5">
      {/* Symbol quick-bar stays mobile/tablet-only so desktop keyboard stays clean */}
      <div className="border-border bg-surface rounded-[var(--radius-card)] border-2 p-3 lg:hidden">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={t('symbolsLabel')}
        >
          {QUICK_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => onInsert(sym)}
              aria-label={t('insertSymbol', { symbol: sym })}
              className="border-border bg-background text-foreground hover:bg-primary-soft hover:text-primary-ink inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] border font-mono text-base font-bold transition-colors"
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* Starter Code Snippets are visible on BOTH Desktop & Mobile so beginners can see examples & insert with 1 click! */}
      {snippets.length > 0 && (
        <div className="border-border bg-surface rounded-[14px] border px-3.5 py-2.5 shadow-2xs">
          <p className="text-muted-foreground mb-1.5 flex items-center gap-1.5 text-xs font-bold">
            <Sparkles className="text-primary-ink h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('snippetsTitle')}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {snippets.map((snippet) => (
              <button
                key={snippet.label}
                type="button"
                onClick={() => onInsert(snippet.code)}
                className="border-primary/30 bg-primary-soft text-primary-ink hover:bg-primary inline-flex min-h-[44px] cursor-pointer items-center rounded-[10px] border px-3 py-1 font-mono text-xs font-semibold transition-colors hover:text-white"
              >
                {snippet.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
