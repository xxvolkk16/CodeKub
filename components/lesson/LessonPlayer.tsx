'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Eye,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ConsolePane } from '@/components/editor/ConsolePane';
import { PreviewPane } from '@/components/editor/PreviewPane';
import { BadgeToast } from '@/components/game/BadgeToast';
import { BossBattleHeader } from '@/components/game/BossBattleHeader';
import { GameTopBar } from '@/components/game/GameTopBar';
import { OnboardingModal } from '@/components/game/OnboardingModal';
import { RewardModal } from '@/components/game/RewardModal';
import { StrugglePrompt } from '@/components/game/StrugglePrompt';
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
import { playGameSound } from '@/lib/game/sound';
import {
  AUTOSAVE_DEBOUNCE_MS,
  clearLessonDraft,
  loadLessonDraft,
  saveLastVisitedLesson,
  saveLessonDraft,
} from '@/lib/lesson/autosave';
import type { RuntimeConsoleEntry, RuntimeErrorInfo } from '@/lib/runtime/iframeRunner';
import { useGameStore, type CompleteLessonOutcome } from '@/lib/store/gameStore';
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

const STRUGGLE_IDLE_MS = 90_000;
const STRUGGLE_FAIL_THRESHOLD = 3;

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

  const hasHydrated = useGameStore((s) => s.hasHydrated);
  const coins = useGameStore((s) => s.coins);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const onboardingCompleted = useGameStore((s) => s.profile.onboardingCompleted);
  const isLessonCleared = useGameStore((s) => s.lessonProgress[lesson.id]?.status === 'completed');
  const recordAttempt = useGameStore((s) => s.recordAttempt);
  const spendCoins = useGameStore((s) => s.spendCoins);
  const completeLesson = useGameStore((s) => s.completeLesson);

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
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);

  const [attemptsInSession, setAttemptsInSession] = useState<number>(0);
  const consecutiveFailsRef = useRef<number>(0);
  const [struggleOpen, setStruggleOpen] = useState<boolean>(false);
  const [struggleDismissed, setStruggleDismissed] = useState<boolean>(false);
  const [lastInteractionAt, setLastInteractionAt] = useState<number>(() => Date.now());

  const [testRunNonce, setTestRunNonce] = useState<number>(0);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [feedbackStatus, setFeedbackStatus] = useState<'idle' | 'passed' | 'retry'>('idle');
  const [testResults, setTestResults] = useState<TestExecutionResult[]>([]);
  const [retryMessage, setRetryMessage] = useState<string | undefined>(undefined);
  const [translatedError, setTranslatedError] = useState<TranslatedError | null>(null);
  const [consoleEntries, setConsoleEntries] = useState<RuntimeConsoleEntry[]>([]);
  const [savedIndicator, setSavedIndicator] = useState<boolean>(false);

  const [completionOutcome, setCompletionOutcome] = useState<CompleteLessonOutcome | null>(null);
  const [rewardOpen, setRewardOpen] = useState<boolean>(false);
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(false);
  const [isReviewMode, setIsReviewMode] = useState<boolean>(false);

  const hydratedRef = useRef<boolean>(false);
  const initializedLessonIdRef = useRef<string | null>(null);
  const hintSectionRef = useRef<HTMLDivElement | null>(null);

  // Initialize lesson state: reset fresh when revisiting a cleared lesson for review,
  // or restore autosaved draft when continuing an in-progress lesson (FX-05, NX-08)
  useEffect(() => {
    if (!hasHydrated) return;
    if (initializedLessonIdRef.current === lesson.id) return;
    initializedLessonIdRef.current = lesson.id;

    hydratedRef.current = false;
    const defaultFiles = getDefaultFiles(lesson);
    const clearedOnEntry =
      useGameStore.getState().lessonProgress[lesson.id]?.status === 'completed';

    if (clearedOnEntry) {
      clearLessonDraft(lesson.id);
      setFiles(defaultFiles);
      setActiveFile(getPrimaryFileKey(defaultFiles));
      setSelectedOptionId(null);
      setBlocksOrder(lesson.blocks?.initialOrder ?? []);
      setFillAnswers({});
      setIsReviewMode(true);
    } else {
      const draft = loadLessonDraft(lesson.id);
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
      setIsReviewMode(false);
    }

    setHintLevel(0);
    setAttemptsInSession(0);
    consecutiveFailsRef.current = 0;
    setStruggleOpen(false);
    setStruggleDismissed(false);
    setLastInteractionAt(Date.now());
    setFeedbackStatus('idle');
    setTestResults([]);
    setTranslatedError(null);
    setRetryMessage(undefined);
    setConsoleEntries([]);
    setSavedIndicator(false);
    setCompletionOutcome(null);
    setRewardOpen(false);
    setOnboardingOpen(false);

    saveLastVisitedLesson(lesson.id, lesson.title);
    hydratedRef.current = true;
  }, [lesson, hasHydrated]);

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

  // Struggle detection idle timer (FX-19): softly nudge after 90s of inactivity
  useEffect(() => {
    if (struggleDismissed || feedbackStatus === 'passed' || rewardOpen || onboardingOpen) {
      return;
    }
    const timer = setTimeout(() => {
      setStruggleOpen(true);
    }, STRUGGLE_IDLE_MS);

    return () => clearTimeout(timer);
  }, [lastInteractionAt, struggleDismissed, feedbackStatus, rewardOpen, onboardingOpen]);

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

  const finalizeLessonPass = useCallback(
    (nextAttempts: number, passedFiles?: Record<string, string>) => {
      const outcome = completeLesson({
        lesson,
        allLessons,
        attempts: nextAttempts,
        hintsUsed: hintLevel,
        codeFiles: passedFiles,
      });
      setCompletionOutcome(outcome);
      consecutiveFailsRef.current = 0;
      setStruggleOpen(false);
      playGameSound(lesson.type === 'boss' ? 'bossDefeat' : 'pass', soundEnabled);
      setFeedbackStatus('passed');
    },
    [completeLesson, lesson, allLessons, hintLevel, soundEnabled],
  );

  const registerFailure = useCallback(
    (passedPartialBoss: boolean) => {
      playGameSound(passedPartialBoss ? 'bossHit' : 'retry', soundEnabled);
      consecutiveFailsRef.current += 1;
      if (consecutiveFailsRef.current >= STRUGGLE_FAIL_THRESHOLD && !struggleDismissed) {
        setStruggleOpen(true);
      }
      setFeedbackStatus('retry');
    },
    [soundEnabled, struggleDismissed],
  );

  const handleCodeChange = useCallback((filename: string, nextValue: string) => {
    setFiles((prev) => ({ ...prev, [filename]: nextValue }));
    setSavedIndicator(false);
    setTranslatedError(null);
    setLastInteractionAt(Date.now());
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
        finalizeLessonPass(Math.max(1, attemptsInSession), files);
        return;
      }

      const htmlIssue = inspectHtmlIssues(files['index.html'] ?? '');
      const cssIssue = inspectCssIssues(files['style.css'] ?? '');
      if (htmlIssue) {
        setTranslatedError(translateError(htmlIssue));
      } else if (cssIssue) {
        setTranslatedError(translateError(cssIssue));
      }

      const firstFailed = results.find((r) => !r.passed);
      setRetryMessage(firstFailed?.failMessage);
      const passedPartialBoss = lesson.type === 'boss' && results.some((r) => r.passed);
      registerFailure(passedPartialBoss);
    },
    [files, finalizeLessonPass, attemptsInSession, lesson.type, registerFailure],
  );

  const handleCheckAnswer = () => {
    setTranslatedError(null);
    setRetryMessage(undefined);
    setLastInteractionAt(Date.now());

    const nextAttempts = attemptsInSession + 1;
    setAttemptsInSession(nextAttempts);
    recordAttempt(lesson.id);

    if (isCodeType) {
      setIsChecking(true);
      setTestRunNonce((prev) => prev + 1);
      return;
    }

    if (lesson.type === 'quiz' || lesson.type === 'predict') {
      const evaluated = evaluateQuizAnswer(lesson, selectedOptionId);
      setTestResults(evaluated.results);
      setRetryMessage(evaluated.feedback);
      if (evaluated.passed) {
        finalizeLessonPass(nextAttempts);
      } else {
        registerFailure(false);
      }
      return;
    }

    if (lesson.type === 'blocks') {
      const evaluated = evaluateBlocksOrder(lesson, blocksOrder);
      setTestResults(evaluated.results);
      setRetryMessage(evaluated.feedback);
      if (evaluated.passed) {
        finalizeLessonPass(nextAttempts);
      } else {
        registerFailure(false);
      }
      return;
    }

    if (lesson.type === 'fill') {
      const evaluated = evaluateFillAnswers(lesson, fillAnswers);
      setTestResults(evaluated.results);
      setRetryMessage(evaluated.feedback);
      if (evaluated.passed) {
        finalizeLessonPass(nextAttempts);
      } else {
        registerFailure(false);
      }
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
    setLastInteractionAt(Date.now());
  };

  const handleUnlockHint = (level: 1 | 2 | 3, cost: number) => {
    if (!spendCoins(cost)) return;
    setHintLevel(level);
    setStruggleOpen(false);
    setLastInteractionAt(Date.now());
  };

  const handleApplySolution = () => {
    if (!isCodeType) return;
    setFiles({ ...lesson.solution });
    setTranslatedError(null);
    setFeedbackStatus('idle');
    setMobileTab('code');
    setLastInteractionAt(Date.now());
  };

  const handleRequestHintFromPrompt = () => {
    setFeedbackStatus('idle');
    setStruggleOpen(false);
    setMobileTab('mission');
    if (hintLevel === 0) {
      setHintLevel(1);
    }
    hintSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleOpenReward = () => {
    setFeedbackStatus('idle');
    setRewardOpen(true);
  };

  const handleRevealReviewSolution = () => {
    if (!isLessonCleared) return;
    setHintLevel(3);
    setFeedbackStatus('idle');
    setStruggleOpen(false);
    setMobileTab('mission');
    hintSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const showConsole = lesson.runtime === 'js' || consoleEntries.length > 0;
  const highlightedLine = translatedError?.line ?? null;
  const passedTestsCount = testResults.filter((r) => r.passed).length;
  const needsOnboardingAfterReward = lesson.id === 'w0-l1' && !onboardingCompleted;

  return (
    <div className="bg-background flex min-h-screen flex-col">
      {/* Unified Top Bar with real XP, Level, Streak, Coins & Sound */}
      <GameTopBar
        leftSlot={
          <div className="flex items-center gap-3">
            <Link
              href={onboardingCompleted ? '/map' : '/'}
              aria-label={tHeader('exitLabel')}
              className="border-border bg-background text-foreground hover:bg-surface-muted inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[12px] border transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Link>

            <div className="hidden flex-col sm:flex">
              <div className="flex items-center justify-between gap-2">
                <span className="text-primary-ink text-xs font-bold">
                  {tHeader('worldLesson', { world: lesson.world, order: lesson.order })}
                </span>
                <span className="text-muted-foreground font-mono text-[11px] font-bold">
                  {progressPercent}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={tHeader('worldLesson', { world: lesson.world, order: lesson.order })}
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="bg-surface-muted mt-1 h-3 w-36 overflow-hidden rounded-full lg:w-48"
              >
                <div
                  className="bg-success h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        }
        rightExtra={
          <div className="relative hidden items-center xl:inline-flex">
            <label htmlFor="lesson-switcher" className="sr-only">
              {tHeader('switchLessonLabel')}
            </label>
            <select
              id="lesson-switcher"
              value={lesson.id}
              onChange={(e) => router.push(`/lesson/${e.target.value}`)}
              className="border-border bg-background text-foreground hover:border-primary/40 min-h-[44px] w-[224px] cursor-pointer appearance-none truncate rounded-[12px] border-2 py-2 pr-10 pl-3.5 text-xs font-semibold transition-colors"
            >
              {allLessons.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.world}.{item.order} {item.title} ({item.type})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute right-3.5 h-4 w-4 shrink-0"
            />
          </div>
        }
      />

      <BadgeToast />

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

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 pt-4 pb-28 sm:px-6">
        {/* Prominent Top Mission Banner (visible across Desktop & all Mobile tabs) */}
        <section
          aria-labelledby="lesson-mission-title"
          data-testid="mission-banner"
          className="border-primary/40 bg-surface rounded-[var(--radius-card)] border-2 p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={lesson.type === 'boss' ? 'warning' : 'primary'}>
                {tHeader('worldLesson', { world: lesson.world, order: lesson.order })}
              </Badge>
              <h1
                id="lesson-mission-title"
                className="text-foreground text-lg leading-snug font-bold tracking-tight sm:text-xl"
              >
                {lesson.title}
              </h1>
              {isReviewMode && (
                <Badge variant="success" data-testid="review-mode-badge">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tMission('reviewModeBadge')}</span>
                </Badge>
              )}
            </div>

            <span className="text-muted-foreground inline-flex items-center gap-1 text-xs font-medium">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tMission('estimatedTime', { minutes: lesson.estimatedMinutes })}</span>
            </span>
          </div>

          <div className="bg-primary-soft/60 border-primary/25 mt-3 flex items-start gap-3 rounded-[12px] border px-4 py-3">
            <div
              aria-hidden="true"
              className="bg-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-white shadow-xs"
            >
              <Target className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-primary-ink text-xs font-bold">{tMission('taskTitle')}</p>
              <p className="text-foreground mt-0.5 text-base leading-snug font-bold sm:text-lg">
                {lesson.instructions}
              </p>
            </div>
          </div>

          {lesson.tests && lesson.tests.length > 0 && (
            <ul
              aria-label={tMission('checklistTitle')}
              className="mt-3 flex flex-wrap items-center gap-2"
            >
              {lesson.tests.map((testCase, idx) => {
                const result = testResults[idx];
                const passed = result?.passed === true;
                return (
                  <li
                    key={testCase.name}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
                      passed
                        ? 'border-success bg-success-soft text-success-ink'
                        : 'border-border bg-background text-foreground',
                    )}
                  >
                    {passed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Circle
                        className="text-muted-foreground h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{testCase.name}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Boss Battle HP Bar (when lesson is a Boss) */}
        {lesson.type === 'boss' && (
          <BossBattleHeader
            lesson={lesson}
            totalHp={lesson.tests?.length ?? 0}
            passedCount={passedTestsCount}
          />
        )}

        <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Column 1: Supporting Story, Analogy, Optional Widget, Compact Hints */}
          <section
            className={cn('space-y-4 lg:col-span-3', mobileTab !== 'mission' && 'hidden lg:block')}
          >
            <div className="border-border bg-surface space-y-3 rounded-[var(--radius-card)] border-2 p-4 shadow-sm">
              {/* NPC Story Bubble */}
              <div className="bg-background flex items-start gap-2.5 rounded-[12px] p-3">
                <div
                  aria-hidden="true"
                  className="bg-primary-soft text-primary-ink flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                >
                  <Bot className="h-4 w-4" />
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
              <div className="border-primary/20 bg-primary-soft/45 rounded-[12px] border p-3 text-sm">
                <p className="text-primary-ink flex items-center gap-1.5 text-xs font-bold">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tMission('analogyTitle')}</span>
                </p>
                <p className="text-foreground mt-1 text-sm leading-relaxed">{lesson.analogy}</p>
              </div>
            </div>

            {/* Optional Widget Slot (D-04) */}
            {lesson.widget === 'page-inspector' && lesson.widgetData && (
              <PageInspectorWidget data={lesson.widgetData} />
            )}

            {/* 3-Level Hint Panel (D-03, D-06, FX-08) */}
            <div ref={hintSectionRef}>
              <HintPanel
                lesson={lesson}
                unlockedLevel={hintLevel}
                coins={coins}
                isLessonCleared={isLessonCleared}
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
              hasPreview ? 'lg:col-span-5' : 'lg:col-span-9',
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
                  setLastInteractionAt(Date.now());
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
                  setLastInteractionAt(Date.now());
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
                  setLastInteractionAt(Date.now());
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
                  setLastInteractionAt(Date.now());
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
        </div>
      </main>

      {/* Bottom Action Bar */}
      <footer className="border-border bg-surface/95 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="secondary" size="default" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{tActions('reset')}</span>
            </Button>

            {isLessonCleared && (
              <Button
                variant="secondary"
                size="default"
                onClick={handleRevealReviewSolution}
                data-testid="review-solution-btn"
              >
                <Eye className="text-primary-ink h-4 w-4" aria-hidden="true" />
                <span>{tActions('showSolution')}</span>
              </Button>
            )}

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

      {/* Struggle Detection Prompt (FX-19) */}
      <StrugglePrompt
        open={struggleOpen && feedbackStatus === 'idle'}
        onOpenHint={handleRequestHintFromPrompt}
        onDismiss={() => {
          setStruggleOpen(false);
          setStruggleDismissed(true);
        }}
      />

      {/* Slide-up Feedback Sheet */}
      <FeedbackSheet
        lesson={lesson}
        nextLesson={nextLesson}
        status={feedbackStatus}
        testResults={testResults}
        translatedError={translatedError}
        retryMessage={retryMessage}
        onDismiss={() => setFeedbackStatus('idle')}
        onRequestHint={handleRequestHintFromPrompt}
        onContinueAfterPass={handleOpenReward}
      />

      {/* Reward Modal (XP count-up, stars, badges, confetti, FX-37) */}
      <RewardModal
        open={rewardOpen}
        lesson={lesson}
        outcome={completionOutcome}
        needsOnboarding={needsOnboardingAfterReward}
        hasNextLesson={Boolean(nextLesson)}
        onContinueToOnboarding={() => {
          setRewardOpen(false);
          setOnboardingOpen(true);
        }}
        onGoToMap={() => {
          setRewardOpen(false);
          router.push('/map');
        }}
        onGoToNextLesson={() => {
          setRewardOpen(false);
          if (nextLesson) {
            router.push(`/lesson/${nextLesson.id}`);
          } else {
            router.push('/map');
          }
        }}
      />

      {/* Onboarding Modal (D-01: skippable 3 questions + avatar after w0-l1 Reward) */}
      <OnboardingModal
        open={onboardingOpen}
        onDone={() => {
          setOnboardingOpen(false);
          router.push('/map');
        }}
      />
    </div>
  );
}
