import type { Lesson } from '@/lib/content/schema';
import type { TestExecutionResult } from '@/lib/testing/harness';

export interface NonCodeEvaluation {
  passed: boolean;
  results: TestExecutionResult[];
  feedback?: string;
}

export function renderBlocksCode(lesson: Lesson, order: string[]): string {
  if (!lesson.blocks) return '';
  const itemById = new Map(lesson.blocks.items.map((item) => [item.id, item]));
  return order
    .map((id) => itemById.get(id)?.code ?? '')
    .filter(Boolean)
    .join('\n');
}

export function renderFillCode(lesson: Lesson, answers: Record<string, string>): string {
  if (!lesson.fill) return '';
  let rendered = lesson.fill.template;
  for (const blank of lesson.fill.blanks) {
    const value = answers[blank.id] ?? '';
    rendered = rendered.replaceAll(`{{${blank.id}}}`, value);
  }
  return rendered;
}

export function evaluateQuizAnswer(
  lesson: Lesson,
  selectedOptionId: string | null,
): NonCodeEvaluation {
  const config = lesson.type === 'predict' ? lesson.predict : lesson.quiz;
  if (!config) {
    return { passed: false, results: [] };
  }

  if (!selectedOptionId) {
    return {
      passed: false,
      results: [
        {
          name: config.question,
          passed: false,
          failMessage: 'ลองเลือกคำตอบที่คิดว่าใช่ก่อนกดตรวจนะ',
        },
      ],
      feedback: 'ลองเลือกคำตอบที่คิดว่าใช่ก่อนกดตรวจนะ',
    };
  }

  const chosen = config.options.find((opt) => opt.id === selectedOptionId);
  const passed = selectedOptionId === config.correctOptionId;
  const feedback = chosen?.feedback ?? 'ลองอ่านโจทย์และพิจารณาตัวเลือกใหม่อีกทีนะ';

  return {
    passed,
    results: [
      {
        name: config.question,
        passed,
        failMessage: feedback,
      },
    ],
    feedback,
  };
}

export function evaluateBlocksOrder(lesson: Lesson, order: string[]): NonCodeEvaluation {
  if (!lesson.blocks) {
    return { passed: false, results: [] };
  }

  const expected = lesson.blocks.correctOrder;
  const passed =
    order.length === expected.length && order.every((id, index) => id === expected[index]);

  return {
    passed,
    results: [
      {
        name: 'เรียงลำดับบล็อกโค้ดครบถ้วน',
        passed,
        failMessage: lesson.blocks.failMessage,
      },
    ],
    feedback: passed ? undefined : lesson.blocks.failMessage,
  };
}

export function evaluateFillAnswers(
  lesson: Lesson,
  answers: Record<string, string>,
): NonCodeEvaluation {
  if (!lesson.fill) {
    return { passed: false, results: [] };
  }

  const results: TestExecutionResult[] = lesson.fill.blanks.map((blank, index) => {
    const rawValue = (answers[blank.id] ?? '').trim();
    const accepted = [blank.answer, ...(blank.acceptedAnswers ?? [])].map((v) => v.trim());
    const passed = accepted.includes(rawValue);

    return {
      name: `ช่องว่างที่ ${index + 1} (${blank.placeholder})`,
      passed,
      failMessage: blank.failMessage,
    };
  });

  const firstFail = results.find((r) => !r.passed);
  return {
    passed: results.every((r) => r.passed),
    results,
    feedback: firstFail?.failMessage,
  };
}
