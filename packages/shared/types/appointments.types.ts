export const APPOINTMENT_STATUSES = [
  'SCHEDULED',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_TERMINAL_STATUSES = ['COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;

export type TerminalAppointmentStatus = (typeof APPOINTMENT_TERMINAL_STATUSES)[number];

export const APPOINTMENT_ACTIVE_OVERLAP_STATUSES = [
  'SCHEDULED',
  'CONFIRMED',
  'IN_PROGRESS',
] as const;

export const APPOINTMENT_TRANSITION_TARGET_STATUSES = [
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;

export type AppointmentTransitionTargetStatus =
  (typeof APPOINTMENT_TRANSITION_TARGET_STATUSES)[number];

export const APPOINTMENT_ALLOWED_TRANSITIONS: Record<
  AppointmentStatus,
  readonly AppointmentStatus[]
> = {
  SCHEDULED: ['CONFIRMED', 'IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export const APPOINTMENT_CHANGE_ACTIONS = [
  'CREATED',
  'RESCHEDULED',
  'STATUS_CHANGED',
  'CANCELLED',
  'UPDATED',
] as const;

export type AppointmentChangeAction = (typeof APPOINTMENT_CHANGE_ACTIONS)[number];

export const APPOINTMENT_DURATION_MIN = 5;
export const APPOINTMENT_DURATION_MAX = 480;
export const APPOINTMENT_PAST_TOLERANCE_MS = 5 * 60 * 1000;

export const APPOINTMENT_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  APPOINTMENT_NOT_FOUND: 'APPOINTMENT_NOT_FOUND',
  OWNER_NOT_FOUND: 'OWNER_NOT_FOUND',
  PET_NOT_FOUND: 'PET_NOT_FOUND',
  VETERINARIAN_NOT_FOUND: 'VETERINARIAN_NOT_FOUND',
  VETERINARIAN_ROLE_INVALID: 'VETERINARIAN_ROLE_INVALID',
  PET_OWNER_MISMATCH: 'PET_OWNER_MISMATCH',
  PET_NOT_ACTIVE: 'PET_NOT_ACTIVE',
  APPOINTMENT_OVERLAP: 'APPOINTMENT_OVERLAP',
  INVALID_APPOINTMENT_TRANSITION: 'INVALID_APPOINTMENT_TRANSITION',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type AppointmentErrorCode =
  (typeof APPOINTMENT_ERROR_CODES)[keyof typeof APPOINTMENT_ERROR_CODES];

export function isAppointmentStatus(value: string): value is AppointmentStatus {
  return (APPOINTMENT_STATUSES as readonly string[]).includes(value);
}

export function isAppointmentChangeAction(value: string): value is AppointmentChangeAction {
  return (APPOINTMENT_CHANGE_ACTIONS as readonly string[]).includes(value);
}

export function isTerminalAppointmentStatus(status: AppointmentStatus): boolean {
  return (APPOINTMENT_TERMINAL_STATUSES as readonly string[]).includes(status);
}

export function isAllowedAppointmentTransition(
  from: AppointmentStatus,
  to: AppointmentStatus,
): boolean {
  return APPOINTMENT_ALLOWED_TRANSITIONS[from].includes(to);
}
