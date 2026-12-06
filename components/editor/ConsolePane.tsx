'use client';

import { Terminal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { RuntimeConsoleEntry } from '@/lib/runtime/iframeRunner';
import { cn } from '@/lib/utils';

export interface ConsolePaneProps {
  entries: RuntimeConsoleEntry[];
  visible: boolean;
  className?: string;
}

export function ConsolePane({ entries, visible, className }: ConsolePaneProps) {
  const t = useTranslations('lesson.console');

  if (!visible) return null;

  return (
    <section
      data-testid="console-pane"
      aria-label={t('title')}
      className={cn(
        'border-border flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border-2 bg-[#1E1B2E] text-[#FFF9F0] shadow-sm',
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-[#352F52] bg-[#171426] px-4 py-2.5 text-xs font-semibold text-[#C8C2DE]">
        <Terminal className="h-4 w-4 text-[#7DF0D4]" aria-hidden="true" />
        <span>{t('title')}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3.5 font-mono text-xs leading-relaxed">
        {entries.length === 0 ? (
          <p className="text-[#9D96B8]">{t('empty')}</p>
        ) : (
          <ul className="space-y-1.5">
            {entries.map((entry, idx) => (
              <li
                key={`${idx}-${entry.message}`}
                className={
                  entry.level === 'error'
                    ? 'text-[#FFC2B3]'
                    : entry.level === 'warn'
                      ? 'text-[#FFE4AD]'
                      : 'text-[#7DF0D4]'
                }
              >
                &gt; {entry.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
