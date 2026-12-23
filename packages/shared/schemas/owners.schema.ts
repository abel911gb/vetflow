import { z } from 'zod';
import { DEFAULT_LOCALE } from '../types/i18n.js';
import { isValidPhoneNumber } from '../types/owners.types.js';
import { createPaginatedResponseSchema, PaginationQuerySchema } from './api.js';
import { NormalizedEmailSchema, SupportedLocaleSchema } from './auth.schema.js';

export const PhoneSchema = z
  .string()
  .trim()
  .min(6)
  .max(30)
  .refine(
    isValidPhoneNumber,
    'Phone number must be 6..30 characters and contain at least 6 digits',
  );

export const OwnerSchema = z.object({
  id: z.uuid(),
  tenantId: z.uuid(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  phone: PhoneSchema,
  email: z.email().max(255).nullable(),
  nationalId: z.string().max(50).nullable(),
  address: z.string().max(500).nullable(),
  preferredLocale: SupportedLocaleSchema,
  createdBy: z.uuid(),
  updatedBy: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  deletedAt: z.iso.datetime().nullable().optional(),
});

export type Owner = z.infer<typeof OwnerSchema>;

export const OwnerSummarySchema = z.object({
  id: z.uuid(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  phone: PhoneSchema,
  preferredLocale: SupportedLocaleSchema,
});

export type OwnerSummary = z.infer<typeof OwnerSummarySchema>;

export const OwnerIdParamSchema = z.object({
  ownerId: z.uuid(),
});

export type OwnerIdParam = z.infer<typeof OwnerIdParamSchema>;

export const ListOwnersQuerySchema = PaginationQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
});

export type ListOwnersQuery = z.infer<typeof ListOwnersQuerySchema>;

export const CreateOwnerRequestSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    phone: PhoneSchema,
    email: NormalizedEmailSchema.nullable().optional(),
    nationalId: z.string().trim().min(1).max(50).nullable().optional(),
    address: z.string().trim().min(1).max(500).nullable().optional(),
    preferredLocale: SupportedLocaleSchema.default(DEFAULT_LOCALE),
  })
  .strict();

export type CreateOwnerRequest = z.infer<typeof CreateOwnerRequestSchema>;

export const UpdateOwnerRequestSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    phone: PhoneSchema.optional(),
    email: NormalizedEmailSchema.nullable().optional(),
    nationalId: z.string().trim().min(1).max(50).nullable().optional(),
    address: z.string().trim().min(1).max(500).nullable().optional(),
    preferredLocale: SupportedLocaleSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateOwnerRequest = z.infer<typeof UpdateOwnerRequestSchema>;

export const OwnerResponseSchema = z.object({
  data: OwnerSchema,
});

export type OwnerResponse = z.infer<typeof OwnerResponseSchema>;

export const PaginatedOwnersResponseSchema = createPaginatedResponseSchema(OwnerSchema);

export type PaginatedOwnersResponse = z.infer<typeof PaginatedOwnersResponseSchema>;
