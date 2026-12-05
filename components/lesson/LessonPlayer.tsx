'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  Coins,
  Flame,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ConsolePane } from '@/components/editor/ConsolePane';
import { PreviewPane } from '@/components/editor/PreviewPane';
import { BlocksChallenge } from '@/components/lesson/BlocksChallenge';
import { BugHuntChallenge } from '@/components/lesson/BugHuntChallenge';
import { CodeChallenge } from '@/components/lesson/CodeChallenge';
import { FeedbackSheet } from '@/components/lesson/FeedbackSheet';
import { FillChallenge } from '@/components/lesson/FillChallenge';
import { HintPanel } from '@/components/lesson/HintPanel';
import { PredictChallenge } from '@/components/lesson/PredictChallenge';
import { QuizChallenge } from '@/components/lesson/QuizChallenge';
import { PageInspectorWidget } from '@/components/lesson/widgets/PageInspectorWidget';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Lesson } from '@/lib/content/schema';
import {
  inspectCssIssues,
  inspectHtmlIssues,
  translateError,
  type TranslatedError,
} from '@/lib/errors/translate';
import {
  AUTOSAVE_DEBOUNCE_MS,
  clearLessonDraft,
  loadLessonDraft,
  saveLastVisitedLesson,
  saveLessonDraft,
} from '@/lib/lesson/autosave';
import type { RuntimeConsoleEntry, RuntimeErrorInfo } from '@/lib/runtime/iframeRunner';
import {
  evaluateBlocksOrder,
  evaluateFillAnswers,
  evaluateQuizAnswer,
  renderBlocksCode,
  renderFillCode,
} from '@/lib/testing/evaluate';
import type { TestExecutionResult } from '@/lib/testing/harness';
import { cn } from '@/lib/utils';

export interface LessonPlayerProps {
  lesson: Lesson;
  allLessons: Lesson[];
  nextLesson?: Lesson;
}

type MobileTab = 'mission' | 'code' | 'preview';

const INITIAL_MOCK_COINS = 100;
const INITIAL_MOCK_STREAK = 1;

function getDefaultFiles(lesson: Lesson): Record<string, string> {
  if (lesson.starterCode) {
    return { ...lesson.starterCode };
  }
  return { 'index.html': '' };
}

function getPrimaryFileKey(files: Record<string, string>): string {
  return Object.keys(files)[0] ?? 'index.html';
}

export function LessonPlayer({ lesson, allLessons, nextLesson }: LessonPlayerProps) {
  const router = useRouter();
  const tHeader = useTranslations('lesson.header');
  const tNpcs = useTranslations('lesson.npcs');
  const tTabs = useTranslations('lesson.tabs');
  const tMission = useTranslations('lesson.mission');
  const tActions = useTranslations('lesson.actions');

  const hasPreview =
    lesson.type === 'code' ||
    lesson.type === 'bughunt' ||
    lesson.type === 'boss' ||
    lesson.type === 'blocks' ||
    lesson.type === 'fill';

  const isCodeType = lesson.type === 'code' || lesson.type === 'bughunt' || lesson.type === 'boss';

  const [files, setFiles] = useState<Record<string, string>>(() => getDefaultFiles(lesson));
  const [activeFile, setActiveFile] = useState<string>(() =>
    getPrimaryFileKey(getDefaultFiles(lesson)),
  );
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [blocksOrder, setBlocksOrder] = useState<string[]>(() => lesson.blocks?.initialOrder ?? []);
  const [fillAnswers, setFillAnswers] = useState<Record<string, string>>({});

  const [mobileTab, setMobileTab] = useState<MobileTab>(isCodeType ? 'code' : 'mission');
  const [coins, setCoins] = useState<number>(INITIAL_MOCK_COINS);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);

  const [testRunNonce, setTestRunNonce] = useState<number>(0);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [feedbackStatus, setFeedbackStatus] = useState<'idle' | 'passed' | 'retry'>('idle');
  const [testResults, setTestResults] = useState<TestExecutionResult[]>([]);
  const [retryMessage, setRetryMessage] = useState<string | undefined>(undefined);
  const [translatedError, setTranslatedError] = useState<TranslatedError | null>(null);
  const [consoleEntries, setConsoleEntries] = useState<RuntimeConsoleEntry[]>([]);
  const [savedIndicator, setSavedIndicator] = useState<boolean>(false);

  const hydratedRef = useRef<boolean>(false);
  const hintSectionRef = useRef<HTMLDivElement | null>(null);

  // Restore draft from localStorage & record last visited lesson (FX-05, NX-08)
  useEffect(() => {
    hydratedRef.current = false;
    const draft = loadLessonDraft(lesson.id);
    const defaultFiles = getDefaultFiles(lesson);

    if (draft?.files && Object.keys(draft.files).length > 0) {
      setFiles(draft.files);
      setActiveFile(getPrimaryFileKey(draft.files));
    } else {
      setFiles(defaultFiles);
      setActiveFile(getPrimaryFileKey(defaultFiles));
    }

    setSelectedOptionId(draft?.selectedOptionId ?? null);
    setBlocksOrder(
      draft?.blocksOrder && draft.blocksOrder.length === (lesson.blocks?.items.length ?? 0)
        ? draft.blocksOrder
        : (lesson.blocks?.initialOrder ?? []),
    );
    setFillAnswers(draft?.fillAnswers ?? {});
    setHintLevel(0);
    setFeedbackStatus('idle');
    setTestResults([]);
    setTranslatedError(null);
    setRetryMessage(undefined);
    setConsoleEntries([]);
    setSavedIndicator(false);

    saveLastVisitedLesson(lesson.id, lesson.title);
    hydratedRef.current = true;
  }, [lesson]);

  // Autosave draft every 2 seconds after edits (FX-05)
  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = setTimeout(() => {
      saveLessonDraft(lesson.id, {
        files,
        selectedOptionId,
        blocksOrder,
        fillAnswers,
      });
      setSavedIndicator(true);
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [lesson.id, files, selectedOptionId, blocksOrder, fillAnswers]);

  const previewFiles = useMemo<Record<string, string>>(() => {
    if (lesson.type === 'blocks') {
      return { 'index.html': renderBlocksCode(lesson, blocksOrder) };
    }
    if (lesson.type === 'fill') {
      return { 'index.html': renderFillCode(lesson, fillAnswers) };
    }
    return files;
  }, [lesson, blocksOrder, fillAnswers, files]);

  const solutionKey = getPrimaryFileKey(lesson.solution);
  const solutionCode = lesson.solution[solutionKey] ?? '';

  const currentLearnerCodeForDiff = useMemo(() => {
    if (isCodeType) {
      return files[solutionKey] ?? files[activeFile] ?? '';
    }
    if (lesson.type === 'blocks') {
      return renderBlocksCode(lesson, blocksOrder);
    }
    if (lesson.type === 'fill') {
      return renderFillCode(lesson, fillAnswers);
    }
    return '';
  }, [isCodeType, files, solutionKey, activeFile, lesson, blocksOrder, fillAnswers]);

  const currentLessonIndex = Math.max(
    0,
    allLessons.findIndex((item) => item.id === lesson.id),
  );
  const progressPercent = Math.round(
    ((currentLessonIndex + 1) / Math.max(1, allLessons.length)) * 100,
  );

  const npcName = (() => {
    try {
      return tNpcs(
        lesson.story.npc as
          'captain_net' | 'auntie_kanom' | 'designer_mew' | 'engineer_job' | 'nong_bit',
      );
    } catch {
      return tNpcs('nong_bit');
    }
  })();

  const handleCodeChange = useCallback((filename: string, nextValue: string) => {
    setFiles((prev) => ({ ...prev, [filename]: nextValue }));
    setSavedIndicator(false);
    setTranslatedError(null);
  }, []);

  const handleConsoleClear = useCallback(() => {
    setConsoleEntries([]);
  }, []);

  const handleConsoleEntry = useCallback((entry: RuntimeConsoleEntry) => {
    setConsoleEntries((prev) => [...prev.slice(-49), entry]);
  }, []);

  const handleRuntimeError = useCallback((err: RuntimeErrorInfo) => {
    setIsChecking(false);
    setTranslatedError(translateError(err));
  }, []);

  const handleCodeTestResults = useCallback(
    (results: TestExecutionResult[]) => {
      setIsChecking(false);
      setTestResults(results);

      const allPassed = results.length > 0 && results.every((r) => r.passed);
      if (allPassed) {
        setTranslatedError(null);
        setRetryMessage(undefined);
        setFeedbackStatus('passed');
        return;
      }

      // Check for common HTML / CSS syntax mistakes to provide line-level Thai guidance
      const htmlIssue = inspectHtmlIssues(files['index.html'] ?? '');
      const cssIssue = inspectCssIssues(files['style.css'] ?? '');
      if (htmlIssue) {
        setTranslatedError(translateError(htmlIssue));
      } else if (cssIssue) {
        setTranslatedError(translateError(cssIssue));
      }

      const firstFailed = results.find((r) => !r.passed);
      setRetryMessage(firstFailed?.failMessage);
      setFeedbackStatus('retry');
    },
    [files],
  );

  const handleCheckAnswer = () => {
    setTranslatedError(null);
    setRetryMessage(undefined);

    if (isCodeType) {
      setIsChecking(true);
      setTestRunNonce((prev) => prev + 1);
      return;
    }

    if (lesson.type === 'quiz' || lesson.type === 'predict') {
      const evaluated = evaluateQuizAnswer(lesson, selectedOptionId);
      setTestResults(evaluated.results);
      setRetryMessage(evaluated.feedback);
      setFeedbackStatus(evaluated.passed ? 'passed' : 'retry');
      return;
    }

    if (lesson.type === 'blocks') {
      const evaluated = evaluateBlocksOrder(lesson, blocksOrder);
      setTestResults(evaluated.results);
      setRetryMessage(evaluated.feedback);
      setFeedbackStatus(evaluated.passed ? 'passed' : 'retry');
      return;
    }

    if (lesson.type === 'fill') {
      const evaluated = evaluateFillAnswers(lesson, fillAnswers);
      setTestResults(evaluated.results);
      setRetryMessage(evaluated.feedback);
      setFeedbackStatus(evaluated.passed ? 'passed' : 'retry');
    }
  };

  const handleReset = () => {
    clearLessonDraft(lesson.id);
    const defaultFiles = getDefaultFiles(lesson);
    setFiles(defaultFiles);
    setActiveFile(getPrimaryFileKey(defaultFiles));
    setSelectedOptionId(null);
    setBlocksOrder(lesson.blocks?.initialOrder ?? []);
    setFillAnswers({});
    setFeedbackStatus('idle');
    setTestResults([]);
    setTranslatedError(null);
    setRetryMessage(undefined);
    setSavedIndicator(false);
  };

  const handleUnlockHint = (level: 1 | 2 | 3, cost: number) => {
    if (coins < cost) return;
    setCoins((prev) => prev - cost);
    setHintLevel(level);
  };

  const handleApplySolution = () => {
    if (!isCodeType) return;
    setFiles({ ...lesson.solution });
    setTranslatedError(null);
    setFeedbackStatus('idle');
    setMobileTab('code');
  };

  const handleRequestHintFromFeedback = () => {
    setFeedbackStatus('idle');
    setMobileTab('mission');
    if (hintLevel === 0) {
      setHintLevel(1);
    }
    hintSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const showConsole = lesson.runtime === 'js' || consoleEntries.length > 0;
  const highlightedLine = translatedError?.line ?? null;

  return (
    <div className="bg-background flex min-h-screen flex-col">
      {/* Top Bar */}
      <header className="border-border bg-surface/95 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label={tHeader('exitLabel')}
              className="border-border bg-background text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Link>

            <div className="hidden flex-col sm:flex">
              <span className="text-primary-ink text-xs font-bold">
                {tHeader('worldLesson', { world: lesson.world, order: lesson.order })}
              </span>
              <div
                role="progressbar"
                aria-label={tHeader('worldLesson', { world: lesson.world, order: lesson.order })}
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="bg-surface-muted mt-1 h-2.5 w-36 overflow-hidden rounded-full md:w-48"
              >
                <div
                  className="bg-success h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Sample lesson switcher (Phase 1 quick navigation across all 6 challenge types) */}
          <div className="flex items-center gap-2">
            <label htmlFor="lesson-switcher" className="sr-only">
              {tHeader('switchLessonLabel')}
            </label>
            <select
              id="lesson-switcher"
              value={lesson.id}
              onChange={(e) => router.push(`/lesson/${e.target.value}`)}
              className="border-border bg-background text-foreground min-h-[44px] max-w-[170px] cursor-pointer rounded-[12px] border-2 px-3 py-1.5 text-sm font-semibold sm:max-w-xs"
            >
              {allLessons.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.world}.{item.order} {item.title} ({item.type})
                </option>
              ))}
            </select>

            <div className="hidden items-center gap-2 sm:flex">
              <Badge variant="warning">
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">
                  {tHeader('streakLabel', { count: INITIAL_MOCK_STREAK })}
                </span>
                <span aria-hidden="true">{INITIAL_MOCK_STREAK}</span>
              </Badge>
              <Badge variant="primary">
                <Coins className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">{tHeader('coinsLabel', { count: coins })}</span>
                <span aria-hidden="true">{coins}</span>
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Tabs (< lg) */}
      <div className="border-border bg-surface border-b px-4 py-2 lg:hidden">
        <div role="tablist" aria-label={tTabs('ariaLabel')} className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'mission', label: tTabs('mission') },
              { id: 'code', label: tTabs('code') },
              ...(hasPreview ? [{ id: 'preview' as const, label: tTabs('preview') }] : []),
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mobileTab === tab.id}
              onClick={() => setMobileTab(tab.id)}
              className={cn(
                'min-h-[44px] cursor-pointer rounded-[12px] px-3 py-2 text-sm font-bold',
                mobileTab === tab.id
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 3-column Desktop / Tabbed Mobile Content */}
      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-5 px-4 pt-5 pb-28 sm:px-6 lg:grid-cols-12">
        {/* Column 1: Story, Analogy, Mission, Optional Widget, Hints */}
        <section
          className={cn('space-y-4 lg:col-span-4', mobileTab !== 'mission' && 'hidden lg:block')}
        >
          <div className="border-border bg-surface space-y-3 rounded-[var(--radius-card)] border-2 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="primary">
                {tHeader('worldLesson', { world: lesson.world, order: lesson.order })}
              </Badge>
              <span className="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tMission('estimatedTime', { minutes: lesson.estimatedMinutes })}</span>
              </span>
            </div>

            <h1 className="text-foreground text-2xl leading-snug font-bold tracking-tight">
              {lesson.title}
            </h1>

            {/* NPC Story Bubble */}
            <div className="bg-background flex items-start gap-3 rounded-[12px] p-3.5">
              <div
                aria-hidden="true"
                className="bg-primary-soft text-primary-ink flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              >
                <Bot className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-primary-ink text-xs font-bold">{npcName}</p>
                {lesson.story.lines.map((line, idx) => (
                  <p key={idx} className="text-foreground text-sm leading-relaxed">
                    {line}
                  </p>
                ))}
              </div>
            </div>

            {/* Analogy Callout */}
            <div className="border-primary/25 bg-primary-soft/60 rounded-[12px] border p-3.5 text-sm">
              <p className="text-primary-ink flex items-center gap-1.5 font-bold">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{tMission('analogyTitle')}</span>
              </p>
              <p className="text-foreground mt-1 leading-relaxed">{lesson.analogy}</p>
            </div>

            {/* Mission Task */}
            <div className="border-border space-y-2 border-t pt-3">
              <h2 className="text-foreground flex items-center gap-1.5 text-sm font-bold">
                <Target className="text-success-ink h-4 w-4" aria-hidden="true" />
                <span>{tMission('taskTitle')}</span>
              </h2>
              <p className="text-foreground text-sm leading-relaxed font-medium">
                {lesson.instructions}
              </p>

              {lesson.tests && lesson.tests.length > 0 && (
                <div className="pt-1">
                  <p className="text-muted-foreground mb-1.5 text-xs font-bold">
                    {tMission('checklistTitle')}
                  </p>
                  <ul className="space-y-1.5">
                    {lesson.tests.map((testCase, idx) => {
                      const result = testResults[idx];
                      const passed = result?.passed === true;
                      return (
                        <li
                          key={testCase.name}
                          className="text-foreground flex items-start gap-2 text-sm"
                        >
                          {passed ? (
                            <CheckCircle2
                              className="text-success-ink mt-0.5 h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className={passed ? 'text-success-ink font-semibold' : ''}>
                            {testCase.name}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Optional Widget Slot (D-04) */}
          {lesson.widget === 'page-inspector' && lesson.widgetData && (
            <PageInspectorWidget data={lesson.widgetData} />
          )}

          {/* 3-Level Hint Panel (D-03, FX-08) */}
          <div ref={hintSectionRef}>
            <HintPanel
              lesson={lesson}
              unlockedLevel={hintLevel}
              coins={coins}
              currentLearnerCode={currentLearnerCodeForDiff}
              solutionCode={solutionCode}
              canApplySolution={isCodeType}
              onUnlockHint={handleUnlockHint}
              onApplySolution={handleApplySolution}
            />
          </div>
        </section>

        {/* Column 2: Interactive Challenge / Code Editor */}
        <section
          className={cn(
            'space-y-4',
            hasPreview ? 'lg:col-span-4' : 'lg:col-span-8',
            mobileTab !== 'code' && 'hidden lg:block',
          )}
        >
          {lesson.type === 'code' && (
            <CodeChallenge
              lesson={lesson}
              files={files}
              activeFile={activeFile}
              onActiveFileChange={setActiveFile}
              onCodeChange={handleCodeChange}
              highlightLine={highlightedLine}
            />
          )}

          {lesson.type === 'bughunt' && (
            <BugHuntChallenge
              lesson={lesson}
              files={files}
              activeFile={activeFile}
              onActiveFileChange={setActiveFile}
              onCodeChange={handleCodeChange}
              highlightLine={highlightedLine}
            />
          )}

          {lesson.type === 'boss' && (
            <CodeChallenge
              lesson={lesson}
              files={files}
              activeFile={activeFile}
              onActiveFileChange={setActiveFile}
              onCodeChange={handleCodeChange}
              highlightLine={highlightedLine}
            />
          )}

          {lesson.type === 'quiz' && (
            <QuizChallenge
              lesson={lesson}
              selectedOptionId={selectedOptionId}
              onSelect={(id) => {
                setSelectedOptionId(id);
                setSavedIndicator(false);
              }}
            />
          )}

          {lesson.type === 'blocks' && (
            <BlocksChallenge
              lesson={lesson}
              order={blocksOrder}
              onOrderChange={(nextOrder) => {
                setBlocksOrder(nextOrder);
                setSavedIndicator(false);
              }}
            />
          )}

          {lesson.type === 'fill' && (
            <FillChallenge
              lesson={lesson}
              answers={fillAnswers}
              onAnswerChange={(blankId, value) => {
                setFillAnswers((prev) => ({ ...prev, [blankId]: value }));
                setSavedIndicator(false);
              }}
            />
          )}

          {lesson.type === 'predict' && (
            <PredictChallenge
              lesson={lesson}
              selectedOptionId={selectedOptionId}
              onSelect={(id) => {
                setSelectedOptionId(id);
                setSavedIndicator(false);
              }}
            />
          )}
        </section>

        {/* Column 3: Live Sandboxed Preview + Progressive Disclosure Console */}
        {hasPreview && (
          <section
            className={cn(
              'flex flex-col gap-4 lg:col-span-4',
              mobileTab !== 'preview' && 'hidden lg:flex',
            )}
          >
            <div className="min-h-[300px] flex-1">
              <PreviewPane
                files={previewFiles}
                tests={isCodeType ? lesson.tests : undefined}
                testRunNonce={testRunNonce}
                onConsoleClear={handleConsoleClear}
                onConsoleEntry={handleConsoleEntry}
                onRuntimeError={handleRuntimeError}
                onTestResults={handleCodeTestResults}
              />
            </div>

            <ConsolePane entries={consoleEntries} visible={showConsole} />
          </section>
        )}
      </main>

      {/* Bottom Action Bar */}
      <footer className="border-border bg-surface/95 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="default" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{tActions('reset')}</span>
            </Button>

            {savedIndicator && (
              <span className="text-muted-foreground hidden items-center gap-1.5 text-xs font-medium sm:inline-flex">
                <Save className="text-success-ink h-3.5 w-3.5" aria-hidden="true" />
                <span>{tActions('saved')}</span>
              </span>
            )}
          </div>

          <Button
            variant="game3d"
            size="lg"
            disabled={isChecking}
            onClick={handleCheckAnswer}
            data-testid="check-answer-btn"
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>{isChecking ? tActions('checking') : tActions('check')}</span>
          </Button>
        </div>
      </footer>

      {/* Slide-up Feedback Sheet */}
      <FeedbackSheet
        lesson={lesson}
        nextLesson={nextLesson}
        status={feedbackStatus}
        testResults={testResults}
        translatedError={translatedError}
        retryMessage={retryMessage}
        onDismiss={() => setFeedbackStatus('idle')}
        onRequestHint={handleRequestHintFromFeedback}
      />
    </div>
  );
}
