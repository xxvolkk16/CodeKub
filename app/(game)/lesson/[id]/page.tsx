import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { LessonPlayer } from '@/components/lesson/LessonPlayer';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getAllLessons, getLessonById, getNextLesson } from '@/lib/content/loader';
import { cn } from '@/lib/utils';

interface LessonPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { id } = await params;
  const lesson = getLessonById(id);
  const tBrand = await getTranslations('brand');
  const tNotFound = await getTranslations('lesson.notFound');

  return {
    title: `${lesson ? lesson.title : tNotFound('title')} | ${tBrand('name')}`,
  };
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { id } = await params;
  const lesson = getLessonById(id);

  if (!lesson) {
    const t = await getTranslations('lesson.notFound');
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
        <Card className="p-2">
          <CardHeader>
            <h1 className="text-2xl font-bold text-foreground">{t('title')}</h1>
            <p className="mt-2 text-base text-muted-foreground">{t('description')}</p>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link
              href="/lesson/w0-l1"
              className={cn(buttonVariants({ variant: 'game3d', size: 'default' }))}
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>{t('goFirstLesson')}</span>
            </Link>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: 'secondary', size: 'default' }))}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t('backHome')}</span>
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  const allLessons = getAllLessons();
  const nextLesson = getNextLesson(lesson.id);

  return <LessonPlayer lesson={lesson} allLessons={allLessons} nextLesson={nextLesson} />;
}
