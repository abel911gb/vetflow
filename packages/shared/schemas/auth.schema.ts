import { z } from 'zod';
import { AUTH_ERROR_CODES, USER_ROLES, USER_STATUSES } from '../types/auth.types.js';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '../types/i18n.js';
import {
  ApiErrorEnvelopeSchema,
  createPaginatedResponseSchema,
  PaginationQuerySchema,
} from './api.js';

export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

export function isValidIanaTimezone(timezone: string): boolean {
  const trimmed = timezone.trim();
  if (trimmed.length === 0 || trimmed.length > 64) {
    return false;
  }

  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

export const SupportedLocaleSchema = z.enum(SUPPORTED_LOCALES);

export const UserRoleSchema = z.enum(USER_ROLES);

export const UserStatusSchema = z.enum(USER_STATUSES);

export const CurrencyCodeSchema = z
  .string()
  .trim()
  .regex(/^[A-Z]{3}$/, 'Currency must be an uppercase 3-letter ISO-4217 code');

export const IanaTimezoneSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine(isValidIanaTimezone, 'Invalid IANA timezone identifier');

export const NormalizedEmailSchema = z.string().trim().toLowerCase().pipe(z.email().max(255));

export const PasswordSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(PASSWORD_REGEX, 'Password must be 8..128 characters and include a letter and a digit');

export const JwtClaimsSchema = z.object({
  userId: z.uuid(),
  tenantId: z.uuid(),
  role: UserRoleSchema,
  locale: SupportedLocaleSchema,
});

export type JwtClaims = z.infer<typeof JwtClaimsSchema>;

export const TenantOptionSchema = z.object({
  tenantId: z.uuid(),
  name: z.string().min(1).max(150),
});

export type TenantOption = z.infer<typeof TenantOptionSchema>;

export const UserSummarySchema = z.object({
  id: z.uuid(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  role: UserRoleSchema,
});

export type UserSummary = z.infer<typeof UserSummarySchema>;

export const TenantSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(150),
  defaultLocale: SupportedLocaleSchema,
  currency: CurrencyCodeSchema,
  timezone: IanaTimezoneSchema,
  defaultTaxRatePct: z.number().min(0).max(100),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type Tenant = z.infer<typeof TenantSchema>;

export const UserSchema = z.object({
  id: z.uuid(),
  tenantId: z.uuid(),
  email: z.email().max(255),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  role: UserRoleSchema,
  locale: SupportedLocaleSchema,
  status: UserStatusSchema,
  createdBy: z.uuid().nullable().optional(),
  updatedBy: z.uuid().nullable().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  deletedAt: z.iso.datetime().nullable().optional(),
});

export type User = z.infer<typeof UserSchema>;

export const RegisterClinicRequestSchema = z
  .object({
    clinicName: z.string().trim().min(1).max(150),
    defaultLocale: SupportedLocaleSchema.default(DEFAULT_LOCALE),
    currency: CurrencyCodeSchema.default('EUR'),
    timezone: IanaTimezoneSchema.default('UTC'),
    defaultTaxRatePct: z.number().min(0).max(100).default(0),
    email: NormalizedEmailSchema,
    password: PasswordSchema,
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
  })
  .strict();

export type RegisterClinicRequest = z.infer<typeof RegisterClinicRequestSchema>;

export const UpdateTenantRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(150).optional(),
    defaultLocale: SupportedLocaleSchema.optional(),
    currency: CurrencyCodeSchema.optional(),
    timezone: IanaTimezoneSchema.optional(),
    defaultTaxRatePct: z.number().min(0).max(100).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateTenantRequest = z.infer<typeof UpdateTenantRequestSchema>;

export const LoginRequestSchema = z
  .object({
    email: NormalizedEmailSchema,
    password: z.string().min(1).max(128),
    tenantId: z.uuid().optional(),
  })
  .strict();

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const RefreshTokenRequestSchema = z
  .object({
    refreshToken: z.string().min(1),
  })
  .strict();

export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

export const LogoutRequestSchema = z
  .object({
    refreshToken: z.string().min(1).optional(),
  })
  .strict();

export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

export const UpdateMeRequestSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    locale: SupportedLocaleSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateMeRequest = z.infer<typeof UpdateMeRequestSchema>;

export const ChangePasswordRequestSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: PasswordSchema,
  })
  .strict()
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'New password must differ from current password',
  });

export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const UserIdParamSchema = z.object({
  userId: z.uuid(),
});

export type UserIdParam = z.infer<typeof UserIdParamSchema>;

export const ListUsersQuerySchema = PaginationQuerySchema.extend({
  role: UserRoleSchema.optional(),
  status: UserStatusSchema.optional(),
  q: z.string().trim().min(1).max(100).optional(),
});

export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;

export const CreateUserRequestSchema = z
  .object({
    email: NormalizedEmailSchema,
    password: PasswordSchema,
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    role: UserRoleSchema,
    locale: SupportedLocaleSchema.optional(),
  })
  .strict();

export type CreateUserRequest = z.infer<typeof CreateUserRequestSchema>;

export const UpdateUserRequestSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    role: UserRoleSchema.optional(),
    locale: SupportedLocaleSchema.optional(),
    status: UserStatusSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;

export const TokenPairSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresInSeconds: z.number().int().min(1),
});

export type TokenPair = z.infer<typeof TokenPairSchema>;

export const AuthSessionResponseSchema = z.object({
  data: TokenPairSchema.extend({
    user: UserSchema,
    tenant: TenantSchema,
  }),
});

export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

export const TokenPairResponseSchema = z.object({
  data: TokenPairSchema,
});

export type TokenPairResponse = z.infer<typeof TokenPairResponseSchema>;

export const SessionProfileResponseSchema = z.object({
  data: z.object({
    user: UserSchema,
    tenant: TenantSchema,
  }),
});

export type SessionProfileResponse = z.infer<typeof SessionProfileResponseSchema>;

export const TenantResponseSchema = z.object({
  data: TenantSchema,
});

export type TenantResponse = z.infer<typeof TenantResponseSchema>;

export const UserResponseSchema = z.object({
  data: UserSchema,
});

export type UserResponse = z.infer<typeof UserResponseSchema>;

export const PaginatedUsersResponseSchema = createPaginatedResponseSchema(UserSchema);

export type PaginatedUsersResponse = z.infer<typeof PaginatedUsersResponseSchema>;

export const TenantSelectionRequiredResponseSchema = ApiErrorEnvelopeSchema.extend({
  error: ApiErrorEnvelopeSchema.shape.error.extend({
    code: z.literal(AUTH_ERROR_CODES.TENANT_SELECTION_REQUIRED),
  }),
  tenants: z.array(TenantOptionSchema).min(2),
});

export type TenantSelectionRequiredResponse = z.infer<typeof TenantSelectionRequiredResponseSchema>;
