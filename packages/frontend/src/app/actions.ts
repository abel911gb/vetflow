'use server';

import { isSupportedLocale, type SupportedLocale } from '@vetflow/shared';
import { cookies } from 'next/headers';

const LOCALE_COOKIE_NAME = 'vetflow_locale';

export async function setLocaleCookie(locale: SupportedLocale): Promise<void> {
  if (!isSupportedLocale(locale)) {
    return;
  }

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
}
