import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Compass } from 'lucide-react';
import { BgmToggleButton } from '@/components/ui/bgm-toggle-button';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const tA11y = await getTranslations('a11y');
  const tBrand = await getTranslations('brand');
  const tNav = await getTranslations('nav');
  const tFooter = await getTranslations('landing.footer');

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="focus:bg-primary sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-[var(--radius-button)] focus:px-4 focus:py-2 focus:font-semibold focus:text-white focus:shadow-lg"
      >
        {tA11y('skipToContent')}
      </a>

      <header className="border-border bg-background/95 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="text-foreground inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--radius-button)] px-1 font-bold"
          >
            <span
              aria-hidden="true"
              className="bg-primary flex h-10 w-10 items-center justify-center rounded-[12px] text-white shadow-sm"
            >
              <Compass className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-lg font-bold tracking-tight">{tBrand('name')}</span>
              <span className="text-muted-foreground text-xs font-medium">{tBrand('tagline')}</span>
            </span>
          </Link>

          <nav aria-label={tA11y('mainNavigation')} className="hidden items-center gap-2 md:flex">
            <a
              href="#how-it-works"
              className="text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center rounded-[var(--radius-button)] px-3 text-sm font-semibold transition-colors"
            >
              {tNav('howItWorks')}
            </a>
            <a
              href="#showcase"
              className="text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center rounded-[var(--radius-button)] px-3 text-sm font-semibold transition-colors"
            >
              {tNav('showcase')}
            </a>
            <a
              href="#faq"
              className="text-foreground hover:bg-surface-muted inline-flex min-h-[44px] items-center rounded-[var(--radius-button)] px-3 text-sm font-semibold transition-colors"
            >
              {tNav('faq')}
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <BgmToggleButton />
            <Link
              href="/lesson/w0-l1"
              className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'shrink-0')}
            >
              {tNav('startNow')}
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-border bg-surface border-t py-8">
        <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-sm sm:flex-row sm:px-6 sm:text-left">
          <p>{tFooter('note')}</p>
          <p>{tFooter('copyright')}</p>
        </div>
      </footer>
    </div>
  );
}
