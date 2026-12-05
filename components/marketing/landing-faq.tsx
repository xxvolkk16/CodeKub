import { ChevronDown } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

export async function LandingFaq() {
  const t = await getTranslations('landing.faq');

  const faqs = [
    { id: 'q1', question: t('q1.question'), answer: t('q1.answer') },
    { id: 'q2', question: t('q2.question'), answer: t('q2.answer') },
    { id: 'q3', question: t('q3.question'), answer: t('q3.answer') },
    { id: 'q4', question: t('q4.question'), answer: t('q4.answer') },
  ];

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-border bg-surface border-t py-14 md:py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <p className="text-primary-ink text-sm font-bold">{t('eyebrow')}</p>
          <h2
            id="faq-heading"
            className="text-foreground mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {t('heading')}
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {faqs.map((item) => (
            <details
              key={item.id}
              className="group border-border bg-background open:border-primary/50 rounded-[var(--radius-card)] border-2"
            >
              <summary className="text-foreground flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-3.5 text-base font-bold [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  className="text-muted-foreground h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180"
                />
              </summary>
              <div className="text-muted-foreground px-5 pt-0 pb-4 text-base leading-relaxed">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
