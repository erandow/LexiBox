import { describe, expect, it } from "vitest";
import ephemeral from "./__fixtures__/found-ephemeral.json";
import run from "./__fixtures__/multi-pos-run.json";
import notFound from "./__fixtures__/not-found-recieve.json";
import serendipity from "./__fixtures__/no-audio-serendipity.json";
import { normalizeSearchResponse, stripMarkup } from "./mw-normalize.js";

describe("stripMarkup", () => {
  it("drops {bc}, unwraps {it}, and resolves link tokens", () => {
    expect(stripMarkup("{bc}lasting a very short time")).toBe("lasting a very short time");
    expect(stripMarkup("the {it}ephemeral{/it} joys")).toBe("the ephemeral joys");
    expect(stripMarkup("see {sx|run||} fast")).toBe("see run fast");
    expect(stripMarkup("{unknown}leftover")).toBe("leftover");
  });
});

describe("normalizeSearchResponse — found", () => {
  it("normalizes a single entry with definition, example, pronunciation, and audio", () => {
    const result = normalizeSearchResponse(ephemeral);

    expect(result.suggestions).toEqual([]);
    expect(result.entries).toHaveLength(1);
    const entry = result.entries[0]!;
    expect(entry.headword).toBe("ephemeral");
    expect(entry.functionalLabel).toBe("adjective");
    expect(entry.pronunciation).toBe("ɪ-ˈfɛm-rəl");
    expect(entry.audioUrl).toBe(
      "https://media.merriam-webster.com/audio/prons/en/us/mp3/e/ephem01.mp3",
    );
    expect(entry.senses[0]?.definition).toBe("lasting a very short time");
    expect(entry.senses[0]?.examples).toEqual(["the ephemeral joys of childhood"]);
    expect(entry.source).toBe("merriam-webster-learners");
  });

  it("returns one entry per part of speech and surfaces inflections", () => {
    const result = normalizeSearchResponse(run);

    expect(result.entries).toHaveLength(2);
    expect(result.entries.map((entry) => entry.functionalLabel)).toEqual(["verb", "noun"]);
    expect(result.entries[0]?.headword).toBe("run");
    expect(result.entries[0]?.inflections).toEqual(["runs", "ran", "running"]);
  });

  it("omits audioUrl when the entry has no audio", () => {
    const result = normalizeSearchResponse(serendipity);

    expect(result.entries[0]?.audioUrl).toBeUndefined();
    expect(result.entries[0]?.pronunciation).toBe("ˌser-ən-ˈdɪ-pə-ti");
  });
});

describe("normalizeSearchResponse — not found", () => {
  it("returns suggestions and no entries for a miss", () => {
    const result = normalizeSearchResponse(notFound);

    expect(result.entries).toEqual([]);
    expect(result.suggestions).toEqual(["receive", "relieve", "reprieve", "retrieve"]);
  });

  it("handles an empty/garbage response safely", () => {
    expect(normalizeSearchResponse([])).toEqual({ entries: [], suggestions: [] });
    expect(normalizeSearchResponse(null)).toEqual({ entries: [], suggestions: [] });
  });
});
