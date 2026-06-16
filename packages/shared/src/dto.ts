import { z } from "zod";
import { reviewRatingSchema } from "./fsrs.js";
import { dictionaryEntrySchema } from "./dictionary.js";

// --- Auth ---

export const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});
export type Credentials = z.infer<typeof credentialsSchema>;

export const userSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  createdAt: z.string(),
});
export type User = z.infer<typeof userSchema>;

/** Successful auth response body for signup/login/me. */
export const authResponseSchema = z.object({
  user: userSchema,
});
export type AuthResponse = z.infer<typeof authResponseSchema>;

/** Canonical error envelope returned by every endpoint. */
export const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ErrorResponse = z.infer<typeof errorSchema>;

/** Name of the httpOnly session cookie. */
export const AUTH_COOKIE_NAME = "lexibox_session";

// --- Dictionary ---

export const dictionarySearchQuerySchema = z.object({
  q: z.string().min(1).max(80),
});
export type DictionarySearchQuery = z.infer<typeof dictionarySearchQuerySchema>;

export const dictionarySearchResponseSchema = z.object({
  // One entry per homograph / part of speech; empty when the word was not found.
  entries: z.array(dictionaryEntrySchema),
  // Provider close-spelling suggestions, present on a miss.
  suggestions: z.array(z.string()),
});
export type DictionarySearchResponse = z.infer<typeof dictionarySearchResponseSchema>;

// --- Cards ---

export const createCardSchema = z.object({
  headword: z.string().min(1).max(80),
  senseIndex: z.number().int().min(0),
});
export type CreateCardInput = z.infer<typeof createCardSchema>;

export const cardSchema = z.object({
  id: z.string(),
  headword: z.string(),
  functionalLabel: z.string().optional(),
  definition: z.string(),
  example: z.string().optional(),
  due: z.string(),
  state: z.number().int(),
  createdAt: z.string(),
});
export type Card = z.infer<typeof cardSchema>;

// --- Review ---

export const reviewInputSchema = z.object({
  rating: reviewRatingSchema,
});
export type ReviewInput = z.infer<typeof reviewInputSchema>;

export const reviewResultSchema = z.object({
  cardId: z.string(),
  due: z.string(),
  state: z.number().int(),
});
export type ReviewResult = z.infer<typeof reviewResultSchema>;

// --- Stats ---

export const statsSchema = z.object({
  dueToday: z.number().int(),
  totalCards: z.number().int(),
  reviewedToday: z.number().int(),
  streakDays: z.number().int(),
});
export type Stats = z.infer<typeof statsSchema>;
