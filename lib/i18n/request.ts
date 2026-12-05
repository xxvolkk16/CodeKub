import { getRequestConfig } from 'next-intl/server';

export const DEFAULT_LOCALE = 'th' as const;
export const SUPPORTED_LOCALES = ['th'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export default getRequestConfig(async () => {
  const locale: AppLocale = DEFAULT_LOCALE;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
