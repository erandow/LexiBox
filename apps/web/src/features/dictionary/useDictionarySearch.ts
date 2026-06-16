import { useQuery } from "@tanstack/react-query";
import { searchWord } from "./dictionary.api";

/** Run a dictionary search for `query`. Disabled until there is a non-empty query. */
export function useDictionarySearch(query: string) {
  return useQuery({
    queryKey: ["dictionary", query],
    queryFn: () => searchWord(query),
    enabled: query.trim().length > 0,
    staleTime: 5 * 60 * 1000,
  });
}
