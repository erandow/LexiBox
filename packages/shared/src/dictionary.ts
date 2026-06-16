import { z } from "zod";

/** Source identifier for a cached dictionary entry. */
export const DICTIONARY_SOURCE = "merriam-webster-learners" as const;

/** One meaning of a word: its definition plus illustrative example sentences. */
export const dictionarySenseSchema = z.object({
  definition: z.string(),
  examples: z.array(z.string()),
});
export type DictionarySense = z.infer<typeof dictionarySenseSchema>;

/**
 * The normalized dictionary entry the API returns to the client. The raw
 * Merriam-Webster payload is collapsed into this clean, source-agnostic shape so
 * the frontend never deals with the dictionary's markup format.
 */
export const dictionaryEntrySchema = z.object({
  headword: z.string(),
  functionalLabel: z.string().optional(),
  pronunciation: z.string().optional(),
  audioUrl: z.string().url().optional(),
  inflections: z.array(z.string()),
  senses: z.array(dictionarySenseSchema),
  source: z.literal(DICTIONARY_SOURCE),
});
export type DictionaryEntry = z.infer<typeof dictionaryEntrySchema>;
