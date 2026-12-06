'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  FileCode2,
  Lightbulb,
  PlayCircle,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  Terminal,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ConsolePane } from '@/components/editor/ConsolePane';
import { PreviewPane } from '@/components/editor/PreviewPane';
import { BadgeToast } from '@/components/game/BadgeToast';
import { GameTopBar } from '@/components/game/GameTopBar';
import { OnboardingModal } from '@/components/game/OnboardingModal';
import { RewardModal } from '@/components/game/RewardModal';
import { SignupPromptModal } from '@/components/game/SignupPromptModal';
import { StrugglePrompt } from '@/components/game/StrugglePrompt';
import { BlocksChallenge } from '@/components/lesson/BlocksChallenge';
import { BugHuntChallenge } from '@/components/lesson/BugHuntChallenge';
import { CodeChallenge } from '@/components/lesson/CodeChallenge';
import { FeedbackSheet } from '@/components/lesson/FeedbackSheet';
import { FillChallenge } from '@/components/lesson/FillChallenge';
import { GlossaryText } from '@/components/lesson/GlossaryText';
import { HintPanel } from '@/components/lesson/HintPanel';
import { PredictChallenge } from '@/components/lesson/PredictChallenge';
import { QuizChallenge } from '@/components/lesson/QuizChallenge';
import { CodeStepperWidget } from '@/components/lesson/widgets/CodeStepperWidget';
import { PageInspectorWidget } from '@/components/lesson/widgets/PageInspectorWidget';
import { Button } from '@/components/ui/button';
import { NongBitMascot, PixelBossBug } from '@/components/ui/pixel-mascot';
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
import { sendOrQueueSyncAction } from '@/lib/store/syncQueue';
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
type OutputTab = 'preview' | 'console' | 'stepper';

const STRUGGLE_IDLE_MS = 90_000;
const STRUGGLE_FAIL_THRESHOLD = 3;

function getDefaultOutputTab(lesson: Lesson): OutputTab {
  if (lesson.widget === 'code-stepper' && lesson.codeStepperData) {
    return 'stepper';
  }
  const isDomJsLesson =
    lesson.runtime === 'js' && Boolean(lesson.tests?.some((t) => /\bdom\./.test(t.assert)));
  if (lesson.runtime === 'js' && !isDomJsLesson) {
    return 'console';
  }
  return 'preview';
}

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
  const tOutputTabs = useTranslations('lesson.outputTabs');
  const tMission = useTranslations('lesson.mission');
  const tHints = useTranslations('lesson.hints');
  const tActions = useTranslations('lesson.actions');

  const hasHydrated = useGameStore((s) => s.hasHydrated);
  const authUser = useGameStore((s) => s.authUser);
  const signupPromptDismissed = useGameStore((s) => s.signupPromptDismissed);
  const dismissSignupPrompt = useGameStore((s) => s.dismissSignupPrompt);
  const hydrateFromServerSnapshot = useGameStore((s) => s.hydrateFromServerSnapshot);
  const setSyncStatus = useGameStore((s) => s.setSyncStatus);
  const completedLessonsCount = useGameStore(
    (s) => Object.values(s.lessonProgress).filter((p) => p.status === 'completed').length,
  );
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
  const [outputTab, setOutputTab] = useState<OutputTab>(() => getDefaultOutputTab(lesson));
  const [storyOpen, setStoryOpen] = useState(false);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [hintModalOpen, setHintModalOpen] = useState<boolean>(false);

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
  const [signupPromptOpen, setSignupPromptOpen] = useState<boolean>(false);
  const [pendingNavHref, setPendingNavHref] = useState<string | null>(null);
  const [isReviewMode, setIsReviewMode] = useState<boolean>(false);

  const hydratedRef = useRef<boolean>(false);
  const initializedLessonIdRef = useRef<string | null>(null);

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
    setHintModalOpen(false);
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
    setOutputTab(getDefaultOutputTab(lesson));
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

  // Close Nong Bit Hint modal on Escape key for WCAG 2.2 AA keyboard ergonomics
  useEffect(() => {
    if (!hintModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHintModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hintModalOpen]);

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
    (
      nextAttempts: number,
      passedFiles?: Record<string, string>,
      verification?: {
        selectedOptionId?: string;
        blocksOrder?: string[];
        fillAnswers?: Record<string, string>;
      },
    ) => {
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

      // Background authoritative sync with retry queue when authenticated (NX-05, NX-08)
      if (useGameStore.getState().authUser) {
        setSyncStatus('syncing');
        void sendOrQueueSyncAction({
          type: 'complete',
          lessonId: lesson.id,
          payload: {
            attempts: nextAttempts,
            hintsUsed: hintLevel,
            code: passedFiles,
            selectedOptionId: verification?.selectedOptionId,
            blocksOrder: verification?.blocksOrder,
            fillAnswers: verification?.fillAnswers,
          },
        }).then((res) => {
          if (res.ok && res.snapshot) {
            hydrateFromServerSnapshot(res.snapshot);
            setSyncStatus('synced');
          } else if (res.networkError) {
            setSyncStatus('offline_queued');
          }
        });
      }
    },
    [
      completeLesson,
      lesson,
      allLessons,
      hintLevel,
      soundEnabled,
      hydrateFromServerSnapshot,
      setSyncStatus,
    ],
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

    if (useGameStore.getState().authUser) {
      void sendOrQueueSyncAction({
        type: 'attempt',
        lessonId: lesson.id,
        payload: {
          code: isCodeType ? files : undefined,
          hintsUsed: hintLevel,
        },
      });
    }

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
        finalizeLessonPass(nextAttempts, undefined, {
          selectedOptionId: selectedOptionId ?? undefined,
        });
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
        finalizeLessonPass(nextAttempts, undefined, { blocksOrder });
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
        finalizeLessonPass(nextAttempts, undefined, { fillAnswers });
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
    const effectiveCost = isLessonCleared ? 0 : cost;
    if (!spendCoins(effectiveCost)) return;
    setHintLevel(level);
    setStruggleOpen(false);
    setLastInteractionAt(Date.now());

    if (useGameStore.getState().authUser) {
      setSyncStatus('syncing');
      void sendOrQueueSyncAction({
        type: 'hint',
        lessonId: lesson.id,
        level,
      }).then((res) => {
        if (res.ok && res.snapshot) {
          hydrateFromServerSnapshot(res.snapshot);
          setSyncStatus('synced');
        } else if (res.networkError) {
          setSyncStatus('offline_queued');
        }
      });
    }
  };

  const handleApplySolution = () => {
    if (!isCodeType) return;
    setFiles({ ...lesson.solution });
    setTranslatedError(null);
    setFeedbackStatus('idle');
    setHintModalOpen(false);
    setMobileTab('code');
    setLastInteractionAt(Date.now());
  };

  const handleRequestHintFromPrompt = () => {
    setFeedbackStatus('idle');
    setStruggleOpen(false);
    if (hintLevel === 0) {
      handleUnlockHint(1, 0);
    }
    setHintModalOpen(true);
  };

  const handleOpenHintFromFooter = () => {
    setStruggleOpen(false);
    if (hintLevel === 0) {
      handleUnlockHint(1, 0);
    }
    setHintModalOpen(true);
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
    setHintModalOpen(true);
  };

  const hasStepper = lesson.widget === 'code-stepper' && Boolean(lesson.codeStepperData);
  const showConsole = lesson.runtime === 'js' || consoleEntries.length > 0;
  const showOutputTabs = showConsole || hasStepper;
  const hasConsoleError = consoleEntries.some((entry) => entry.level === 'error');
  const activeOutputTab: OutputTab =
    outputTab === 'stepper' && !hasStepper
      ? showConsole
        ? 'console'
        : 'preview'
      : outputTab === 'console' && !showConsole
        ? 'preview'
        : outputTab;
  const highlightedLine = translatedError?.line ?? null;
  const passedTestsCount = testResults.filter((r) => r.passed).length;
  const totalBossHp = lesson.tests?.length ?? 0;
  const remainingBossHp = Math.max(0, totalBossHp - passedTestsCount);
  const bossDialogue = lesson.boss
    ? remainingBossHp === 0
      ? lesson.boss.defeatLine
      : passedTestsCount > 0
        ? lesson.boss.hitLine
        : lesson.boss.taunt
    : null;
  const handleNavigateAfterReward = (targetHref: string) => {
    setRewardOpen(false);
    // Gently prompt Guests to save progress after completing 3 lessons (never blocking)
    if (!authUser && !signupPromptDismissed && completedLessonsCount >= 3) {
      setPendingNavHref(targetHref);
      setSignupPromptOpen(true);
      return;
    }
    router.push(targetHref);
  };

  const needsOnboardingAfterReward = lesson.id === 'w0-l1' && !onboardingCompleted;

  return (
    <div className="bg-background flex min-h-screen flex-col">
      {/* D-09 Lesson Top Bar: Back pill + centered green progress bar + 3 floating stat pills */}
      <GameTopBar
        variant="lesson"
        backHref="/map"
        backLabel={tHeader('exitLabel')}
        lessonProgressPercent={progressPercent}
        lessonProgressLabel={tHeader('worldLesson', { world: lesson.world, order: lesson.order })}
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

      {/* Main Content — Fit-to-Viewport D-09 mockup 02 structure */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3.5 px-4 pt-1 pb-24 sm:px-6">
        {/* Centered Top Mission / Boss Battle Card (compact height to fit 720p laptop viewports) */}
        <section
          aria-labelledby="lesson-mission-title"
          data-testid={lesson.type === 'boss' ? 'boss-battle-header' : 'mission-banner'}
          className={cn(
            'border-border/80 bg-surface mx-auto w-full max-w-3xl overflow-hidden rounded-[20px] border shadow-sm',
            hasPreview && mobileTab === 'preview' && 'hidden lg:block',
          )}
        >
          {/* Compact Purple Header Bar with integrated Story toggle */}
          <div className="bg-primary flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white/15 p-0.5"
              >
                {lesson.type === 'boss' ? (
                  <PixelBossBug className="h-8 w-8" />
                ) : (
                  <NongBitMascot className="h-8 w-8" mood="happy" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1
                    id="lesson-mission-title"
                    className="truncate text-base leading-snug font-extrabold tracking-tight text-white"
                  >
                    {lesson.title}
                  </h1>
                  {isReviewMode && (
                    <span
                      data-testid="review-mode-badge"
                      className="inline-flex items-center gap-1 rounded-full bg-[#4B3CC4] px-2.5 py-0.5 text-[11px] font-bold text-white"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>{tMission('reviewModeBadge')}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {lesson.type === 'boss' && totalBossHp > 0 ? (
                <div className="flex items-center gap-2">
                  <div
                    role="progressbar"
                    aria-label={`${remainingBossHp}/${totalBossHp} HP`}
                    aria-valuenow={remainingBossHp}
                    aria-valuemin={0}
                    aria-valuemax={totalBossHp}
                    className="flex items-center gap-1 rounded-full bg-white/20 p-1"
                  >
                    {Array.from({ length: totalBossHp }).map((_, idx) => (
                      <span
                        key={idx}
                        aria-hidden="true"
                        className={cn(
                          'h-2.5 w-6 rounded-full transition-colors duration-300',
                          idx < remainingBossHp ? 'bg-[#00D2A0]' : 'bg-white/25',
                        )}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-xs font-extrabold whitespace-nowrap text-white">
                    {remainingBossHp}/{totalBossHp} HP
                  </span>
                </div>
              ) : (
                <span className="hidden items-center gap-1 text-xs font-bold text-white sm:inline-flex">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tMission('estimatedTime', { minutes: lesson.estimatedMinutes })}</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setStoryOpen((prev) => !prev)}
                aria-expanded={storyOpen}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full bg-[#4B3CC4] px-3 text-xs font-bold text-white transition-colors hover:bg-[#3F31AD]"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {storyOpen
                    ? tMission('storyToggleClose')
                    : tMission('storyToggleOpen', { npc: npcName })}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn('h-3.5 w-3.5 transition-transform', storyOpen && 'rotate-180')}
                />
              </button>
            </div>
          </div>

          {/* Crisp White Body: Always-Visible Analogy + Clear Action Task + Checklist */}
          <div className="space-y-2 px-4 py-2.5">
            {/* Beginner-first Analogy strip ALWAYS visible so learners grasp the concept immediately */}
            <div className="border-primary/20 bg-primary-soft/45 flex items-start gap-2 rounded-[10px] border px-3 py-1.5 text-xs leading-snug">
              <Sparkles
                className="text-primary-ink mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <p className="text-foreground">
                <strong className="text-primary-ink mr-1">{tMission('analogyTitle')}:</strong>
                <GlossaryText text={lesson.analogy} />
              </p>
            </div>

            {/* Crystal-clear Action Task + Target File pill */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-start gap-1.5">
                <Target className="text-primary-ink mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p className="text-foreground text-sm leading-snug font-extrabold sm:text-base">
                  <span className="text-primary-ink mr-1">{tMission('taskTitle')}:</span>
                  <GlossaryText text={lesson.instructions} />
                </p>
              </div>

              {isCodeType && (
                <span className="border-border bg-background text-primary-ink inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold">
                  <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tMission('editFileBadge', { filename: activeFile })}</span>
                </span>
              )}
            </div>

            {bossDialogue && (
              <p className="text-muted-foreground text-xs leading-relaxed">
                &ldquo;{bossDialogue}&rdquo;
              </p>
            )}

            {lesson.tests && lesson.tests.length > 0 && (
              <ul
                aria-label={tMission('checklistTitle')}
                className="grid grid-cols-1 gap-x-5 gap-y-1 sm:grid-cols-2"
              >
                {lesson.tests.map((testCase, idx) => {
                  const result = testResults[idx];
                  const passed = result?.passed === true;
                  return (
                    <li
                      key={testCase.name}
                      className="text-foreground flex items-center gap-2 text-xs font-semibold sm:text-sm"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                          passed
                            ? 'border-[#00A884] bg-[#00A884] text-white'
                            : 'border-border bg-surface text-transparent',
                        )}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span className="leading-snug">{testCase.name}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            {storyOpen && (
              <div className="bg-background border-border rounded-[12px] border border-dashed p-3 text-xs leading-relaxed">
                <p className="text-primary-ink font-bold">{npcName}</p>
                {lesson.story.lines.map((line, idx) => (
                  <p key={idx} className="text-foreground mt-1">
                    {line}
                  </p>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Main 50/50 Workspace (D-09 mockup 02: Left = Editor + Nong Bit Hint; Right = Preview) */}
        {hasPreview ? (
          <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left 6 cols: Challenge/Code Editor + Warm Yellow Nong Bit Hint Card */}
            <section
              className={cn(
                'flex flex-col gap-3 lg:col-span-6',
                mobileTab === 'preview' && 'hidden lg:flex',
              )}
            >
              <div className={cn(mobileTab === 'mission' && 'hidden lg:block')}>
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
              </div>
            </section>

            {/* Right 6 cols: Unified Zero-Scroll Output Panel (Tabs for Stepper / Console / Preview) */}
            <section
              className={cn(
                'flex flex-col gap-2 lg:col-span-6',
                mobileTab !== 'preview' && 'hidden lg:flex',
              )}
            >
              {showOutputTabs && (
                <div
                  role="tablist"
                  aria-label={tOutputTabs('ariaLabel')}
                  className="border-border bg-surface flex flex-wrap items-center gap-1.5 rounded-[14px] border p-1 shadow-xs"
                >
                  {hasStepper && (
                    <button
                      type="button"
                      role="tab"
                      data-testid="output-tab-stepper"
                      aria-selected={activeOutputTab === 'stepper'}
                      onClick={() => setOutputTab('stepper')}
                      className={cn(
                        'inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-extrabold sm:text-sm',
                        activeOutputTab === 'stepper'
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                      )}
                    >
                      <PlayCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{tOutputTabs('stepper')}</span>
                    </button>
                  )}

                  {showConsole && (
                    <button
                      type="button"
                      role="tab"
                      data-testid="output-tab-console"
                      aria-selected={activeOutputTab === 'console'}
                      onClick={() => setOutputTab('console')}
                      className={cn(
                        'inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-extrabold sm:text-sm',
                        activeOutputTab === 'console'
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                      )}
                    >
                      <Terminal className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{tOutputTabs('console')}</span>
                      {consoleEntries.length > 0 && (
                        <span
                          aria-label={tOutputTabs('consoleCountAria', {
                            count: consoleEntries.length,
                          })}
                          className={cn(
                            'rounded-full px-1.5 py-0.5 font-mono text-[11px] leading-none font-bold',
                            hasConsoleError
                              ? 'bg-[#E17055] text-white'
                              : activeOutputTab === 'console'
                                ? 'bg-white/20 text-white'
                                : 'bg-success-soft text-success-ink',
                          )}
                        >
                          {consoleEntries.length}
                        </span>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    role="tab"
                    data-testid="output-tab-preview"
                    aria-selected={activeOutputTab === 'preview'}
                    onClick={() => setOutputTab('preview')}
                    className={cn(
                      'inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-extrabold sm:text-sm',
                      activeOutputTab === 'preview'
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-muted-foreground hover:bg-surface-muted hover:text-foreground',
                    )}
                  >
                    <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tOutputTabs('preview')}</span>
                  </button>
                </div>
              )}

              <div className={cn(showOutputTabs ? 'h-[304px]' : 'min-h-[304px] flex-1')}>
                {/* Keep PreviewPane always mounted so sandbox iframe executes code, console logs & tests */}
                <div className={cn('h-full', activeOutputTab !== 'preview' && 'hidden')}>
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

                {showConsole && activeOutputTab === 'console' && (
                  <ConsolePane entries={consoleEntries} visible={true} />
                )}

                {hasStepper && lesson.codeStepperData && activeOutputTab === 'stepper' && (
                  <CodeStepperWidget key={lesson.id} data={lesson.codeStepperData} />
                )}
              </div>
            </section>
          </div>
        ) : lesson.widget === 'page-inspector' && lesson.widgetData ? (
          /* Quiz + Interactive Widget (e.g. w0-l2): 2-Column 50/50 side-by-side so everything fits without scrolling */
          <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
            <section className="flex flex-col gap-3 lg:col-span-6">
              <PageInspectorWidget data={lesson.widgetData} />
            </section>

            <section className="flex flex-col gap-3 lg:col-span-6">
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
          </div>
        ) : (
          /* Non-preview lessons without widget (Predict / Quiz): Centered compact stack */
          <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3">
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
          </div>
        )}
      </main>

      {/* Always-visible Sticky Action Bar (Desktop & Mobile): Nong Bit Hint on left + Check CTA on right! */}
      <footer className="border-border/80 bg-background/95 fixed inset-x-0 bottom-0 z-30 border-t px-4 py-2.5 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenHintFromFooter}
              data-testid="hint-drawer-trigger"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[14px] border-2 border-[#FDCB6E] bg-[#FFF4D6] px-3.5 text-xs font-extrabold text-[#6E4400] shadow-xs transition-colors hover:bg-[#FFE9B3] sm:text-sm"
            >
              <Lightbulb className="h-4 w-4 shrink-0 text-[#B87A00]" aria-hidden="true" />
              <span>
                {hintLevel === 0
                  ? tHints('level1Button')
                  : tHints('openDrawerWithLevel', { level: hintLevel })}
              </span>
            </button>

            {savedIndicator && (
              <span className="text-muted-foreground hidden items-center gap-1.5 text-xs font-medium md:inline-flex">
                <Save className="text-success-ink h-3.5 w-3.5" aria-hidden="true" />
                <span>{tActions('saved')}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isLessonCleared && (
              <Button
                variant="secondary"
                size="default"
                onClick={handleRevealReviewSolution}
                data-testid="review-solution-btn"
                className="rounded-[14px] shadow-xs"
              >
                <Eye className="text-primary-ink h-4 w-4" aria-hidden="true" />
                <span>{tActions('showSolution')}</span>
              </Button>
            )}

            <Button
              variant="secondary"
              size="default"
              onClick={handleReset}
              className="rounded-[14px] px-5 shadow-xs"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{tActions('reset')}</span>
            </Button>

            <Button
              variant="game3d"
              size="lg"
              disabled={isChecking}
              onClick={handleCheckAnswer}
              data-testid="check-answer-btn"
              className="rounded-[14px] px-7"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>{isChecking ? tActions('checking') : tActions('check')}</span>
            </Button>
          </div>
        </div>
      </footer>

      {/* Zero-scroll Nong Bit Hint Modal (opens above viewport from Sticky Footer) */}
      {hintModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tHints('title')}
          data-testid="hint-modal"
          onClick={() => setHintModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-[20px] shadow-2xl"
          >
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
              onClose={() => setHintModalOpen(false)}
            />
          </div>
        </div>
      )}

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
        onGoToMap={() => handleNavigateAfterReward('/map')}
        onGoToNextLesson={() =>
          handleNavigateAfterReward(nextLesson ? `/lesson/${nextLesson.id}` : '/map')
        }
      />

      {/* Friendly Signup Prompt after 3 completed lessons as Guest */}
      <SignupPromptModal
        open={signupPromptOpen}
        completedCount={completedLessonsCount}
        onDismiss={() => {
          dismissSignupPrompt();
          setSignupPromptOpen(false);
          router.push(pendingNavHref ?? '/map');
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
