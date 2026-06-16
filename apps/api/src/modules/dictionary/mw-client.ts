const LEARNERS_URL = "https://www.dictionaryapi.com/api/v3/references/learners/json";
const TIMEOUT_MS = 4000;

/** Thin client over the Merriam-Webster Learner's API. Returns the raw JSON for normalizing. */
export interface MwClient {
  fetchRaw(word: string): Promise<unknown>;
}

/**
 * Create an MW client. The API key stays here (server-side) and is never returned to
 * callers. Calls are bounded by a timeout; any non-2xx or network/timeout error throws.
 */
export function createMwClient(apiKey: string): MwClient {
  return {
    async fetchRaw(word) {
      const url = `${LEARNERS_URL}/${encodeURIComponent(word)}?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!response.ok) {
        throw new Error(`Merriam-Webster responded ${String(response.status)}`);
      }
      const data: unknown = await response.json();
      return data;
    },
  };
}
