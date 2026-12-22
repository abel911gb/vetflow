'use client';

import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/language-switcher';

export function HomeShell() {
  const t = useTranslations('common');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center gap-6 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t('appName')}</h1>
          <LanguageSwitcher />
        </div>
      </section>
    </main>
  );
}
