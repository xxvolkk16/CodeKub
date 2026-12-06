import { describe, expect, it } from 'vitest';
import { GLOSSARY_ENTRIES } from '@/lib/content/glossary';
import { getAllLessons, getLessonById, getNextLesson } from '@/lib/content/loader';
import { CHALLENGE_TYPES, lessonSchema } from '@/lib/content/schema';

describe('Lesson content schema & loader (D-03, D-04)', () => {
  it('loads all 6 sample lessons covering all 6 non-boss challenge types', () => {
    const lessons = getAllLessons();
    expect(lessons.length).toBeGreaterThanOrEqual(6);

    const types = new Set(lessons.map((l) => l.type));
    expect(types.has('code')).toBe(true);
    expect(types.has('quiz')).toBe(true);
    expect(types.has('blocks')).toBe(true);
    expect(types.has('fill')).toBe(true);
    expect(types.has('bughunt')).toBe(true);
    expect(types.has('predict')).toBe(true);

    expect(getLessonById('w0-l1')?.title).toBe('แก้ป้ายร้านแรกของคุณ');
    expect(getNextLesson('w0-l1')?.id).toBe('w0-l2');
  });

  it('enforces exactly 7 challenge types and rejects legacy "interactive" type (D-04)', () => {
    expect(CHALLENGE_TYPES).toEqual([
      'quiz',
      'blocks',
      'fill',
      'code',
      'bughunt',
      'predict',
      'boss',
    ]);

    const firstLesson = getLessonById('w0-l1');
    const result = lessonSchema.safeParse({
      ...firstLesson,
      type: 'interactive',
    });
    expect(result.success).toBe(false);
  });

  it('enforces exactly 2 hint levels and requires solutionExplanation for level 3 (D-03)', () => {
    const firstLesson = getLessonById('w0-l1');
    const badHints = lessonSchema.safeParse({
      ...firstLesson,
      hints: ['คำใบ้เดียว'],
    });
    expect(badHints.success).toBe(false);

    const missingExplanation = lessonSchema.safeParse({
      ...firstLesson,
      solutionExplanation: [],
    });
    expect(missingExplanation.success).toBe(false);

    // D-06: line is optional in solutionExplanation for non-code lessons
    const quizLesson = getLessonById('w0-l2');
    const withoutLine = lessonSchema.safeParse({
      ...quizLesson,
      solutionExplanation: [{ text: 'Frontend คือหน้าร้านที่ลูกค้าเห็นและใช้งาน' }],
    });
    expect(withoutLine.success).toBe(true);
  });

  it('includes complete Phase 4 Frontend curriculum Worlds 0–3 (52 lessons, 3 Bosses, CodeStepper & Glossary)', () => {
    const all = getAllLessons();
    expect(all.length).toBe(52);

    const w0 = all.filter((l) => l.world === 0);
    const w1 = all.filter((l) => l.world === 1);
    const w2 = all.filter((l) => l.world === 2);
    const w3 = all.filter((l) => l.world === 3);

    expect(w0.map((l) => l.id)).toEqual(['w0-l1', 'w0-l2', 'w0-l3', 'w0-l4', 'w0-l5']);
    expect(w1.length).toBe(13);
    expect(w2.length).toBe(15);
    expect(w3.length).toBe(19);

    expect(getLessonById('w0-l5')?.widget).toBe('page-inspector');
    expect(getLessonById('w1-l13')?.type).toBe('boss');
    expect(getLessonById('w2-l15')?.type).toBe('boss');
    expect(getLessonById('w3-l19')?.type).toBe('boss');

    expect(getLessonById('w3-l2')?.widget).toBe('code-stepper');
    expect(getLessonById('w3-l6')?.widget).toBe('code-stepper');
    expect(getLessonById('w3-l13')?.widget).toBe('code-stepper');

    expect(GLOSSARY_ENTRIES.length).toBeGreaterThanOrEqual(15);
    for (const entry of GLOSSARY_ENTRIES) {
      expect(entry.analogyTh).not.toContain('ผิด');
      expect(entry.meaningTh).not.toContain('ผิด');
    }
  });
});
