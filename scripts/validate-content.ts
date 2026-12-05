import { JSDOM } from 'jsdom';
import { buildLessonsContent } from './build-content';
import type { Lesson } from '../lib/content/schema';
import { guardInfiniteLoops } from '../lib/runtime/loopGuard';
import { extractSourceFiles } from '../lib/runtime/iframeRunner';
import {
  evaluateBlocksOrder,
  evaluateFillAnswers,
  evaluateQuizAnswer,
} from '../lib/testing/evaluate';
import { runTestsInDocument } from '../lib/testing/harness';

const thaiWordSegmenter = new Intl.Segmenter('th', { granularity: 'word' });

function countThaiWords(sentence: string): number {
  let count = 0;
  for (const segment of thaiWordSegmenter.segment(sentence)) {
    if (segment.isWordLike) {
      count += 1;
    }
  }
  return count;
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

  return fields;
}

function runCodeLessonWithJsdom(lesson: Lesson, files: Record<string, string>) {
  const source = extractSourceFiles(files);
  const dom = new JSDOM(
    `<!DOCTYPE html><html lang="th"><head><style>${source.css}</style></head><body>${source.html}</body></html>`,
    { runScripts: 'dangerously' },
  );

  const logs: string[] = [];
  const win = dom.window as unknown as Window & {
    console: { log: (...args: unknown[]) => void };
    eval: (code: string) => unknown;
  };

  win.console.log = (...args: unknown[]) => {
    logs.push(args.map((a) => String(a)).join(' '));
  };

  if (source.js.trim()) {
    const guarded = guardInfiniteLoops(source.js);
    if (!guarded.ok) {
      return (lesson.tests ?? []).map((t) => ({
        name: t.name,
        passed: false,
        failMessage: t.failMessage,
        error: guarded.error.message,
      }));
    }
    win.eval(guarded.code);
  }

  return runTestsInDocument(dom.window.document, win, lesson.tests ?? [], {
    logs,
    source,
  });
}

async function validateAllContent(): Promise<void> {
  const lessons = await buildLessonsContent();
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const lesson of lessons) {
    // 1. Check Thai microcopy guidelines (NX-14: no punitive word "ผิด", concise sentences)
    for (const entry of collectLessonStrings(lesson)) {
      if (entry.text.includes('ผิด')) {
        errors.push(`[${lesson.id}] ${entry.field} มีคำต้องห้าม "ผิด": "${entry.text}"`);
      }
      const wordCount = countThaiWords(entry.text);
      if (wordCount > 28) {
        warnings.push(
          `[${lesson.id}] ${entry.field} ยาว ${wordCount} คำ (แนะนำ ≤ 25 คำ/ประโยค): "${entry.text}"`,
        );
      }
    }

    // 2. Verify starter FAILS and solution PASSES
    if (lesson.type === 'code' || lesson.type === 'bughunt' || lesson.type === 'boss') {
      const starterResults = runCodeLessonWithJsdom(lesson, lesson.starterCode ?? {});
      if (starterResults.every((r) => r.passed)) {
        errors.push(`[${lesson.id}] starterCode ต้องไม่ผ่าน tests แต่กลับผ่านทุกข้อ`);
      }

      const solutionResults = runCodeLessonWithJsdom(lesson, lesson.solution);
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
        const emptyEval = evaluateQuizAnswer(lesson, null);
        if (emptyEval.passed) {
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

  for (const warning of warnings) {
    console.warn(`⚠ ${warning}`);
  }

  if (errors.length > 0) {
    console.error('❌ Content CI validation failed:');
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  console.log(`✅ Content CI passed for all ${lessons.length} lessons (solution ✓, starter ✗, copy ✓)`);
}

validateAllContent().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
