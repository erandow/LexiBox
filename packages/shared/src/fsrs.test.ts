import { describe, expect, it } from "vitest";
import { createInitialCard, parseStoredCard, reviewCard, State } from "./fsrs.js";

const NOW = new Date("2026-06-16T09:00:00.000Z");

describe("createInitialCard", () => {
  it("starts a word in the New state with its due date at creation time", () => {
    const card = createInitialCard(NOW);
    expect(card.state).toBe(State.New);
    expect(card.reps).toBe(0);
    expect(card.due.getTime()).toBe(NOW.getTime());
  });
});

describe("reviewCard", () => {
  it("schedules the next review in the future and records the prior state", () => {
    const card = createInitialCard(NOW);
    const outcome = reviewCard(card, "good", NOW);

    expect(outcome.due.getTime()).toBeGreaterThan(NOW.getTime());
    expect(outcome.card.reps).toBe(1);
    expect(outcome.log.rating).toBe("good");
    expect(outcome.log.stateBefore).toBe(State.New);
    expect(outcome.log.reviewedAt.getTime()).toBe(NOW.getTime());
  });

  it("gives a harder grade a sooner next-due date than an easier grade", () => {
    const card = createInitialCard(NOW);
    const again = reviewCard(card, "again", NOW);
    const easy = reviewCard(card, "easy", NOW);

    expect(again.due.getTime()).toBeLessThan(easy.due.getTime());
  });
});

describe("parseStoredCard", () => {
  it("revives date fields from a JSON round-trip", () => {
    const card = createInitialCard(NOW);
    const restored = parseStoredCard(JSON.parse(JSON.stringify(card)));

    expect(restored.due).toBeInstanceOf(Date);
    expect(restored.due.getTime()).toBe(card.due.getTime());
    expect(restored.state).toBe(card.state);
  });
});
