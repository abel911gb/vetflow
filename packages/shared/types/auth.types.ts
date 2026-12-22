export const USER_ROLES = ['ADMIN', 'VET', 'RECEPTIONIST'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['ACTIVE', 'INACTIVE'] as const;

export type UserStatus = (typeof USER_STATUSES)[number];

export const AUTH_TOKEN_TTL = {
  ACCESS_TOKEN_SECONDS: 900,
  REFRESH_TOKEN_SECONDS: 604_800,
} as const;

export const AUTH_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_INACTIVE: 'ACCOUNT_INACTIVE',
  INVALID_REFRESH_TOKEN: 'INVALID_REFRESH_TOKEN',
  REGISTRATION_DISABLED: 'REGISTRATION_DISABLED',
  TENANT_SELECTION_REQUIRED: 'TENANT_SELECTION_REQUIRED',
  FORBIDDEN: 'FORBIDDEN',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  LAST_ADMIN_CANNOT_BE_DISABLED: 'LAST_ADMIN_CANNOT_BE_DISABLED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

export function isUserStatus(value: string): value is UserStatus {
  return (USER_STATUSES as readonly string[]).includes(value);
}
