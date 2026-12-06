import { describe, expect, it } from 'vitest';
import { getLessonById } from '@/lib/content/loader';
import { computeSolutionDiff } from '@/lib/lesson/diff';
import {
  evaluateBlocksOrder,
  evaluateFillAnswers,
  evaluateQuizAnswer,
  renderBlocksCode,
  renderFillCode,
} from '@/lib/testing/evaluate';
import { runTestsInDocument } from '@/lib/testing/harness';

describe('Test harness & challenge evaluators', () => {
  it('evaluates dom.count, dom.text, dom.attr, console.logs, and run() in DOM', () => {
    document.body.innerHTML = '<h1 id="title" data-shop="kanom">ร้านขนมป้าแดง</h1>';
    (window as unknown as Record<string, unknown>).addPrice = (a: number, b: number) => a + b;

    const results = runTestsInDocument(
      document,
      window,
      [
        { name: 'h1 count', assert: "dom.count('h1') === 1", failMessage: 'fail' },
        { name: 'h1 text', assert: "dom.text('h1') === 'ร้านขนมป้าแดง'", failMessage: 'fail' },
        {
          name: 'h1 attr',
          assert: "dom.attr('#title', 'data-shop') === 'kanom'",
          failMessage: 'fail',
        },
        { name: 'console logs', assert: "console.logs()[0] === 'สวัสดี'", failMessage: 'fail' },
        { name: 'run fn', assert: "run('addPrice', 20, 25) === 45", failMessage: 'fail' },
      ],
      {
        logs: ['สวัสดี'],
        source: { html: document.body.innerHTML, css: '', js: '' },
      },
    );

    expect(results.every((r) => r.passed)).toBe(true);
  });

  it('supports interactive DOM helpers dom.click, dom.input, dom.value, and dom.hasClass', () => {
    document.body.innerHTML =
      '<input id="name" /><button id="add" class="btn active">+</button><span id="out">0</span>';
    let count = 0;
    document.querySelector('#add')?.addEventListener('click', () => {
      count += 1;
      const out = document.querySelector('#out');
      if (out) out.textContent = String(count);
    });
    document.querySelector('#name')?.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement;
      const out = document.querySelector('#out');
      if (out) out.textContent = target.value;
    });

    const results = runTestsInDocument(
      document,
      window,
      [
        { name: 'hasClass', assert: "dom.hasClass('#add', 'active')", failMessage: 'fail' },
        {
          name: 'click updates dom',
          assert: "dom.click('#add') && dom.text('#out') === '1'",
          failMessage: 'fail',
        },
        {
          name: 'input updates dom',
          assert:
            "dom.input('#name', 'ป้าแดง') && dom.value('#name') === 'ป้าแดง' && dom.text('#out') === 'ป้าแดง'",
          failMessage: 'fail',
        },
      ],
      {
        logs: [],
        source: { html: document.body.innerHTML, css: '', js: '' },
      },
    );

    expect(results.every((r) => r.passed)).toBe(true);
  });

  it('evaluates quiz, blocks, and fill challenges accurately', () => {
    const quizLesson = getLessonById('w0-l2')!;
    expect(evaluateQuizAnswer(quizLesson, 'opt-b').passed).toBe(false);
    expect(evaluateQuizAnswer(quizLesson, 'opt-a').passed).toBe(true);

    const blocksLesson = getLessonById('w1-l1')!;
    expect(evaluateBlocksOrder(blocksLesson, blocksLesson.blocks!.initialOrder).passed).toBe(false);
    expect(evaluateBlocksOrder(blocksLesson, blocksLesson.blocks!.correctOrder).passed).toBe(true);
    expect(renderBlocksCode(blocksLesson, blocksLesson.blocks!.correctOrder)).toContain(
      'ร้านขนมป้าแดง',
    );

    const fillLesson = getLessonById('w1-l2')!;
    expect(evaluateFillAnswers(fillLesson, { openTag: 'h1', closeTag: 'p' }).passed).toBe(false);
    expect(evaluateFillAnswers(fillLesson, { openTag: 'p', closeTag: 'p' }).passed).toBe(true);
    expect(renderFillCode(fillLesson, { openTag: 'p', closeTag: 'p' })).toContain('<p>');
  });

  it('computes line-by-line solution diff for Hint Level 3 (D-03, FX-08)', () => {
    const diff = computeSolutionDiff(
      '<h1>ร้านลึกลับ</h1>\n<p>ขนมไทย</p>',
      '<h1>ร้านขนมป้าแดง</h1>\n<p>ขนมไทย</p>',
    );
    expect(diff).toEqual([
      { type: 'removed', text: '<h1>ร้านลึกลับ</h1>', solutionLineNumber: null },
      { type: 'added', text: '<h1>ร้านขนมป้าแดง</h1>', solutionLineNumber: 1 },
      { type: 'unchanged', text: '<p>ขนมไทย</p>', solutionLineNumber: 2 },
    ]);
  });
});
