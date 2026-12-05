import { Database, Server, Store } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export async function AnalogyPillars() {
  const t = await getTranslations('landing.pillars');

  const items = [
    {
      key: 'frontend',
      icon: Store,
      badgeVariant: 'primary' as const,
      tag: t('frontend.tag'),
      title: t('frontend.title'),
      description: t('frontend.description'),
    },
    {
      key: 'backend',
      icon: Server,
      badgeVariant: 'warning' as const,
      tag: t('backend.tag'),
      title: t('backend.title'),
      description: t('backend.description'),
    },
    {
      key: 'database',
      icon: Database,
      badgeVariant: 'success' as const,
      tag: t('database.tag'),
      title: t('database.title'),
      description: t('database.description'),
    },
  ];

  return (
    <section
      id="how-it-works"
      aria-labelledby="pillars-heading"
      className="border-border bg-surface border-y py-14 md:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-primary-ink text-sm font-bold">{t('eyebrow')}</p>
          <h2
            id="pillars-heading"
            className="text-foreground mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {t('heading')}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.key} className="bg-background">
                <CardHeader>
                  <div className="mb-3 flex items-center justify-between">
                    <Badge variant={item.badgeVariant}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.tag}</span>
                    </Badge>
                  </div>
                  <CardTitle>{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-base leading-relaxed">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
