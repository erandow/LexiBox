import type { DictionaryEntry } from "@lexibox/shared";

export function EntryView({ entry }: { entry: DictionaryEntry }) {
  return (
    <article className="space-y-3 rounded-xl bg-slate-800 p-5">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-2xl font-bold">{entry.headword}</h2>
        {entry.functionalLabel ? (
          <span className="text-sm italic text-slate-400">{entry.functionalLabel}</span>
        ) : null}
        {entry.pronunciation ? (
          <span className="font-mono text-sm text-sky-400">/{entry.pronunciation}/</span>
        ) : null}
        {entry.audioUrl ? (
          <audio
            controls
            preload="none"
            src={entry.audioUrl}
            aria-label={`Pronunciation of ${entry.headword}`}
            className="h-8"
          />
        ) : null}
      </header>

      <ol className="list-decimal space-y-2 pl-5">
        {entry.senses.map((sense, index) => (
          <li key={index} className="space-y-1">
            <p>{sense.definition}</p>
            {sense.examples.length > 0 ? (
              <ul className="space-y-0.5 border-l-2 border-slate-600 pl-3 text-sm italic text-slate-400">
                {sense.examples.map((example, exampleIndex) => (
                  <li key={exampleIndex}>{example}</li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>

      {entry.inflections.length > 0 ? (
        <p className="text-sm text-slate-400">
          <span className="font-medium text-slate-300">Forms:</span> {entry.inflections.join(", ")}
        </p>
      ) : null}
    </article>
  );
}
