import { z } from 'zod';
import {
  MEDICAL_RECORD_STATUSES,
  MEDICAL_RECORD_TEMPERATURE_MAX,
  MEDICAL_RECORD_TEMPERATURE_MIN,
  MEDICAL_RECORD_TYPES,
  TREATMENT_CATEGORIES,
} from '../types/medical-records.types.js';
import { createPaginatedResponseSchema, PaginationQuerySchema } from './api.js';
import { AppointmentSummarySchema, VeterinarianSummarySchema } from './appointments.schema.js';
import { PetSummarySchema } from './pets.schema.js';

export const MedicalRecordTypeSchema = z.enum(MEDICAL_RECORD_TYPES);

export const MedicalRecordStatusSchema = z.enum(MEDICAL_RECORD_STATUSES);

export const TreatmentCategorySchema = z.enum(TREATMENT_CATEGORIES);

export const DiagnosisSchema = z.object({
  id: z.uuid(),
  description: z.string().min(1).max(500),
  code: z.string().max(50).nullable().optional(),
  isPrimary: z.boolean(),
});

export type Diagnosis = z.infer<typeof DiagnosisSchema>;

export const DiagnosisInputSchema = z
  .object({
    description: z.string().trim().min(1).max(500),
    code: z.string().trim().min(1).max(50).nullable().optional(),
    isPrimary: z.boolean().default(false),
  })
  .strict();

export type DiagnosisInput = z.infer<typeof DiagnosisInputSchema>;

export const TreatmentSchema = z.object({
  id: z.uuid(),
  category: TreatmentCategorySchema,
  name: z.string().min(1).max(200),
  dosage: z.string().max(150).nullable().optional(),
  frequency: z.string().max(150).nullable().optional(),
  durationDays: z.number().int().min(1).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export type Treatment = z.infer<typeof TreatmentSchema>;

export const TreatmentInputSchema = z
  .object({
    category: TreatmentCategorySchema,
    name: z.string().trim().min(1).max(200),
    dosage: z.string().trim().min(1).max(150).nullable().optional(),
    frequency: z.string().trim().min(1).max(150).nullable().optional(),
    durationDays: z.number().int().min(1).nullable().optional(),
    notes: z.string().trim().min(1).max(500).nullable().optional(),
  })
  .strict();

export type TreatmentInput = z.infer<typeof TreatmentInputSchema>;

export const AddendumSchema = z.object({
  id: z.uuid(),
  tenantId: z.uuid(),
  medicalRecordId: z.uuid(),
  content: z.string().min(1).max(4000),
  createdBy: z.uuid(),
  createdAt: z.iso.datetime(),
});

export type Addendum = z.infer<typeof AddendumSchema>;

export const CreateAddendumRequestSchema = z
  .object({
    content: z.string().trim().min(1).max(4000),
  })
  .strict();

export type CreateAddendumRequest = z.infer<typeof CreateAddendumRequestSchema>;

export const TemperatureCelsiusSchema = z
  .number()
  .min(MEDICAL_RECORD_TEMPERATURE_MIN)
  .max(MEDICAL_RECORD_TEMPERATURE_MAX);

export const MedicalRecordSchema = z.object({
  id: z.uuid(),
  tenantId: z.uuid(),
  petId: z.uuid(),
  appointmentId: z.uuid().nullable().optional(),
  veterinarianId: z.uuid(),
  visitDate: z.iso.datetime(),
  recordType: MedicalRecordTypeSchema,
  status: MedicalRecordStatusSchema,
  anamnesis: z.string().min(1).max(5000),
  weightKg: z.number().positive().nullable().optional(),
  temperatureC: TemperatureCelsiusSchema.nullable().optional(),
  diagnoses: z.array(DiagnosisSchema),
  treatments: z.array(TreatmentSchema),
  internalNotes: z.string().max(3000).nullable().optional(),
  signedBy: z.uuid().nullable().optional(),
  signedAt: z.iso.datetime().nullable().optional(),
  createdBy: z.uuid(),
  updatedBy: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type MedicalRecord = z.infer<typeof MedicalRecordSchema>;

export const MedicalRecordDetailSchema = MedicalRecordSchema.extend({
  pet: PetSummarySchema,
  veterinarian: VeterinarianSummarySchema,
  appointment: AppointmentSummarySchema.nullable().optional(),
  addendums: z.array(AddendumSchema),
});

export type MedicalRecordDetail = z.infer<typeof MedicalRecordDetailSchema>;

export const TimelineEntrySchema = MedicalRecordSchema.extend({
  veterinarian: VeterinarianSummarySchema,
  appointment: AppointmentSummarySchema.nullable().optional(),
  addendumCount: z.number().int().min(0),
  addendums: z.array(AddendumSchema),
});

export type TimelineEntry = z.infer<typeof TimelineEntrySchema>;

export const MedicalRecordIdParamSchema = z.object({
  recordId: z.uuid(),
});

export type MedicalRecordIdParam = z.infer<typeof MedicalRecordIdParamSchema>;

export const ListMedicalRecordsQuerySchema = PaginationQuerySchema.extend({
  petId: z.uuid().optional(),
  appointmentId: z.uuid().optional(),
  veterinarianId: z.uuid().optional(),
  status: MedicalRecordStatusSchema.optional(),
  recordType: MedicalRecordTypeSchema.optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
}).refine(
  (query) => {
    if (!query.from || !query.to) {
      return true;
    }

    return Date.parse(query.from) <= Date.parse(query.to);
  },
  {
    path: ['to'],
    message: 'Filter "to" must be greater than or equal to "from"',
  },
);

export type ListMedicalRecordsQuery = z.infer<typeof ListMedicalRecordsQuerySchema>;

export const ListAddendumsQuerySchema = PaginationQuerySchema;

export type ListAddendumsQuery = z.infer<typeof ListAddendumsQuerySchema>;

export const PetTimelineQuerySchema = PaginationQuerySchema.extend({
  recordType: MedicalRecordTypeSchema.optional(),
  status: MedicalRecordStatusSchema.optional(),
});

export type PetTimelineQuery = z.infer<typeof PetTimelineQuerySchema>;

export const CreateMedicalRecordRequestSchema = z
  .object({
    petId: z.uuid(),
    appointmentId: z.uuid().nullable().optional(),
    visitDate: z.iso.datetime().optional(),
    recordType: MedicalRecordTypeSchema.default('CONSULTATION'),
    anamnesis: z.string().trim().min(1).max(5000),
    weightKg: z.number().positive().nullable().optional(),
    temperatureC: TemperatureCelsiusSchema.nullable().optional(),
    diagnoses: z.array(DiagnosisInputSchema).default([]),
    treatments: z.array(TreatmentInputSchema).default([]),
    internalNotes: z.string().trim().min(1).max(3000).nullable().optional(),
  })
  .strict();

export type CreateMedicalRecordRequest = z.infer<typeof CreateMedicalRecordRequestSchema>;

export const UpdateMedicalRecordRequestSchema = z
  .object({
    appointmentId: z.uuid().nullable().optional(),
    visitDate: z.iso.datetime().optional(),
    recordType: MedicalRecordTypeSchema.optional(),
    anamnesis: z.string().trim().min(1).max(5000).optional(),
    weightKg: z.number().positive().nullable().optional(),
    temperatureC: TemperatureCelsiusSchema.nullable().optional(),
    diagnoses: z.array(DiagnosisInputSchema).optional(),
    treatments: z.array(TreatmentInputSchema).optional(),
    internalNotes: z.string().trim().min(1).max(3000).nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateMedicalRecordRequest = z.infer<typeof UpdateMedicalRecordRequestSchema>;

export const MedicalRecordDetailResponseSchema = z.object({
  data: MedicalRecordDetailSchema,
});

export type MedicalRecordDetailResponse = z.infer<typeof MedicalRecordDetailResponseSchema>;

export const AddendumResponseSchema = z.object({
  data: AddendumSchema,
});

export type AddendumResponse = z.infer<typeof AddendumResponseSchema>;

export const PaginatedMedicalRecordsResponseSchema =
  createPaginatedResponseSchema(MedicalRecordDetailSchema);

export type PaginatedMedicalRecordsResponse = z.infer<typeof PaginatedMedicalRecordsResponseSchema>;

export const PaginatedAddendumsResponseSchema = createPaginatedResponseSchema(AddendumSchema);

export type PaginatedAddendumsResponse = z.infer<typeof PaginatedAddendumsResponseSchema>;

export const PaginatedTimelineResponseSchema = createPaginatedResponseSchema(TimelineEntrySchema);

export type PaginatedTimelineResponse = z.infer<typeof PaginatedTimelineResponseSchema>;
