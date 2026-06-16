import { useState } from "react";
import type { FormEvent } from "react";
import { EntryView } from "./EntryView";
import { Suggestions } from "./Suggestions";
import { useDictionarySearch } from "./useDictionarySearch";

export function SearchPage() {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const search = useDictionarySearch(query);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(input.trim());
  }

  function selectSuggestion(word: string) {
    setInput(word);
    setQuery(word);
  }

  const result = search.data;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} role="search" className="flex gap-2">
        <label htmlFor="word-search" className="sr-only">
          Search a word
        </label>
        <input
          id="word-search"
          type="search"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Search an English word…"
          autoComplete="off"
          className="flex-1 rounded-md border border-slate-600 bg-slate-800 px-3 py-2 text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
        />
        <button
          type="submit"
          className="rounded-md bg-sky-500 px-4 py-2 font-medium text-white transition hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-300"
        >
          Search
        </button>
      </form>

      {search.isFetching ? <p className="text-slate-400">Searching…</p> : null}

      {search.isError ? (
        <p role="alert" className="text-red-400">
          {search.error instanceof Error ? search.error.message : "Something went wrong."}
        </p>
      ) : null}

      {result && !search.isFetching ? (
        result.entries.length > 0 ? (
          <section aria-label="Results" className="space-y-4">
            {result.entries.map((entry, index) => (
              <EntryView key={`${entry.headword}-${index}`} entry={entry} />
            ))}
          </section>
        ) : (
          <div className="space-y-3">
            <p className="text-slate-300">No entry found for “{query}”.</p>
            <Suggestions words={result.suggestions} onSelect={selectSuggestion} />
          </div>
        )
      ) : null}
    </div>
  );
}
