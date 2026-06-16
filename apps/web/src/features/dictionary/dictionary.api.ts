import type { DictionarySearchResponse } from "@lexibox/shared";

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";

/** Search the dictionary. Throws on non-2xx (the hook surfaces a friendly message). */
export async function searchWord(q: string): Promise<DictionarySearchResponse> {
  const response = await fetch(`${baseUrl}/dictionary/search?q=${encodeURIComponent(q)}`, {
    credentials: "include",
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(body?.error?.message ?? "Search failed. Please try again.");
  }
  return (await response.json()) as DictionarySearchResponse;
}
