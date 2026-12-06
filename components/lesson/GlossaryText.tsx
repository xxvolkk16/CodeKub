'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookOpen, Sparkles, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  findGlossaryEntryByToken,
  GLOSSARY_ENTRIES,
  type GlossaryEntry,
} from '@/lib/content/glossary';
import { useGameStore } from '@/lib/store/gameStore';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALL_ALIASES = GLOSSARY_ENTRIES.flatMap((entry) => entry.aliases).sort(
  (a, b) => b.length - a.length,
);
const GLOSSARY_SPLIT_REGEX = new RegExp(`(${ALL_ALIASES.map(escapeRegex).join('|')})`, 'gi');

export interface GlossaryTextProps {
  text: string;
}

/**
 * Renders text with clickable dotted-underline glossary terms (FX-12).
 * Clicking any term opens an accessible beginner-friendly analogy card inline.
 */
export function GlossaryText({ text }: GlossaryTextProps) {
  const t = useTranslations('lesson.glossary');
  const lessonProgress = useGameStore((s) => s.lessonProgress);
  const [selected, setSelected] = useState<GlossaryEntry | null>(null);

  const parts = useMemo(() => {
    return text.split(GLOSSARY_SPLIT_REGEX).filter((part) => part.length > 0);
  }, [text]);

  return (
    <span className="relative inline">
      {parts.map((part, idx) => {
        const entry = findGlossaryEntryByToken(part);
        if (!entry) {
          return <span key={idx}>{part}</span>;
        }
        return (
          <button
            key={`${entry.id}-${idx}`}
            type="button"
            onClick={() => setSelected((prev) => (prev?.id === entry.id ? null : entry))}
            data-testid={`glossary-term-${entry.id}`}
            className="border-primary text-primary-ink hover:bg-primary-soft/60 mx-0.5 inline cursor-pointer rounded-[4px] border-b-2 border-dashed px-0.5 font-bold transition-colors"
          >
            {part}
          </button>
        );
      })}

      {selected && (
        <span
          role="dialog"
          aria-label={t('popoverAria', { term: selected.term })}
          data-testid="glossary-popover"
          className="border-primary/40 bg-surface text-foreground mt-2 block rounded-[14px] border-2 p-3 text-left text-xs shadow-md"
        >
          <span className="flex items-start justify-between gap-2">
            <span className="text-primary-ink flex items-center gap-1.5 text-sm font-extrabold">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{selected.term}</span>
            </span>
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label={t('closeAria')}
              className="text-muted-foreground hover:bg-surface-muted inline-flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-full"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </span>

          <span className="bg-primary-soft/50 text-primary-ink mt-1.5 flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 font-bold">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t('analogyPrefix')}: {selected.analogyTh}
            </span>
          </span>

          <span className="text-foreground mt-1.5 block leading-relaxed">{selected.meaningTh}</span>

          {(() => {
            const isTaughtLessonDone =
              lessonProgress[selected.taughtInLessonId]?.status === 'completed';
            const match = selected.taughtInLessonId.match(/^w(\d+)-l(\d+)$/);
            if (isTaughtLessonDone) {
              return (
                <Link
                  href={`/lesson/${selected.taughtInLessonId}`}
                  className="text-primary-ink mt-2 inline-flex items-center gap-1 font-bold underline underline-offset-2"
                >
                  <span>{t('goToLesson')}</span>
                </Link>
              );
            }
            if (match) {
              return (
                <span className="text-muted-foreground mt-2 block font-semibold">
                  {t('upcomingLesson', { world: match[1] ?? '0', order: match[2] ?? '1' })}
                </span>
              );
            }
            return null;
          })()}
        </span>
      )}
    </span>
  );
}
