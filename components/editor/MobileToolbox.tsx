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
    <div className="space-y-2 rounded-[var(--radius-card)] border-2 border-border bg-surface p-3">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('symbolsLabel')}>
        {QUICK_SYMBOLS.map((sym) => (
          <button
            key={sym}
            type="button"
            onClick={() => onInsert(sym)}
            aria-label={t('insertSymbol', { symbol: sym })}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-border bg-background font-mono text-base font-bold text-foreground transition-colors hover:bg-primary-soft hover:text-primary-ink"
          >
            {sym}
          </button>
        ))}
      </div>

      {snippets.length > 0 && (
        <div className="border-t border-border pt-2">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary-ink" aria-hidden="true" />
            <span>{t('snippetsTitle')}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {snippets.map((snippet) => (
              <button
                key={snippet.label}
                type="button"
                onClick={() => onInsert(snippet.code)}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[10px] border border-primary/30 bg-primary-soft px-3 py-1.5 font-mono text-xs font-semibold text-primary-ink transition-colors hover:bg-primary hover:text-white"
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
