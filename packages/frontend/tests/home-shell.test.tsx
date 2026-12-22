import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import enMessages from '../messages/en.json';
import esMessages from '../messages/es.json';
import { HomeShell } from '../src/components/home-shell';

const refreshMock = vi.fn();
const setLocaleCookieMock = vi.fn<(locale: string) => Promise<void>>();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: refreshMock,
  }),
}));

vi.mock('@/app/actions', () => ({
  setLocaleCookie: (locale: string) => setLocaleCookieMock(locale),
}));

describe('HomeShell localization', () => {
  beforeEach(() => {
    refreshMock.mockReset();
    setLocaleCookieMock.mockReset();
    setLocaleCookieMock.mockResolvedValue(undefined);
  });

  it('renders localized app name and Spanish language controls for es locale', () => {
    render(
      <NextIntlClientProvider locale="es" messages={esMessages}>
        <HomeShell />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'VetFlow' })).toBeInTheDocument();
    expect(screen.getByText('Idioma')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Inglés' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('renders localized app name and English language controls for en locale and switches to Spanish', async () => {
    const user = userEvent.setup();

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <HomeShell />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'VetFlow' })).toBeInTheDocument();
    expect(screen.getByText('Language')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');

    const spanishButton = screen.getByRole('button', { name: 'Spanish' });
    expect(spanishButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(spanishButton);

    expect(setLocaleCookieMock).toHaveBeenCalledWith('es');
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });
});
