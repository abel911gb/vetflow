export const PHONE_REGEX = /^[+]?[\d\s().-]{6,30}$/;

export function isValidPhoneNumber(phone: string): boolean {
  const trimmed = phone.trim();
  if (trimmed.length < 6 || trimmed.length > 30 || !PHONE_REGEX.test(trimmed)) {
    return false;
  }

  const digitCount = (trimmed.match(/\d/g) ?? []).length;
  return digitCount >= 6;
}

export const OWNER_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  OWNER_NOT_FOUND: 'OWNER_NOT_FOUND',
  OWNER_HAS_ACTIVE_PETS: 'OWNER_HAS_ACTIVE_PETS',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type OwnerErrorCode = (typeof OWNER_ERROR_CODES)[keyof typeof OWNER_ERROR_CODES];
