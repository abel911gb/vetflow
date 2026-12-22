'use client';

import { SUPPORTED_LOCALES, type SupportedLocale } from '@vetflow/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { setLocaleCookie } from '@/app/actions';

const LOCALE_LABEL_KEYS: Record<SupportedLocale, 'spanish' | 'english'> = {
  es: 'spanish',
  en: 'english',
};

export function LanguageSwitcher() {
  const t = useTranslations('common');
  const activeLocale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSelectLocale(nextLocale: SupportedLocale): void {
    if (nextLocale === activeLocale) {
      return;
    }

    startTransition(async () => {
      await setLocaleCookie(nextLocale);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-3" role="group" aria-label={t('language')}>
      <span className="text-sm font-medium text-slate-600">{t('language')}</span>
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
        {SUPPORTED_LOCALES.map((locale) => {
          const isActive = activeLocale === locale;
          return (
            <button
              key={locale}
              type="button"
              disabled={isPending}
              aria-pressed={isActive}
              onClick={() => handleSelectLocale(locale)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t(LOCALE_LABEL_KEYS[locale])}
            </button>
          );
        })}
      </div>
    </div>
  );
}
