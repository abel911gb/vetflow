import { z } from 'zod';
import {
  APPOINTMENT_CHANGE_ACTIONS,
  APPOINTMENT_DURATION_MAX,
  APPOINTMENT_DURATION_MIN,
  APPOINTMENT_PAST_TOLERANCE_MS,
  APPOINTMENT_STATUSES,
  APPOINTMENT_TRANSITION_TARGET_STATUSES,
} from '../types/appointments.types.js';
import { createPaginatedResponseSchema, PaginationQuerySchema } from './api.js';
import { UserSummarySchema } from './auth.schema.js';
import { OwnerSummarySchema } from './owners.schema.js';
import { PetSummarySchema } from './pets.schema.js';

export function isNotPastBeyondTolerance(isoDateTime: string, nowMs: number = Date.now()): boolean {
  const timestampMs = Date.parse(isoDateTime);
  if (Number.isNaN(timestampMs)) {
    return false;
  }

  return timestampMs >= nowMs - APPOINTMENT_PAST_TOLERANCE_MS;
}

export const AppointmentStatusSchema = z.enum(APPOINTMENT_STATUSES);

export const AppointmentChangeActionSchema = z.enum(APPOINTMENT_CHANGE_ACTIONS);

export const VeterinarianSummarySchema = UserSummarySchema.pick({
  id: true,
  firstName: true,
  lastName: true,
});

export type VeterinarianSummary = z.infer<typeof VeterinarianSummarySchema>;

export const AppointmentDurationSchema = z
  .number()
  .int()
  .min(APPOINTMENT_DURATION_MIN)
  .max(APPOINTMENT_DURATION_MAX);

export const FutureOrCurrentStartAtSchema = z.iso
  .datetime()
  .refine((value) => isNotPastBeyondTolerance(value), {
    message: 'Appointment startAt cannot be in the past beyond 5 minutes tolerance',
  });

export const AppointmentSchema = z.object({
  id: z.uuid(),
  tenantId: z.uuid(),
  ownerId: z.uuid(),
  petId: z.uuid(),
  veterinarianId: z.uuid(),
  startAt: z.iso.datetime(),
  endAt: z.iso.datetime(),
  durationMinutes: AppointmentDurationSchema,
  reason: z.string().min(1).max(500),
  notes: z.string().max(2000).nullable().optional(),
  status: AppointmentStatusSchema,
  cancellationReason: z.string().max(500).nullable().optional(),
  createdBy: z.uuid(),
  updatedBy: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type Appointment = z.infer<typeof AppointmentSchema>;

export const AppointmentSummarySchema = AppointmentSchema.pick({
  id: true,
  startAt: true,
  status: true,
});

export type AppointmentSummary = z.infer<typeof AppointmentSummarySchema>;

export const AppointmentDetailSchema = AppointmentSchema.extend({
  owner: OwnerSummarySchema,
  pet: PetSummarySchema,
  veterinarian: VeterinarianSummarySchema,
});

export type AppointmentDetail = z.infer<typeof AppointmentDetailSchema>;

export const AppointmentChangeHistoryEntrySchema = z.object({
  id: z.uuid(),
  tenantId: z.uuid(),
  appointmentId: z.uuid(),
  action: AppointmentChangeActionSchema,
  previousStartAt: z.iso.datetime().nullable().optional(),
  newStartAt: z.iso.datetime().nullable().optional(),
  previousDurationMinutes: z.number().int().nullable().optional(),
  newDurationMinutes: z.number().int().nullable().optional(),
  previousVeterinarianId: z.uuid().nullable().optional(),
  newVeterinarianId: z.uuid().nullable().optional(),
  previousStatus: AppointmentStatusSchema.nullable().optional(),
  newStatus: AppointmentStatusSchema.nullable().optional(),
  reason: z.string().max(500).nullable().optional(),
  changedBy: z.uuid(),
  changedAt: z.iso.datetime(),
});

export type AppointmentChangeHistoryEntry = z.infer<typeof AppointmentChangeHistoryEntrySchema>;

export const AppointmentIdParamSchema = z.object({
  appointmentId: z.uuid(),
});

export type AppointmentIdParam = z.infer<typeof AppointmentIdParamSchema>;

export const ListAppointmentsQuerySchema = PaginationQuerySchema.extend({
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  veterinarianId: z.uuid().optional(),
  status: AppointmentStatusSchema.optional(),
  ownerId: z.uuid().optional(),
  petId: z.uuid().optional(),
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

export type ListAppointmentsQuery = z.infer<typeof ListAppointmentsQuerySchema>;

export const CreateAppointmentRequestSchema = z
  .object({
    ownerId: z.uuid(),
    petId: z.uuid(),
    veterinarianId: z.uuid(),
    startAt: FutureOrCurrentStartAtSchema,
    durationMinutes: AppointmentDurationSchema,
    reason: z.string().trim().min(1).max(500),
    notes: z.string().trim().min(1).max(2000).nullable().optional(),
  })
  .strict();

export type CreateAppointmentRequest = z.infer<typeof CreateAppointmentRequestSchema>;

export const UpdateAppointmentRequestSchema = z
  .object({
    ownerId: z.uuid().optional(),
    petId: z.uuid().optional(),
    veterinarianId: z.uuid().optional(),
    startAt: FutureOrCurrentStartAtSchema.optional(),
    durationMinutes: AppointmentDurationSchema.optional(),
    reason: z.string().trim().min(1).max(500).optional(),
    notes: z.string().trim().min(1).max(2000).nullable().optional(),
    rescheduleReason: z.string().trim().min(1).max(500).nullable().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateAppointmentRequest = z.infer<typeof UpdateAppointmentRequestSchema>;

export const TransitionAppointmentStatusRequestSchema = z
  .object({
    status: z.enum(APPOINTMENT_TRANSITION_TARGET_STATUSES),
    cancellationReason: z.string().trim().min(1).max(500).nullable().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.status !== 'CANCELLED') {
        return true;
      }

      return (
        typeof data.cancellationReason === 'string' && data.cancellationReason.trim().length > 0
      );
    },
    {
      path: ['cancellationReason'],
      message: 'cancellationReason is required when status is CANCELLED',
    },
  );

export type TransitionAppointmentStatusRequest = z.infer<
  typeof TransitionAppointmentStatusRequestSchema
>;

export const AppointmentDetailResponseSchema = z.object({
  data: AppointmentDetailSchema,
});

export type AppointmentDetailResponse = z.infer<typeof AppointmentDetailResponseSchema>;

export const PaginatedAppointmentsResponseSchema =
  createPaginatedResponseSchema(AppointmentDetailSchema);

export type PaginatedAppointmentsResponse = z.infer<typeof PaginatedAppointmentsResponseSchema>;

export const PaginatedAppointmentHistoryResponseSchema = createPaginatedResponseSchema(
  AppointmentChangeHistoryEntrySchema,
);

export type PaginatedAppointmentHistoryResponse = z.infer<
  typeof PaginatedAppointmentHistoryResponseSchema
>;
