'use client';

import { Fragment } from 'react';
import { useTranslations } from 'next-intl';
import type { Lesson } from '@/lib/content/schema';

export interface FillChallengeProps {
  lesson: Lesson;
  answers: Record<string, string>;
  onAnswerChange: (blankId: string, value: string) => void;
}

export function FillChallenge({ lesson, answers, onAnswerChange }: FillChallengeProps) {
  const t = useTranslations('lesson.fill');
  const fill = lesson.fill;
  if (!fill) return null;

  const blankById = new Map(fill.blanks.map((blank, idx) => [blank.id, { blank, index: idx + 1 }]));
  const lines = fill.template.split('\n');

  return (
    <div className="border-border bg-surface space-y-4 rounded-[var(--radius-card)] border-2 p-5 shadow-sm">
      <p className="text-muted-foreground text-sm font-semibold">{t('instruction')}</p>

      <div className="space-y-3 overflow-x-auto rounded-[12px] bg-[#1E1B2E] p-4 font-mono text-base leading-relaxed text-[#FFF9F0]">
        {lines.map((line, lineIdx) => {
          const parts = line.split(/(\{\{[^}]+\}\})/g);
          return (
            <div key={lineIdx} className="flex flex-wrap items-center gap-1.5">
              <span className="mr-2 w-5 text-right text-xs text-[#9D96B8] select-none">
                {lineIdx + 1}
              </span>
              {parts.map((part, partIdx) => {
                const match = part.match(/^\{\{([^}]+)\}\}$/);
                if (!match) {
                  return (
                    <Fragment key={partIdx}>
                      <span className="whitespace-pre text-[#C8C2DE]">{part}</span>
                    </Fragment>
                  );
                }

                const blankId = match[1] ?? '';
                const info = blankById.get(blankId);
                if (!info) return null;

                return (
                  <input
                    key={blankId}
                    type="text"
                    value={answers[blankId] ?? ''}
                    onChange={(e) => onAnswerChange(blankId, e.target.value)}
                    placeholder={info.blank.placeholder}
                    aria-label={t('inputAria', {
                      index: info.index,
                      placeholder: info.blank.placeholder,
                    })}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="min-h-[44px] w-28 rounded-[10px] border-2 border-[#A89BFF] bg-[#2B264D] px-3 py-1 font-mono text-base font-bold text-[#7DF0D4] placeholder:text-[#C8C2DE]/70 focus:border-[#FDCB6E] focus:outline-none"
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
