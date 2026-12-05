'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Bot, Code2, Eye, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ResumeBanner } from '@/components/marketing/resume-banner';
import { cn } from '@/lib/utils';

export function LandingHero() {
  const tHero = useTranslations('landing.hero');
  const tPreview = useTranslations('landing.preview');
  const tA11y = useTranslations('a11y');

  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 md:pt-16 md:pb-20">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="flex flex-col items-start gap-6 lg:col-span-7">
          <Badge variant="primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{tHero('badge')}</span>
          </Badge>

          <h1 className="text-foreground text-3xl leading-[1.3] font-bold tracking-tight sm:text-4xl lg:text-5xl">
            {tHero('title')}
          </h1>

          <p className="text-muted-foreground max-w-xl text-base leading-relaxed sm:text-lg">
            {tHero('subtitle')}
          </p>

          <div className="flex w-full flex-col items-start gap-3 sm:w-auto">
            <Link
              href="/lesson/w0-l1"
              aria-describedby="primary-cta-hint"
              className={cn(buttonVariants({ variant: 'game3d', size: 'lg' }), 'w-full sm:w-auto')}
            >
              <span>{tHero('primaryCta')}</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <p id="primary-cta-hint" className="text-muted-foreground text-sm font-medium">
              <span className="sr-only">{tA11y('primaryCtaHint')}: </span>
              {tHero('ctaSubtext')}
            </p>
            <ResumeBanner />
          </div>

          <div className="border-border bg-surface flex w-full max-w-xl items-start gap-3 rounded-[var(--radius-card)] border-2 p-4 shadow-sm">
            <div
              aria-hidden="true"
              className="bg-primary-soft text-primary-ink flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            >
              <Bot className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-primary-ink text-sm font-bold">{tHero('mascotLabel')}</p>
              <p className="text-foreground text-sm leading-relaxed">{tHero('mascotSpeech')}</p>
            </div>
          </div>
        </div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          className="lg:col-span-5"
        >
          <Card className="border-border bg-surface overflow-hidden border-2 p-5 shadow-md">
            <div className="mb-4 flex items-center justify-between gap-2">
              <Badge variant="success">{tPreview('firstMissionTag')}</Badge>
            </div>

            <div className="space-y-4">
              <div className="border-border rounded-[12px] border bg-[#1E1B2E] p-4 text-[#FFF9F0]">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#C8C2DE]">
                  <Code2 className="h-4 w-4 text-[#7DF0D4]" aria-hidden="true" />
                  <span>{tPreview('codeLabel')}</span>
                </div>
                <pre className="overflow-x-auto font-mono text-sm leading-relaxed">
                  <code>
                    <span className="text-[#A89BFF]">&lt;h1&gt;</span>
                    <span>{tPreview('shopSign')}</span>
                    <span className="text-[#A89BFF]">&lt;/h1&gt;</span>
                    {'\n'}
                    <span className="text-[#A89BFF]">&lt;p&gt;</span>
                    <span>{tPreview('shopTagline')}</span>
                    <span className="text-[#A89BFF]">&lt;/p&gt;</span>
                  </code>
                </pre>
              </div>

              <div className="border-border bg-background rounded-[12px] border-2 border-dashed p-4">
                <div className="text-muted-foreground mb-2 flex items-center gap-2 text-xs font-semibold">
                  <Eye className="text-success-ink h-4 w-4" aria-hidden="true" />
                  <span>{tPreview('resultLabel')}</span>
                </div>
                <div className="bg-surface rounded-[10px] p-4 shadow-xs">
                  <p className="text-foreground text-2xl font-bold">{tPreview('shopSign')}</p>
                  <p className="text-muted-foreground mt-1 text-sm">{tPreview('shopTagline')}</p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
