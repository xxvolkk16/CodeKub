import { chromium, type Browser } from '@playwright/test';
import { buildLessonsContent } from './build-content';
import type { Lesson } from '../lib/content/schema';
import { buildSandboxSrcdoc, SANDBOX_TIMEOUT_MS } from '../lib/runtime/iframeRunner';
import {
  evaluateBlocksOrder,
  evaluateFillAnswers,
  evaluateQuizAnswer,
} from '../lib/testing/evaluate';
import type { TestExecutionResult } from '../lib/testing/harness';

const MAX_THAI_WORDS_PER_SENTENCE = 25;
const thaiWordSegmenter = new Intl.Segmenter('th', { granularity: 'word' });

function maxSentenceWordCount(text: string): number {
  const sentences = text
    .split(/[\n!?.]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let maxCount = 0;
  for (const sentence of sentences) {
    let count = 0;
    for (const segment of thaiWordSegmenter.segment(sentence)) {
      if (segment.isWordLike) {
        count += 1;
      }
    }
    if (count > maxCount) {
      maxCount = count;
    }
  }
  return maxCount;
}

function collectLessonStrings(lesson: Lesson): Array<{ field: string; text: string }> {
  const fields: Array<{ field: string; text: string }> = [
    { field: 'title', text: lesson.title },
    ...lesson.story.lines.map((line, i) => ({ field: `story.lines[${i}]`, text: line })),
    { field: 'analogy', text: lesson.analogy },
    { field: 'instructions', text: lesson.instructions },
    ...lesson.hints.map((hint, i) => ({ field: `hints[${i}]`, text: hint })),
    ...lesson.solutionExplanation.map((item, i) => ({
      field: `solutionExplanation[${i}].text`,
      text: item.text,
    })),
    { field: 'recap', text: lesson.recap },
    { field: 'realWorld', text: lesson.realWorld },
  ];

  if (lesson.tests) {
    lesson.tests.forEach((t, i) => {
      fields.push({ field: `tests[${i}].name`, text: t.name });
      fields.push({ field: `tests[${i}].failMessage`, text: t.failMessage });
    });
  }
  if (lesson.quiz) {
    fields.push({ field: 'quiz.question', text: lesson.quiz.question });
    lesson.quiz.options.forEach((opt, i) => {
      fields.push({ field: `quiz.options[${i}].label`, text: opt.label });
      fields.push({ field: `quiz.options[${i}].feedback`, text: opt.feedback });
    });
  }
  if (lesson.blocks) {
    fields.push({ field: 'blocks.failMessage', text: lesson.blocks.failMessage });
  }
  if (lesson.fill) {
    lesson.fill.blanks.forEach((blank, i) => {
      fields.push({ field: `fill.blanks[${i}].failMessage`, text: blank.failMessage });
    });
  }
  if (lesson.predict) {
    fields.push({ field: 'predict.question', text: lesson.predict.question });
    lesson.predict.options.forEach((opt, i) => {
      fields.push({ field: `predict.options[${i}].label`, text: opt.label });
      fields.push({ field: `predict.options[${i}].feedback`, text: opt.feedback });
    });
  }
  if (lesson.codeStepperData) {
    fields.push({ field: 'codeStepperData.title', text: lesson.codeStepperData.title });
    lesson.codeStepperData.steps.forEach((step, i) => {
      fields.push({
        field: `codeStepperData.steps[${i}].explanation`,
        text: step.explanation,
      });
    });
  }

  return fields;
}

/**
 * Runs a coding lesson's test suite inside real Chromium via Playwright using the exact
 * same `buildSandboxSrcdoc` + `<iframe sandbox="allow-scripts">` harness used in production (D-07).
 */
async function runCodeLessonInChromium(
  browser: Browser,
  lesson: Lesson,
  files: Record<string, string>,
): Promise<TestExecutionResult[]> {
  const runId = `ci-${lesson.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const tests = lesson.tests ?? [];
  const built = buildSandboxSrcdoc(files, {
    runId,
    tests,
    runTests: true,
  });

  if (built.syntaxError) {
    return tests.map((t) => ({
      name: t.name,
      passed: false,
      failMessage: t.failMessage,
      error: built.syntaxError?.message,
    }));
  }

  const page = await browser.newPage();
  try {
    await page.setContent('<!DOCTYPE html><html lang="th"><body></body></html>');

    const results = await page.evaluate(
      ({ srcdoc, expectedRunId, timeoutMs }) => {
        return new Promise<TestExecutionResult[]>((resolve, reject) => {
          let settled = false;
          const timer = window.setTimeout(() => {
            if (settled) return;
            settled = true;
            reject(new Error('__CQ_TIMEOUT__'));
          }, timeoutMs);

          window.addEventListener('message', (event: MessageEvent) => {
            if (settled) return;
            const data = event.data as
              | {
                  __cq?: boolean;
                  runId?: string;
                  type?: string;
                  results?: TestExecutionResult[];
                }
              | undefined;
            if (!data || data.__cq !== true || data.runId !== expectedRunId) return;
            if (data.type === 'result') {
              settled = true;
              window.clearTimeout(timer);
              resolve(data.results ?? []);
            }
          });

          const iframe = document.createElement('iframe');
          iframe.setAttribute('sandbox', 'allow-scripts');
          iframe.srcdoc = srcdoc;
          document.body.appendChild(iframe);
        });
      },
      {
        srcdoc: built.srcdoc,
        expectedRunId: runId,
        timeoutMs: SANDBOX_TIMEOUT_MS,
      },
    );

    return results;
  } finally {
    await page.close();
  }
}

async function validateAllContent(): Promise<void> {
  const lessons = await buildLessonsContent();
  const errors: string[] = [];

  const needsBrowser = lessons.some(
    (l) => l.type === 'code' || l.type === 'bughunt' || l.type === 'boss',
  );
  const browser = needsBrowser ? await chromium.launch() : null;

  try {
    for (const lesson of lessons) {
      // D-08 (Phase 4): Forbid "ผิด" AND sentences > 25 Thai words as strict ERROR
      for (const entry of collectLessonStrings(lesson)) {
        if (entry.text.includes('ผิด')) {
          errors.push(`[${lesson.id}] ${entry.field} มีคำต้องห้าม "ผิด": "${entry.text}"`);
        }
        const wordCount = maxSentenceWordCount(entry.text);
        if (wordCount > MAX_THAI_WORDS_PER_SENTENCE) {
          errors.push(
            `[${lesson.id}] ${entry.field} มีประโยคยาว ${wordCount} คำ (เกณฑ์ D-08 ≤ ${MAX_THAI_WORDS_PER_SENTENCE} คำ): "${entry.text}"`,
          );
        }
      }

      // D-07: Validate code lessons in real Chromium using production iframeRunner + harness
      if (lesson.type === 'code' || lesson.type === 'bughunt' || lesson.type === 'boss') {
        if (!browser) continue;

        const starterResults = await runCodeLessonInChromium(
          browser,
          lesson,
          lesson.starterCode ?? {},
        );
        if (starterResults.every((r) => r.passed)) {
          errors.push(`[${lesson.id}] starterCode ต้องไม่ผ่าน tests แต่กลับผ่านทุกข้อ`);
        }

        const solutionResults = await runCodeLessonInChromium(browser, lesson, lesson.solution);
        const failedSolutionTests = solutionResults.filter((r) => !r.passed);
        if (failedSolutionTests.length > 0) {
          const detail = failedSolutionTests
            .map((t) => `${t.name}${t.error ? ` (${t.error})` : ''}`)
            .join(', ');
          errors.push(`[${lesson.id}] solution ไม่ผ่าน tests: ${detail}`);
        }
      } else if (lesson.type === 'quiz' || lesson.type === 'predict') {
        const cfg = lesson.type === 'predict' ? lesson.predict : lesson.quiz;
        if (cfg) {
          if (evaluateQuizAnswer(lesson, null).passed) {
            errors.push(`[${lesson.id}] คำตอบว่างต้องไม่ผ่าน`);
          }
          const wrongOption = cfg.options.find((opt) => opt.id !== cfg.correctOptionId);
          if (wrongOption && evaluateQuizAnswer(lesson, wrongOption.id).passed) {
            errors.push(`[${lesson.id}] ตัวเลือกที่ไม่ใช่คำตอบถูกไม่ควรผ่าน`);
          }
          if (!evaluateQuizAnswer(lesson, cfg.correctOptionId).passed) {
            errors.push(`[${lesson.id}] correctOptionId ไม่ผ่านการตรวจ`);
          }
        }
      } else if (lesson.type === 'blocks' && lesson.blocks) {
        if (evaluateBlocksOrder(lesson, lesson.blocks.initialOrder).passed) {
          errors.push(`[${lesson.id}] initialOrder ของ blocks ต้องไม่ตรงกับ correctOrder`);
        }
        if (!evaluateBlocksOrder(lesson, lesson.blocks.correctOrder).passed) {
          errors.push(`[${lesson.id}] correctOrder ของ blocks ไม่ผ่านการตรวจ`);
        }
      } else if (lesson.type === 'fill' && lesson.fill) {
        if (evaluateFillAnswers(lesson, {}).passed) {
          errors.push(`[${lesson.id}] คำตอบว่างของ fill ต้องไม่ผ่าน`);
        }
        const correctMap = Object.fromEntries(lesson.fill.blanks.map((b) => [b.id, b.answer]));
        if (!evaluateFillAnswers(lesson, correctMap).passed) {
          errors.push(`[${lesson.id}] คำตอบเฉลยของ fill ไม่ผ่านการตรวจ`);
        }
      }
    }
  } finally {
    await browser?.close();
  }

  if (errors.length > 0) {
    console.error('❌ Content CI validation failed:');
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  console.log(
    `✅ Content CI (Chromium) passed for all ${lessons.length} lessons (solution ✓, starter ✗, copy ✓)`,
  );
}

validateAllContent().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
