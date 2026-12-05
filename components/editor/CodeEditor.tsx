'use client';

import dynamic from 'next/dynamic';
import { forwardRef, useState } from 'react';
import { Code2, Minus, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CodeEditorHandle } from '@/components/editor/CodeEditorInner';

const LazyCodeEditorInner = dynamic(() => import('@/components/editor/CodeEditorInner'), {
  ssr: false,
  loading: () => (
    <div
      role="status"
      className="flex min-h-[240px] items-center justify-center rounded-b-[12px] bg-[#1E1B2E] font-mono text-sm text-[#C8C2DE]"
    >
      ...
    </div>
  ),
});

export interface CodeEditorProps {
  filename: string;
  value: string;
  language: 'html' | 'css' | 'js';
  onChange: (nextValue: string) => void;
  highlightLine?: number | null;
  readOnly?: boolean;
}

const FONT_SIZES = [14, 16, 18, 20] as const;

export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(function CodeEditor(
  { filename, value, language, onChange, highlightLine = null, readOnly = false },
  ref,
) {
  const t = useTranslations('lesson.editor');
  const [fontIndex, setFontIndex] = useState<number>(1);
  const fontSize = FONT_SIZES[fontIndex] ?? 16;

  return (
    <div className="border-border flex flex-col overflow-hidden rounded-[var(--radius-card)] border-2 bg-[#1E1B2E] shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-[#352F52] bg-[#171426] px-3.5 py-2">
        <div className="flex items-center gap-3 text-sm font-semibold text-[#FFF9F0]">
          <span className="inline-flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#26223D] px-2.5 py-1 text-xs font-semibold text-[#FFF9F0]">
            <Code2 className="h-3.5 w-3.5 text-[#7DF0D4]" aria-hidden="true" />
            <span className="font-mono">{filename}</span>
          </span>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label={t('fontSizeGroup')}>
          <button
            type="button"
            onClick={() => setFontIndex((prev) => Math.max(0, prev - 1))}
            disabled={fontIndex === 0}
            aria-label={t('decreaseFont')}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] text-[#C8C2DE] transition-colors hover:bg-[#2B264D] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-xs font-semibold text-[#C8C2DE]">
            {fontSize}px
          </span>
          <button
            type="button"
            onClick={() => setFontIndex((prev) => Math.min(FONT_SIZES.length - 1, prev + 1))}
            disabled={fontIndex === FONT_SIZES.length - 1}
            aria-label={t('increaseFont')}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] text-[#C8C2DE] transition-colors hover:bg-[#2B264D] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <LazyCodeEditorInner
        ref={ref}
        value={value}
        language={language}
        onChange={onChange}
        fontSize={fontSize}
        highlightLine={highlightLine}
        ariaLabel={t('ariaLabel', { filename })}
        readOnly={readOnly}
      />
    </div>
  );
});
