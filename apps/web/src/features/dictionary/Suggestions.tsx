export function Suggestions({
  words,
  onSelect,
}: {
  words: string[];
  onSelect: (word: string) => void;
}) {
  if (words.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-400">Did you mean:</p>
      <ul className="flex flex-wrap gap-2">
        {words.map((word) => (
          <li key={word}>
            <button
              type="button"
              onClick={() => onSelect(word)}
              className="rounded-full border border-slate-600 px-3 py-1 text-sm text-sky-300 transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-300"
            >
              {word}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
