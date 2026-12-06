import { z } from 'zod';

export const CHALLENGE_TYPES = [
  'quiz',
  'blocks',
  'fill',
  'code',
  'bughunt',
  'predict',
  'boss',
] as const;

export const RUNTIMES = ['html', 'css', 'js', 'react', 'node-sim', 'sql'] as const;

export const WIDGET_TYPES = ['page-inspector', 'code-stepper', 'request-journey'] as const;

export type ChallengeType = (typeof CHALLENGE_TYPES)[number];
export type RuntimeType = (typeof RUNTIMES)[number];
export type WidgetType = (typeof WIDGET_TYPES)[number];

export const solutionExplanationItemSchema = z.object({
  line: z.number().int().positive().optional(),
  text: z.string().min(1),
});

export const lessonTestCaseSchema = z.object({
  name: z.string().min(1),
  assert: z.string().min(1),
  failMessage: z.string().min(1),
});

export const snippetItemSchema = z.object({
  label: z.string().min(1),
  code: z.string().min(1),
});

export const quizOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  feedback: z.string().min(1),
});

export const quizConfigSchema = z.object({
  question: z.string().min(1),
  options: z.array(quizOptionSchema).min(2),
  correctOptionId: z.string().min(1),
});

export const blockItemSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().optional(),
});

export const blocksConfigSchema = z.object({
  items: z.array(blockItemSchema).min(2),
  initialOrder: z.array(z.string().min(1)).min(2),
  correctOrder: z.array(z.string().min(1)).min(2),
  failMessage: z.string().min(1),
});

export const fillBlankSchema = z.object({
  id: z.string().min(1),
  placeholder: z.string().min(1),
  answer: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).optional(),
  failMessage: z.string().min(1),
});

export const fillConfigSchema = z.object({
  template: z.string().min(1),
  blanks: z.array(fillBlankSchema).min(1),
});

export const predictConfigSchema = z.object({
  codeSnippet: z.string().min(1),
  language: z.enum(['html', 'css', 'js']),
  question: z.string().min(1),
  options: z.array(quizOptionSchema).min(2),
  correctOptionId: z.string().min(1),
});

export const pageInspectorElementSchema = z.object({
  id: z.string().min(1),
  tag: z.string().min(1),
  previewText: z.string().min(1),
  code: z.string().min(1),
  analogy: z.string().min(1),
});

export const pageInspectorWidgetDataSchema = z.object({
  pageTitle: z.string().min(1),
  elements: z.array(pageInspectorElementSchema).min(2),
});

export const codeStepperStepSchema = z.object({
  line: z.number().int().positive(),
  explanation: z.string().min(1),
  variables: z.record(z.string().min(1), z.string()),
  output: z.string().optional(),
});

export const codeStepperWidgetDataSchema = z.object({
  title: z.string().min(1),
  codeLines: z.array(z.string()).min(1),
  steps: z.array(codeStepperStepSchema).min(2),
});

export const bossConfigSchema = z.object({
  name: z.string().min(1),
  taunt: z.string().min(1),
  hitLine: z.string().min(1),
  defeatLine: z.string().min(1),
});

export const codeFilesSchema = z
  .record(z.string().min(1), z.string())
  .refine((files) => Object.keys(files).length > 0, {
    message: 'ต้องมีไฟล์โค้ดอย่างน้อย 1 ไฟล์',
  });

export const lessonSchema = z
  .object({
    id: z.string().regex(/^w\d+-l\d+$/, 'id ต้องอยู่ในรูปแบบ w{world}-l{order} เช่น w0-l1'),
    world: z.number().int().min(0).max(8),
    order: z.number().int().positive(),
    title: z.string().min(1),
    type: z.enum(CHALLENGE_TYPES),
    runtime: z.enum(RUNTIMES),
    widget: z.enum(WIDGET_TYPES).nullable().optional(),
    widgetData: pageInspectorWidgetDataSchema.optional(),
    codeStepperData: codeStepperWidgetDataSchema.optional(),
    estimatedMinutes: z.number().int().min(1).max(30),
    concepts: z.array(z.string().min(1)).min(1),
    story: z.object({
      npc: z.string().min(1),
      lines: z.array(z.string().min(1)).min(1),
    }),
    analogy: z.string().min(1),
    instructions: z.string().min(1),
    starterCode: codeFilesSchema.optional(),
    solution: codeFilesSchema,
    solutionExplanation: z.array(solutionExplanationItemSchema).min(1),
    tests: z.array(lessonTestCaseSchema).optional(),
    hints: z.tuple([z.string().min(1), z.string().min(1)]),
    snippets: z.array(snippetItemSchema).optional(),
    bugLine: z.number().int().positive().optional(),
    quiz: quizConfigSchema.optional(),
    blocks: blocksConfigSchema.optional(),
    fill: fillConfigSchema.optional(),
    predict: predictConfigSchema.optional(),
    boss: bossConfigSchema.optional(),
    recap: z.string().min(1),
    realWorld: z.string().min(1),
    rewards: z.object({
      xp: z.number().int().positive(),
      coins: z.number().int().nonnegative(),
    }),
  })
  .superRefine((lesson, ctx) => {
    if (lesson.type === 'code' || lesson.type === 'bughunt' || lesson.type === 'boss') {
      if (!lesson.starterCode) {
        ctx.addIssue({
          code: 'custom',
          path: ['starterCode'],
          message: `ด่านประเภท ${lesson.type} ต้องมี starterCode`,
        });
      }
      if (!lesson.tests || lesson.tests.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['tests'],
          message: `ด่านประเภท ${lesson.type} ต้องมี tests อย่างน้อย 1 ข้อ`,
        });
      }
    }

    if (lesson.type === 'quiz') {
      if (!lesson.quiz) {
        ctx.addIssue({
          code: 'custom',
          path: ['quiz'],
          message: 'ด่านประเภท quiz ต้องมีฟิลด์ quiz',
        });
      } else if (!lesson.quiz.options.some((opt) => opt.id === lesson.quiz?.correctOptionId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['quiz', 'correctOptionId'],
          message: 'correctOptionId ต้องตรงกับ id ของตัวเลือกที่มีอยู่',
        });
      }
    }

    if (lesson.type === 'blocks') {
      if (!lesson.blocks) {
        ctx.addIssue({
          code: 'custom',
          path: ['blocks'],
          message: 'ด่านประเภท blocks ต้องมีฟิลด์ blocks',
        });
      } else {
        const ids = new Set(lesson.blocks.items.map((item) => item.id));
        if (lesson.blocks.initialOrder.length !== ids.size) {
          ctx.addIssue({
            code: 'custom',
            path: ['blocks', 'initialOrder'],
            message: 'initialOrder ต้องมีจำนวนบล็อกเท่ากับ items',
          });
        }
        if (lesson.blocks.correctOrder.length !== ids.size) {
          ctx.addIssue({
            code: 'custom',
            path: ['blocks', 'correctOrder'],
            message: 'correctOrder ต้องมีจำนวนบล็อกเท่ากับ items',
          });
        }
        for (const id of [...lesson.blocks.initialOrder, ...lesson.blocks.correctOrder]) {
          if (!ids.has(id)) {
            ctx.addIssue({
              code: 'custom',
              path: ['blocks'],
              message: `ไม่พบบล็อกรหัส ${id} ใน items`,
            });
          }
        }
      }
    }

    if (lesson.type === 'fill') {
      if (!lesson.fill) {
        ctx.addIssue({
          code: 'custom',
          path: ['fill'],
          message: 'ด่านประเภท fill ต้องมีฟิลด์ fill',
        });
      } else {
        for (const blank of lesson.fill.blanks) {
          if (!lesson.fill.template.includes(`{{${blank.id}}}`)) {
            ctx.addIssue({
              code: 'custom',
              path: ['fill', 'template'],
              message: `template ต้องมี placeholder {{${blank.id}}}`,
            });
          }
        }
      }
    }

    if (lesson.type === 'predict') {
      if (!lesson.predict) {
        ctx.addIssue({
          code: 'custom',
          path: ['predict'],
          message: 'ด่านประเภท predict ต้องมีฟิลด์ predict',
        });
      } else if (
        !lesson.predict.options.some((opt) => opt.id === lesson.predict?.correctOptionId)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['predict', 'correctOptionId'],
          message: 'correctOptionId ต้องตรงกับ id ของตัวเลือกที่มีอยู่',
        });
      }
    }

    if (lesson.widget === 'page-inspector' && !lesson.widgetData) {
      ctx.addIssue({
        code: 'custom',
        path: ['widgetData'],
        message: 'ด่านที่ใช้ widget: page-inspector ต้องมี widgetData',
      });
    }

    if (lesson.widget === 'code-stepper' && !lesson.codeStepperData) {
      ctx.addIssue({
        code: 'custom',
        path: ['codeStepperData'],
        message: 'ด่านที่ใช้ widget: code-stepper ต้องมี codeStepperData',
      });
    }
  });

export type Lesson = z.infer<typeof lessonSchema>;
export type LessonTestCase = z.infer<typeof lessonTestCaseSchema>;
export type SolutionExplanationItem = z.infer<typeof solutionExplanationItemSchema>;
export type PageInspectorWidgetData = z.infer<typeof pageInspectorWidgetDataSchema>;
export type CodeStepperWidgetData = z.infer<typeof codeStepperWidgetDataSchema>;

export const lessonsCollectionSchema = z.array(lessonSchema);
