'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, CheckCircle2, FileCode2, Play, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import YAML from 'yaml';
import { LessonPlayer } from '@/components/lesson/LessonPlayer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { lessonSchema, type Lesson } from '@/lib/content/schema';

export interface LessonPreviewClientProps {
  sampleYaml: string;
}

export function LessonPreviewClient({ sampleYaml }: LessonPreviewClientProps) {
  const t = useTranslations('lesson.previewTool');
  const [yamlText, setYamlText] = useState(sampleYaml);
  const [parsedLesson, setParsedLesson] = useState<Lesson | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const handleValidateAndPreview = () => {
    setValidationErrors([]);
    try {
      const raw: unknown = YAML.parse(yamlText);
      const checked = lessonSchema.safeParse(raw);
      if (!checked.success) {
        setParsedLesson(null);
        setValidationErrors(
          checked.error.issues.map(
            (issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`,
          ),
        );
        return;
      }
      setParsedLesson(checked.data);
    } catch (err: unknown) {
      setParsedLesson(null);
      setValidationErrors([err instanceof Error ? err.message : String(err)]);
    }
  };

  return (
    <div className="bg-background min-h-screen">
      <header className="border-border bg-surface border-b px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileCode2 className="text-primary-ink h-5 w-5" aria-hidden="true" />
            <div>
              <h1 className="text-foreground text-base font-extrabold">{t('title')}</h1>
              <p className="text-muted-foreground text-xs">{t('subtitle')}</p>
            </div>
          </div>
          <Link
            href="/map"
            className="border-border bg-background text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 text-xs font-bold"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('backToMap')}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6">
        <section className="border-border bg-surface space-y-3 rounded-[20px] border-2 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="yaml-preview-input" className="text-foreground text-sm font-extrabold">
              {t('yamlLabel')}
            </label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setYamlText(sampleYaml)}
              >
                <Sparkles className="text-primary-ink h-4 w-4" aria-hidden="true" />
                <span>{t('loadSample')}</span>
              </Button>
              <Button
                type="button"
                variant="game3d"
                size="sm"
                onClick={handleValidateAndPreview}
                data-testid="yaml-preview-run-btn"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{t('validateButton')}</span>
              </Button>
            </div>
          </div>

          <textarea
            id="yaml-preview-input"
            rows={12}
            value={yamlText}
            onChange={(e) => setYamlText(e.target.value)}
            spellCheck={false}
            className="border-border bg-editor-bg text-editor-fg focus:border-primary w-full rounded-[14px] border-2 p-4 font-mono text-xs leading-relaxed focus:outline-none"
          />

          {validationErrors.length > 0 && (
            <div
              role="alert"
              className="border-warning bg-warning-soft text-warning-ink space-y-1 rounded-[12px] border-2 p-3.5 text-xs"
            >
              <p className="font-extrabold">{t('invalidTitle')}</p>
              <ul className="list-disc space-y-0.5 pl-4 font-mono">
                {validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {parsedLesson && (
            <Badge variant="success">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('validBadge')}</span>
            </Badge>
          )}
        </section>

        {parsedLesson && (
          <section className="border-primary/30 overflow-hidden rounded-[22px] border-2 shadow-md">
            <LessonPlayer
              key={`${parsedLesson.id}-${parsedLesson.title}`}
              lesson={parsedLesson}
              allLessons={[parsedLesson]}
            />
          </section>
        )}
      </main>
    </div>
  );
}
