'use client';

import { Fragment } from 'react';
import { HelpCircle } from 'lucide-react';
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
    <div className="border-border bg-surface space-y-3 rounded-[var(--radius-card)] border-2 p-4 shadow-sm sm:p-5">
      <p className="text-foreground text-sm font-bold">{t('instruction')}</p>

      {/* Clear numbered guide chips for every blank so Thai descriptions never get clipped */}
      <div className="bg-primary-soft/45 border-primary/20 rounded-[12px] border p-3">
        <p className="text-primary-ink mb-2 flex items-center gap-1.5 text-xs font-extrabold">
          <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('blankGuideTitle')}</span>
        </p>
        <ul className="flex flex-wrap gap-2">
          {fill.blanks.map((blank, idx) => (
            <li
              key={blank.id}
              className="bg-surface border-border text-foreground inline-flex items-center gap-1.5 rounded-[10px] border px-2.5 py-1 text-xs font-semibold"
            >
              <span className="bg-primary inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold text-white">
                {idx + 1}
              </span>
              <span>{blank.placeholder}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2.5 overflow-x-auto rounded-[12px] bg-[#1E1B2E] p-4 font-mono text-sm leading-relaxed text-[#FFF9F0] sm:text-base">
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

                const minChars = Math.max(10, Math.min(20, info.blank.answer.length + 6));

                return (
                  <input
                    key={blankId}
                    type="text"
                    value={answers[blankId] ?? ''}
                    onChange={(e) => onAnswerChange(blankId, e.target.value)}
                    placeholder={t('blankShortPlaceholder', { index: info.index })}
                    aria-label={t('inputAria', {
                      index: info.index,
                      placeholder: info.blank.placeholder,
                    })}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    style={{ width: `${minChars}ch` }}
                    className="min-h-[44px] max-w-full rounded-[10px] border-2 border-[#A89BFF] bg-[#2B264D] px-3 py-1 font-mono text-sm font-bold text-[#7DF0D4] placeholder:font-sans placeholder:text-xs placeholder:font-semibold placeholder:text-[#CFC8E8] focus:border-[#FDCB6E] focus:outline-none sm:text-base"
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
