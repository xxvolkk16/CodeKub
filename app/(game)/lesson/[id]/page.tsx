import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Hammer } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface LessonPlaceholderPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const tLesson = await getTranslations('lessonPlaceholder');
  const tBrand = await getTranslations('brand');
  return {
    title: `${tLesson('title')} | ${tBrand('name')}`,
  };
}

export default async function LessonPlaceholderPage({ params }: LessonPlaceholderPageProps) {
  const { id } = await params;
  const t = await getTranslations('lessonPlaceholder');

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-4 py-12 sm:px-6">
      <Card className="p-2">
        <CardHeader>
          <Badge variant="warning" className="w-fit">
            <Hammer className="h-4 w-4" aria-hidden="true" />
            <span>{t('badge')}</span>
          </Badge>
          <h1 className="text-foreground mt-3 text-2xl leading-snug font-bold tracking-tight sm:text-3xl">
            {t('title')}
          </h1>
          <p className="text-muted-foreground mt-2 text-base leading-relaxed">{t('description')}</p>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="border-border bg-background rounded-[12px] border px-4 py-3 text-sm">
            <span className="text-muted-foreground font-semibold">{t('lessonIdLabel')}: </span>
            <code className="text-primary-ink font-mono font-semibold">{id}</code>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-foreground text-base font-bold">{t('nextStepTitle')}</h2>
            <ul className="text-muted-foreground space-y-2 text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="text-success-ink mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{t('nextStep1')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="text-success-ink mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{t('nextStep2')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="text-success-ink mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{t('nextStep3')}</span>
              </li>
            </ul>
          </div>

          <Link
            href="/"
            className={cn(buttonVariants({ variant: 'game3d', size: 'default' }), 'w-fit')}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('backToHome')}</span>
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
