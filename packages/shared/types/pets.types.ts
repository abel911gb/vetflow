export const PET_SPECIES = ['DOG', 'CAT', 'BIRD', 'RABBIT', 'RODENT', 'REPTILE', 'OTHER'] as const;

export type PetSpecies = (typeof PET_SPECIES)[number];

export const PET_SEXES = ['MALE', 'FEMALE', 'UNKNOWN'] as const;

export type PetSex = (typeof PET_SEXES)[number];

export const PET_STATUSES = ['ACTIVE', 'DECEASED', 'INACTIVE'] as const;

export type PetStatus = (typeof PET_STATUSES)[number];

export const PET_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  OWNER_NOT_FOUND: 'OWNER_NOT_FOUND',
  PET_NOT_FOUND: 'PET_NOT_FOUND',
  MICROCHIP_ALREADY_EXISTS: 'MICROCHIP_ALREADY_EXISTS',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type PetErrorCode = (typeof PET_ERROR_CODES)[keyof typeof PET_ERROR_CODES];

export function isPetSpecies(value: string): value is PetSpecies {
  return (PET_SPECIES as readonly string[]).includes(value);
}

export function isPetSex(value: string): value is PetSex {
  return (PET_SEXES as readonly string[]).includes(value);
}

export function isPetStatus(value: string): value is PetStatus {
  return (PET_STATUSES as readonly string[]).includes(value);
}
