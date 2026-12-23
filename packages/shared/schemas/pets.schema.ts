import { z } from 'zod';
import { PET_SEXES, PET_SPECIES, PET_STATUSES } from '../types/pets.types.js';
import { createPaginatedResponseSchema, PaginationQuerySchema } from './api.js';
import { OwnerSummarySchema } from './owners.schema.js';

export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidPastOrTodayUtcDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }

  const [yearPart, monthPart, dayPart] = value.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);
  const day = Number(dayPart);

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(utcDate.getTime()) ||
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return false;
  }

  const todayUtc = new Date().toISOString().slice(0, 10);
  return value <= todayUtc;
}

export const PetSpeciesSchema = z.enum(PET_SPECIES);

export const PetSexSchema = z.enum(PET_SEXES);

export const PetStatusSchema = z.enum(PET_STATUSES);

export const EstimatedBirthDateSchema = z
  .string()
  .regex(ISO_DATE_REGEX, 'Date must be in YYYY-MM-DD format')
  .refine(
    isValidPastOrTodayUtcDate,
    'Estimated birth date must be a valid calendar date not in the future (UTC)',
  );

export const MicrochipNumberSchema = z.string().trim().min(1).max(64);

export const PetSummarySchema = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(100),
  species: PetSpeciesSchema,
  breed: z.string().max(100).nullable().optional(),
  sex: PetSexSchema,
  microchipNumber: z.string().max(64).nullable().optional(),
  status: PetStatusSchema,
});

export type PetSummary = z.infer<typeof PetSummarySchema>;

export const PetSchema = z.object({
  id: z.uuid(),
  tenantId: z.uuid(),
  ownerId: z.uuid(),
  name: z.string().min(1).max(100),
  species: PetSpeciesSchema,
  breed: z.string().max(100).nullable(),
  sex: PetSexSchema,
  estimatedBirthDate: EstimatedBirthDateSchema.nullable(),
  weightKg: z.number().positive().nullable(),
  color: z.string().max(100).nullable(),
  microchipNumber: z.string().max(64).nullable(),
  status: PetStatusSchema,
  createdBy: z.uuid(),
  updatedBy: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  deletedAt: z.iso.datetime().nullable().optional(),
});

export type Pet = z.infer<typeof PetSchema>;

export const PetDetailSchema = PetSchema.extend({
  owner: OwnerSummarySchema,
});

export type PetDetail = z.infer<typeof PetDetailSchema>;

export const PetIdParamSchema = z.object({
  petId: z.uuid(),
});

export type PetIdParam = z.infer<typeof PetIdParamSchema>;

export const ListPetsQuerySchema = PaginationQuerySchema.extend({
  ownerId: z.uuid().optional(),
  status: PetStatusSchema.optional(),
  q: z.string().trim().min(1).max(100).optional(),
});

export type ListPetsQuery = z.infer<typeof ListPetsQuerySchema>;

export const CreatePetRequestSchema = z
  .object({
    ownerId: z.uuid(),
    name: z.string().trim().min(1).max(100),
    species: PetSpeciesSchema,
    breed: z.string().trim().min(1).max(100).nullable().optional(),
    sex: PetSexSchema.default('UNKNOWN'),
    estimatedBirthDate: EstimatedBirthDateSchema.nullable().optional(),
    weightKg: z.number().positive().nullable().optional(),
    color: z.string().trim().min(1).max(100).nullable().optional(),
    microchipNumber: MicrochipNumberSchema.nullable().optional(),
    status: PetStatusSchema.default('ACTIVE'),
  })
  .strict();

export type CreatePetRequest = z.infer<typeof CreatePetRequestSchema>;

export const UpdatePetRequestSchema = z
  .object({
    ownerId: z.uuid().optional(),
    name: z.string().trim().min(1).max(100).optional(),
    species: PetSpeciesSchema.optional(),
    breed: z.string().trim().min(1).max(100).nullable().optional(),
    sex: PetSexSchema.optional(),
    estimatedBirthDate: EstimatedBirthDateSchema.nullable().optional(),
    weightKg: z.number().positive().nullable().optional(),
    color: z.string().trim().min(1).max(100).nullable().optional(),
    microchipNumber: MicrochipNumberSchema.nullable().optional(),
    status: PetStatusSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdatePetRequest = z.infer<typeof UpdatePetRequestSchema>;

export const PetResponseSchema = z.object({
  data: PetSchema,
});

export type PetResponse = z.infer<typeof PetResponseSchema>;

export const PetDetailResponseSchema = z.object({
  data: PetDetailSchema,
});

export type PetDetailResponse = z.infer<typeof PetDetailResponseSchema>;

export const PaginatedPetsResponseSchema = createPaginatedResponseSchema(PetDetailSchema);

export type PaginatedPetsResponse = z.infer<typeof PaginatedPetsResponseSchema>;
