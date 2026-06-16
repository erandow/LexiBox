import { cleanup, render, screen } from "@testing-library/react";
import type { DictionaryEntry } from "@lexibox/shared";
import { afterEach, describe, expect, it } from "vitest";
import { EntryView } from "./EntryView";

const baseEntry: DictionaryEntry = {
  headword: "ephemeral",
  functionalLabel: "adjective",
  pronunciation: "ɪ-ˈfɛm-rəl",
  audioUrl: "https://media.merriam-webster.com/audio/prons/en/us/mp3/e/ephem01.mp3",
  inflections: [],
  senses: [
    { definition: "lasting a very short time", examples: ["the ephemeral joys of childhood"] },
  ],
  source: "merriam-webster-learners",
};

describe("EntryView", () => {
  afterEach(cleanup);

  it("renders the headword, part of speech, definition, and example", () => {
    render(<EntryView entry={baseEntry} />);
    expect(screen.getByRole("heading", { name: "ephemeral" })).toBeInTheDocument();
    expect(screen.getByText("adjective")).toBeInTheDocument();
    expect(screen.getByText("lasting a very short time")).toBeInTheDocument();
    expect(screen.getByText("the ephemeral joys of childhood")).toBeInTheDocument();
  });

  it("shows an audio control when audio is available", () => {
    render(<EntryView entry={baseEntry} />);
    expect(screen.getByLabelText(/pronunciation of ephemeral/i)).toBeInTheDocument();
  });

  it("omits the audio control when there is no audio", () => {
    const { audioUrl: _omit, ...noAudio } = baseEntry;
    render(<EntryView entry={noAudio} />);
    expect(screen.queryByLabelText(/pronunciation of/i)).not.toBeInTheDocument();
  });

  it("lists inflected forms when present", () => {
    render(<EntryView entry={{ ...baseEntry, inflections: ["runs", "ran", "running"] }} />);
    expect(screen.getByText(/runs, ran, running/)).toBeInTheDocument();
  });
});
