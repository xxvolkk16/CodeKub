'use client';

import { useState } from 'react';
import { Code2, Eye, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PageInspectorWidgetData } from '@/lib/content/schema';
import { cn } from '@/lib/utils';

export interface PageInspectorWidgetProps {
  data: PageInspectorWidgetData;
}

export function PageInspectorWidget({ data }: PageInspectorWidgetProps) {
  const t = useTranslations('lesson.widget');
  const [selectedId, setSelectedId] = useState<string>(data.elements[0]?.id ?? '');
  const selected = data.elements.find((el) => el.id === selectedId) ?? data.elements[0];

  return (
    <section
      aria-label={t('inspectorTitle')}
      className="border-primary/30 bg-primary-soft/50 space-y-3 rounded-[var(--radius-card)] border-2 p-4"
    >
      <div className="text-primary-ink flex items-center gap-2 text-sm font-bold">
        <Eye className="h-4 w-4" aria-hidden="true" />
        <span>{t('inspectorTitle')}</span>
      </div>
      <p className="text-muted-foreground text-xs">{t('inspectorHint')}</p>

      <div className="border-border bg-surface rounded-[12px] border p-3 shadow-xs">
        <p className="text-muted-foreground mb-2 text-xs font-semibold">{data.pageTitle}</p>
        <div className="space-y-2">
          {data.elements.map((el) => {
            const isActive = el.id === selected?.id;
            return (
              <button
                key={el.id}
                type="button"
                onClick={() => setSelectedId(el.id)}
                aria-pressed={isActive}
                className={cn(
                  'flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border-2 px-3 py-2 text-left transition-colors',
                  isActive
                    ? 'border-primary bg-primary-soft text-foreground'
                    : 'border-border bg-background text-foreground hover:border-primary/40',
                )}
              >
                <span
                  className={cn(
                    el.tag === 'h1'
                      ? 'text-lg font-bold'
                      : el.tag === 'button'
                        ? 'bg-primary rounded-[8px] px-3 py-1 text-sm font-semibold text-white'
                        : 'text-sm',
                  )}
                >
                  {el.previewText}
                </span>
                <span className="bg-surface text-primary-ink rounded px-2 py-0.5 font-mono text-xs font-semibold">
                  &lt;{el.tag}&gt;
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {selected && (
        <div className="space-y-2 rounded-[12px] bg-[#1E1B2E] p-3 text-[#FFF9F0]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C8C2DE]">
            <Code2 className="h-3.5 w-3.5 text-[#7DF0D4]" aria-hidden="true" />
            <span>{t('inspectorCodeLabel')}</span>
          </div>
          <pre className="overflow-x-auto font-mono text-xs text-[#7DF0D4]">
            <code>{selected.code}</code>
          </pre>
          <p className="flex items-start gap-1.5 text-xs text-[#FFE4AD]">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              <strong className="sr-only">{t('inspectorAnalogyLabel')}: </strong>
              {selected.analogy}
            </span>
          </p>
        </div>
      )}
    </section>
  );
}
