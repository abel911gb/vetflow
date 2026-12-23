import { z } from 'zod';
import { createPaginatedResponseSchema, PaginationQuerySchema } from './api.js';
import { OwnerSchema, OwnerSummarySchema } from './owners.schema.js';
import { PetSummarySchema } from './pets.schema.js';

export const OwnerDetailSchema = OwnerSchema.extend({
  pets: z.array(PetSummarySchema),
});

export type OwnerDetail = z.infer<typeof OwnerDetailSchema>;

export const OwnerDetailResponseSchema = z.object({
  data: OwnerDetailSchema,
});

export type OwnerDetailResponse = z.infer<typeof OwnerDetailResponseSchema>;

export const UnifiedSearchQuerySchema = PaginationQuerySchema.extend({
  q: z.string().trim().min(2).max(100),
});

export type UnifiedSearchQuery = z.infer<typeof UnifiedSearchQuerySchema>;

export const OwnerSearchResultItemSchema = z.object({
  entityType: z.literal('OWNER'),
  owner: OwnerSummarySchema,
});

export const PetSearchResultItemSchema = z.object({
  entityType: z.literal('PET'),
  pet: PetSummarySchema,
  owner: OwnerSummarySchema,
});

export const SearchResultItemSchema = z.discriminatedUnion('entityType', [
  OwnerSearchResultItemSchema,
  PetSearchResultItemSchema,
]);

export type SearchResultItem = z.infer<typeof SearchResultItemSchema>;

export const PaginatedSearchResponseSchema = createPaginatedResponseSchema(SearchResultItemSchema);

export type PaginatedSearchResponse = z.infer<typeof PaginatedSearchResponseSchema>;
