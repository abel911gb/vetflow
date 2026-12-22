import { DEFAULT_LOCALE, isSupportedLocale, type SupportedLocale } from '@vetflow/shared';
import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

export const LOCALE_COOKIE_NAME = 'vetflow_locale';

function resolveFromAcceptLanguage(headerValue: string | null): SupportedLocale {
  if (!headerValue) {
    return DEFAULT_LOCALE;
  }

  for (const part of headerValue.split(',')) {
    const tag = part.split(';')[0]?.trim().toLowerCase() ?? '';
    const primary = tag.split('-')[0] ?? '';
    if (isSupportedLocale(primary)) {
      return primary;
    }
  }

  return DEFAULT_LOCALE;
}

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;

  let locale: SupportedLocale;
  if (cookieLocale && isSupportedLocale(cookieLocale)) {
    locale = cookieLocale;
  } else {
    const headerStore = await headers();
    locale = resolveFromAcceptLanguage(headerStore.get('accept-language'));
  }

  const messages = (await import(`../../messages/${locale}.json`)).default as Record<
    string,
    unknown
  >;

  return {
    locale,
    messages,
  };
});
