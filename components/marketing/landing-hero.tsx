'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Code2, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NongBitMascot } from '@/components/ui/pixel-mascot';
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

          <div className="border-warning bg-warning-soft/70 flex w-full max-w-xl items-start gap-3 rounded-[var(--radius-card)] border-2 p-4 shadow-sm">
            <div
              aria-hidden="true"
              className="bg-surface flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-xs"
            >
              <NongBitMascot className="h-10 w-10" mood="tip" />
            </div>
            <div className="space-y-1">
              <p className="text-warning-ink text-sm font-bold">{tHero('mascotLabel')}</p>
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
              <div className="overflow-hidden rounded-[12px] border border-[#352F52] bg-[#1E1B2E] text-[#FFF9F0] shadow-xs">
                <div className="flex items-center justify-between border-b border-[#352F52] bg-[#171426] px-3.5 py-2 text-xs font-semibold text-[#C8C2DE]">
                  <span className="inline-flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                    </span>
                    <Code2 className="ml-1 h-3.5 w-3.5 text-[#7DF0D4]" aria-hidden="true" />
                    <span className="font-mono">{tPreview('codeLabel')}</span>
                  </span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed">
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

              <div className="border-border bg-surface overflow-hidden rounded-[12px] border-2 shadow-xs">
                <div className="border-border bg-surface-muted flex items-center gap-2 border-b px-3 py-2">
                  <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                  </span>
                  <span className="bg-surface text-muted-foreground flex-1 truncate rounded-full px-3 py-0.5 font-mono text-[11px] font-medium">
                    preview.html • {tPreview('resultLabel')}
                  </span>
                </div>
                <div className="bg-primary px-4 py-3 text-center text-white">
                  <p className="text-xl font-bold">{tPreview('shopSign')}</p>
                  <p className="mt-0.5 text-xs font-medium text-white">{tPreview('shopTagline')}</p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
