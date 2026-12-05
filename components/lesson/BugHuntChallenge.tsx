'use client';

import { Bug } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CodeChallenge, type CodeChallengeProps } from '@/components/lesson/CodeChallenge';

export function BugHuntChallenge(props: CodeChallengeProps) {
  const t = useTranslations('lesson.mission');
  const bugLine = props.highlightLine ?? props.lesson.bugLine ?? null;

  return (
    <div className="space-y-3">
      {props.lesson.bugLine && (
        <div className="border-warning bg-warning-soft text-warning-ink flex items-start gap-2.5 rounded-[12px] border-2 px-4 py-3 text-sm font-medium">
          <Bug className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{t('bughuntTip', { line: props.lesson.bugLine })}</span>
        </div>
      )}

      <CodeChallenge {...props} highlightLine={bugLine} />
    </div>
  );
}
