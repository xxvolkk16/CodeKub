'use client';

import { useState } from 'react';
import { Box, ChevronLeft, ChevronRight, PlayCircle, RotateCcw, Terminal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CodeStepperWidgetData } from '@/lib/content/schema';
import { cn } from '@/lib/utils';

export interface CodeStepperWidgetProps {
  data: CodeStepperWidgetData;
  className?: string;
}

export function CodeStepperWidget({ data, className }: CodeStepperWidgetProps) {
  const t = useTranslations('lesson.codeStepper');
  const [stepIndex, setStepIndex] = useState(0);

  const totalSteps = data.steps.length;
  const activeStep = data.steps[stepIndex] ?? data.steps[0]!;
  const prevStep = stepIndex > 0 ? data.steps[stepIndex - 1] : null;
  const variableEntries = Object.entries(activeStep.variables);

  return (
    <section
      data-testid="code-stepper-widget"
      aria-label={data.title}
      className={cn(
        'border-primary/25 bg-surface flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border-2 shadow-sm',
        className,
      )}
    >
      {/* Header */}
      <div className="bg-primary-soft/70 border-border flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <PlayCircle className="text-primary-ink h-4 w-4 shrink-0" aria-hidden="true" />
          <h2 className="text-primary-ink truncate text-xs font-extrabold sm:text-sm">
            {data.title}
          </h2>
        </div>
        <span className="bg-surface text-foreground shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold">
          {t('stepProgress', { current: stepIndex + 1, total: totalSteps })}
        </span>
      </div>

      {/* Body: Code lines + Variable boxes (scrolls internally so panel stays fixed height) */}
      <div className="grid min-h-0 flex-1 gap-2.5 overflow-y-auto p-3 sm:grid-cols-12">
        {/* Code preview with highlighted active line */}
        <div className="bg-editor-bg text-editor-fg overflow-x-auto rounded-[12px] p-3 font-mono text-xs sm:col-span-7">
          {data.codeLines.map((lineText, idx) => {
            const lineNum = idx + 1;
            const isCurrent = lineNum === activeStep.line;
            return (
              <div
                key={lineNum}
                data-active-line={isCurrent ? 'true' : undefined}
                className={cn(
                  'flex items-center gap-2.5 rounded-[6px] px-2 py-1 transition-colors',
                  isCurrent ? 'bg-[#6C5CE7]/35 font-bold text-white' : 'text-[#CFC8E8]',
                )}
              >
                <span className="w-4 shrink-0 text-right text-[11px] opacity-70">{lineNum}</span>
                <span className="whitespace-pre">{lineText}</span>
              </div>
            );
          })}
        </div>

        {/* Variable boxes (Analogy: กล่องติดป้ายชื่อ) */}
        <div className="flex flex-col justify-between gap-2.5 sm:col-span-5">
          <div className="bg-background border-border rounded-[12px] border p-2.5">
            <p className="text-primary-ink mb-2 flex items-center gap-1.5 text-xs font-extrabold">
              <Box className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('variablesTitle')}</span>
            </p>
            {variableEntries.length === 0 ? (
              <p className="text-muted-foreground text-xs">{t('variablesEmpty')}</p>
            ) : (
              <ul className="space-y-1.5">
                {variableEntries.map(([varName, varVal]) => {
                  const changed = prevStep ? prevStep.variables[varName] !== varVal : true;
                  return (
                    <li
                      key={varName}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-[8px] border px-2.5 py-1.5 font-mono text-xs transition-colors',
                        changed
                          ? 'border-primary bg-primary-soft/60 text-primary-ink font-bold'
                          : 'border-border bg-surface text-foreground',
                      )}
                    >
                      <span className="truncate">{varName}</span>
                      <span className="bg-surface text-foreground rounded-[6px] px-2 py-0.5 font-bold">
                        {varVal}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {activeStep.output && (
            <div className="bg-editor-bg rounded-[10px] px-3 py-2 font-mono text-xs text-[#55EFC4]">
              <span className="mr-1.5 inline-flex items-center gap-1 text-[11px] text-[#CFC8E8]">
                <Terminal className="h-3 w-3" aria-hidden="true" />
                {t('outputLabel')}:
              </span>
              <span>{activeStep.output}</span>
            </div>
          )}
        </div>
      </div>

      {/* Step explanation + Controls */}
      <div className="border-border bg-background/70 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2">
        <p
          data-testid="code-stepper-explanation"
          className="text-foreground flex-1 text-xs font-semibold sm:text-sm"
        >
          {activeStep.explanation}
        </p>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            aria-label={t('prevStep')}
            data-testid="code-stepper-prev"
            className="border-border bg-surface text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] border transition-colors disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={stepIndex >= totalSteps - 1}
            onClick={() => setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1))}
            data-testid="code-stepper-next"
            className="bg-primary hover:bg-primary/90 inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-[10px] px-3 text-xs font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>{t('nextStep')}</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setStepIndex(0)}
            aria-label={t('reset')}
            className="border-border bg-surface text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[10px] border transition-colors"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
