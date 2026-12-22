import { DEFAULT_LOCALE, isSupportedLocale, type SupportedLocale } from '@vetflow/shared';

interface LanguageCandidate {
  tag: string;
  quality: number;
  index: number;
}

/**
 * Resolves the active VetFlow locale ('es' | 'en') from an HTTP Accept-Language header.
 * Parses quality weights (q=...) and falls back to DEFAULT_LOCALE ('es') when unsupported or absent.
 */
export function resolveLocale(
  acceptLanguageHeader?: string | string[],
  fallback: SupportedLocale = DEFAULT_LOCALE,
): SupportedLocale {
  const raw = Array.isArray(acceptLanguageHeader)
    ? acceptLanguageHeader.join(',')
    : acceptLanguageHeader;

  if (!raw || raw.trim().length === 0) {
    return fallback;
  }

  const candidates: LanguageCandidate[] = [];

  for (const [index, part] of raw.split(',').entries()) {
    const segments = part.trim().split(';');
    const tag = segments[0]?.trim().toLowerCase() ?? '';
    if (!tag || tag === '*') {
      continue;
    }

    let quality = 1;
    for (const param of segments.slice(1)) {
      const [key, value] = param.trim().split('=');
      if (key?.toLowerCase() === 'q' && value !== undefined) {
        const parsed = Number.parseFloat(value);
        if (!Number.isNaN(parsed)) {
          quality = Math.max(0, Math.min(1, parsed));
        }
      }
    }

    if (quality > 0) {
      candidates.push({ tag, quality, index });
    }
  }

  candidates.sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const candidate of candidates) {
    const primarySubtag = candidate.tag.split('-')[0] ?? '';
    if (isSupportedLocale(primarySubtag)) {
      return primarySubtag;
    }
  }

  return fallback;
}

const SYSTEM_ERROR_MESSAGES: Record<string, Record<SupportedLocale, string>> = {
  NOT_FOUND: {
    es: 'El recurso solicitado no fue encontrado.',
    en: 'The requested resource was not found.',
  },
  INTERNAL_ERROR: {
    es: 'Ocurrió un error interno del servidor.',
    en: 'An internal server error occurred.',
  },
};

export function getSystemErrorMessage(code: string, locale: SupportedLocale): string {
  const messages = SYSTEM_ERROR_MESSAGES[code] ?? SYSTEM_ERROR_MESSAGES.INTERNAL_ERROR;
  return messages?.[locale] ?? 'An internal server error occurred.';
}
