export const MEDICAL_RECORD_TYPES = [
  'CONSULTATION',
  'VACCINATION',
  'SURGERY',
  'FOLLOW_UP',
  'EMERGENCY',
  'OTHER',
] as const;

export type MedicalRecordType = (typeof MEDICAL_RECORD_TYPES)[number];

export const MEDICAL_RECORD_STATUSES = ['DRAFT', 'SIGNED'] as const;

export type MedicalRecordStatus = (typeof MEDICAL_RECORD_STATUSES)[number];

export const TREATMENT_CATEGORIES = [
  'MEDICATION',
  'VACCINATION',
  'PROCEDURE',
  'DIET',
  'OTHER',
] as const;

export type TreatmentCategory = (typeof TREATMENT_CATEGORIES)[number];

export const MEDICAL_RECORD_TEMPERATURE_MIN = 25;
export const MEDICAL_RECORD_TEMPERATURE_MAX = 46;

export const MEDICAL_RECORD_INELIGIBLE_APPOINTMENT_STATUSES = ['CANCELLED', 'NO_SHOW'] as const;

export const MEDICAL_RECORD_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  MEDICAL_RECORD_NOT_FOUND: 'MEDICAL_RECORD_NOT_FOUND',
  PET_NOT_FOUND: 'PET_NOT_FOUND',
  APPOINTMENT_NOT_FOUND: 'APPOINTMENT_NOT_FOUND',
  APPOINTMENT_PET_MISMATCH: 'APPOINTMENT_PET_MISMATCH',
  APPOINTMENT_ALREADY_HAS_MEDICAL_RECORD: 'APPOINTMENT_ALREADY_HAS_MEDICAL_RECORD',
  APPOINTMENT_NOT_ELIGIBLE: 'APPOINTMENT_NOT_ELIGIBLE',
  MEDICAL_RECORD_IMMUTABLE: 'MEDICAL_RECORD_IMMUTABLE',
  MEDICAL_RECORD_INCOMPLETE: 'MEDICAL_RECORD_INCOMPLETE',
  MEDICAL_RECORD_NOT_SIGNED: 'MEDICAL_RECORD_NOT_SIGNED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type MedicalRecordErrorCode =
  (typeof MEDICAL_RECORD_ERROR_CODES)[keyof typeof MEDICAL_RECORD_ERROR_CODES];

export function isMedicalRecordType(value: string): value is MedicalRecordType {
  return (MEDICAL_RECORD_TYPES as readonly string[]).includes(value);
}

export function isMedicalRecordStatus(value: string): value is MedicalRecordStatus {
  return (MEDICAL_RECORD_STATUSES as readonly string[]).includes(value);
}

export function isTreatmentCategory(value: string): value is TreatmentCategory {
  return (TREATMENT_CATEGORIES as readonly string[]).includes(value);
}

export function hasMinimumClinicalCompleteness(record: {
  anamnesis: string;
  diagnoses: readonly unknown[];
  treatments: readonly unknown[];
}): boolean {
  return (
    record.anamnesis.trim().length > 0 &&
    (record.diagnoses.length > 0 || record.treatments.length > 0)
  );
}
