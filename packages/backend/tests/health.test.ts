import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { resolveLocale } from '../src/lib/i18n.js';

describe('resolveLocale', () => {
  it('defaults to es when Accept-Language header is missing or empty', () => {
    expect(resolveLocale(undefined)).toBe('es');
    expect(resolveLocale('')).toBe('es');
    expect(resolveLocale('   ')).toBe('es');
  });

  it('resolves exact and regional es/en locales', () => {
    expect(resolveLocale('es')).toBe('es');
    expect(resolveLocale('es-ES,es;q=0.9,en;q=0.8')).toBe('es');
    expect(resolveLocale('en')).toBe('en');
    expect(resolveLocale('en-US,en;q=0.9,es;q=0.8')).toBe('en');
  });

  it('respects quality weights and falls back to supported languages or es', () => {
    expect(resolveLocale('es;q=0.4,en;q=0.9')).toBe('en');
    expect(resolveLocale('fr-FR,fr;q=0.9,en;q=0.7')).toBe('en');
    expect(resolveLocale('en;q=0,es;q=0.5')).toBe('es');
    expect(resolveLocale('fr-FR,de-DE;q=0.8')).toBe('es');
    expect(resolveLocale('*')).toBe('es');
    expect(resolveLocale(['fr-FR', 'en-GB;q=0.8'])).toBe('en');
  });
});

describe('GET /api/v1/health', () => {
  const app = buildApp({ logger: false });

  afterAll(async () => {
    await app.close();
  });

  it('returns status ok with default es locale when Accept-Language is absent', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/health',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
      locale: 'es',
    });
  });

  it('returns status ok with en locale when Accept-Language prefers English', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/health',
      headers: {
        'accept-language': 'en-US,en;q=0.9,es;q=0.8',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
      locale: 'en',
    });
  });

  it('returns status ok with es locale fallback for unsupported Accept-Language', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/health',
      headers: {
        'accept-language': 'pt-BR,fr;q=0.8',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      status: 'ok',
      locale: 'es',
    });
  });
});
