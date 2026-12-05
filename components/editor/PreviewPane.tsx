'use client';

import { useEffect, useRef, useState } from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { LessonTestCase } from '@/lib/content/schema';
import {
  buildSandboxSrcdoc,
  isSandboxMessage,
  PREVIEW_DEBOUNCE_MS,
  SANDBOX_TIMEOUT_MS,
  type RuntimeConsoleEntry,
  type RuntimeErrorInfo,
} from '@/lib/runtime/iframeRunner';
import type { TestExecutionResult } from '@/lib/testing/harness';

const EMPTY_TESTS: LessonTestCase[] = [];

export interface PreviewPaneProps {
  files: Record<string, string>;
  tests?: LessonTestCase[];
  testRunNonce: number;
  onConsoleEntry?: (entry: RuntimeConsoleEntry) => void;
  onRuntimeError?: (error: RuntimeErrorInfo) => void;
  onTestResults?: (results: TestExecutionResult[]) => void;
  onConsoleClear?: () => void;
}

export function PreviewPane({
  files,
  tests = EMPTY_TESTS,
  testRunNonce,
  onConsoleEntry,
  onRuntimeError,
  onTestResults,
  onConsoleClear,
}: PreviewPaneProps) {
  const t = useTranslations('lesson.preview');
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const activeRunIdRef = useRef<string>('');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHandledTestNonceRef = useRef<number>(0);
  const lastRenderedFilesKeyRef = useRef<string | null>(null);
  const filesRef = useRef(files);
  const testsRef = useRef(tests);

  const [iframeKey, setIframeKey] = useState(0);
  const [srcdoc, setSrcdoc] = useState<string>('');
  const [isRunning, setIsRunning] = useState(false);

  const filesKey = JSON.stringify(files);

  useEffect(() => {
    filesRef.current = files;
    testsRef.current = tests;
  }, [files, tests]);

  const callbacksRef = useRef({
    onConsoleEntry,
    onRuntimeError,
    onTestResults,
    onConsoleClear,
  });

  useEffect(() => {
    callbacksRef.current = {
      onConsoleEntry,
      onRuntimeError,
      onTestResults,
      onConsoleClear,
    };
  }, [onConsoleEntry, onRuntimeError, onTestResults, onConsoleClear]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (!isSandboxMessage(event.data)) return;
      if (event.data.runId !== activeRunIdRef.current) return;

      if (event.data.type === 'console' && event.data.message !== undefined) {
        callbacksRef.current.onConsoleEntry?.({
          level: event.data.level ?? 'log',
          message: event.data.message,
        });
      } else if (event.data.type === 'error') {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        setIsRunning(false);
        callbacksRef.current.onRuntimeError?.({
          name: event.data.name ?? 'Error',
          message: event.data.message ?? 'Runtime error',
          line: event.data.line ?? null,
          column: event.data.column ?? null,
        });
      } else if (event.data.type === 'result') {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        setIsRunning(false);
        callbacksRef.current.onTestResults?.(event.data.results ?? []);
      } else if (event.data.type === 'ready') {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        setIsRunning(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  useEffect(() => {
    const shouldRunTests = testRunNonce > lastHandledTestNonceRef.current;
    const filesChanged = filesKey !== lastRenderedFilesKeyRef.current;

    if (!shouldRunTests && !filesChanged) {
      return;
    }

    const delay =
      shouldRunTests || lastRenderedFilesKeyRef.current === null ? 0 : PREVIEW_DEBOUNCE_MS;

    const timer = setTimeout(() => {
      if (shouldRunTests) {
        lastHandledTestNonceRef.current = testRunNonce;
      }
      lastRenderedFilesKeyRef.current = filesKey;

      const currentFiles = filesRef.current;
      const currentTests = testsRef.current;

      const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      activeRunIdRef.current = runId;
      callbacksRef.current.onConsoleClear?.();

      const built = buildSandboxSrcdoc(currentFiles, {
        runId,
        tests: currentTests,
        runTests: shouldRunTests,
      });

      if (built.syntaxError) {
        setIsRunning(false);
        callbacksRef.current.onRuntimeError?.(built.syntaxError);
        if (shouldRunTests) {
          callbacksRef.current.onTestResults?.(
            currentTests.map((testCase) => ({
              name: testCase.name,
              passed: false,
              failMessage: testCase.failMessage,
              error: built.syntaxError?.message,
            })),
          );
        }
        return;
      }

      setIsRunning(true);
      setSrcdoc(built.srcdoc);
      setIframeKey((prev) => prev + 1);

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        if (activeRunIdRef.current !== runId) return;
        setIsRunning(false);
        // Reset iframe to terminate any runaway script.
        setSrcdoc('<!DOCTYPE html><html lang="th"><body></body></html>');
        setIframeKey((prev) => prev + 1);
        callbacksRef.current.onRuntimeError?.({
          name: 'TimeoutError',
          message: '__CQ_TIMEOUT__',
          line: null,
          column: null,
        });
        if (shouldRunTests) {
          callbacksRef.current.onTestResults?.(
            currentTests.map((testCase) => ({
              name: testCase.name,
              passed: false,
              failMessage: testCase.failMessage,
              error: '__CQ_TIMEOUT__',
            })),
          );
        }
      }, SANDBOX_TIMEOUT_MS);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [filesKey, testRunNonce]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="border-border bg-surface flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border-2 shadow-sm">
      {/* D-09 browser-framed preview header */}
      <div className="border-border bg-surface-muted flex items-center justify-between gap-2 border-b px-3.5 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="inline-flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
          </span>
          <div className="border-border bg-surface text-foreground flex min-w-0 flex-1 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold">
            <Eye className="text-success-ink h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate font-mono text-[11px]">preview.html</span>
            <span className="text-muted-foreground hidden truncate sm:inline">• {t('title')}</span>
          </div>
        </div>
        {isRunning ? (
          <span className="text-muted-foreground inline-flex shrink-0 items-center gap-1.5 text-xs font-medium">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>{t('updating')}</span>
          </span>
        ) : (
          <span className="text-muted-foreground shrink-0 text-xs font-medium">
            {t('liveBadge')}
          </span>
        )}
      </div>

      {/* Security rule: strictly allow-scripts only, NEVER allow-same-origin */}
      <iframe
        key={iframeKey}
        ref={iframeRef}
        title={t('iframeTitle')}
        sandbox="allow-scripts"
        srcDoc={srcdoc}
        className="min-h-[240px] w-full flex-1 bg-white"
      />
    </div>
  );
}
