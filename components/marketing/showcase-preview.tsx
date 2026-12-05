import { CheckCircle2, ShoppingBag, Terminal } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export async function ShowcasePreview() {
  const t = await getTranslations('landing.showcase');

  return (
    <section id="showcase" aria-labelledby="showcase-heading" className="py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-primary-ink text-sm font-bold">{t('eyebrow')}</p>
          <h2
            id="showcase-heading"
            className="text-foreground mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {t('heading')}
          </h2>
          <p className="text-muted-foreground mt-3 text-base">{t('description')}</p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <Badge variant="primary" className="w-fit">
                {t('card1.world')}
              </Badge>
              <CardTitle className="mt-2">{t('card1.title')}</CardTitle>
              <p className="text-muted-foreground text-sm">{t('card1.summary')}</p>
            </CardHeader>
            <CardContent>
              <div className="border-border bg-background rounded-[12px] border p-4">
                <p className="text-foreground text-sm font-bold">{t('card1.menuTitle')}</p>
                <ul className="text-muted-foreground mt-2 space-y-1.5 text-sm">
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className="text-success-ink h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('card1.item1')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className="text-success-ink h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('card1.item2')}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className="text-success-ink h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('card1.item3')}</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <Badge variant="warning" className="w-fit">
                {t('card2.world')}
              </Badge>
              <CardTitle className="mt-2">{t('card2.title')}</CardTitle>
              <p className="text-muted-foreground text-sm">{t('card2.summary')}</p>
            </CardHeader>
            <CardContent>
              <div className="border-border bg-background flex items-center justify-between rounded-[12px] border p-4">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="text-primary-ink h-5 w-5" aria-hidden="true" />
                  <span className="text-foreground text-sm font-semibold">
                    {t('card2.totalLabel')}
                  </span>
                </div>
                <span className="text-primary-ink font-mono text-lg font-bold">
                  {t('card2.totalValue')}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <Badge variant="success" className="w-fit">
                {t('card3.world')}
              </Badge>
              <CardTitle className="mt-2">{t('card3.title')}</CardTitle>
              <p className="text-muted-foreground text-sm">{t('card3.summary')}</p>
            </CardHeader>
            <CardContent>
              <div className="border-border rounded-[12px] border bg-[#1E1B2E] p-4 font-mono text-xs text-[#FFF9F0]">
                <div className="flex items-center gap-2 text-[#7DF0D4]">
                  <Terminal className="h-4 w-4" aria-hidden="true" />
                  <span>POST /orders</span>
                </div>
                <p className="mt-2 text-[#C8C2DE]">
                  {t('card3.statusLabel')}:{' '}
                  <span className="font-semibold text-[#7DF0D4]">{t('card3.statusValue')}</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
