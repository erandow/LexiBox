import { describe, expect, it } from "vitest";
import { buildAudioUrl } from "./mw-audio.js";

const BASE = "https://media.merriam-webster.com/audio/prons/en/us/mp3";

describe("buildAudioUrl", () => {
  it("returns undefined when there is no audio", () => {
    expect(buildAudioUrl(undefined)).toBeUndefined();
    expect(buildAudioUrl("")).toBeUndefined();
  });

  it("uses the first letter as the subdirectory by default", () => {
    expect(buildAudioUrl("ephem01")).toBe(`${BASE}/e/ephem01.mp3`);
    expect(buildAudioUrl("run0001")).toBe(`${BASE}/r/run0001.mp3`);
  });

  it("uses 'bix' and 'gg' special subdirectories", () => {
    expect(buildAudioUrl("bixxx01")).toBe(`${BASE}/bix/bixxx01.mp3`);
    expect(buildAudioUrl("ggword")).toBe(`${BASE}/gg/ggword.mp3`);
  });

  it("uses 'number' when the filename starts with a digit or punctuation", () => {
    expect(buildAudioUrl("3dprint")).toBe(`${BASE}/number/3dprint.mp3`);
    expect(buildAudioUrl("_special")).toBe(`${BASE}/number/_special.mp3`);
  });
});
