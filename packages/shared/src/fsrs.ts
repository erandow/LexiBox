import { createEmptyCard, fsrs, generatorParameters, Rating, State } from "ts-fsrs";
import type { Card as FsrsCard, Grade } from "ts-fsrs";
import { z } from "zod";

export { State };

/** The four self-assessed difficulty grades the user picks during a flip-card review. */
export type ReviewRating = "again" | "hard" | "good" | "easy";

export const reviewRatingSchema = z.enum(["again", "hard", "good", "easy"]);

const RATING_TO_GRADE: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

/**
 * Single shared scheduler instance. Fuzz spreads due dates so cards reviewed
 * together don't clump on the same future day.
 */
const scheduler = fsrs(generatorParameters({ enable_fuzz: true }));

/**
 * Zod schema for an FSRS card. We persist the whole card as JSON and revive it
 * through this schema so date fields become real `Date`s and the shape is validated
 * on the way out of storage.
 */
export const fsrsCardSchema = z.object({
  due: z.coerce.date(),
  stability: z.number(),
  difficulty: z.number(),
  elapsed_days: z.number(),
  scheduled_days: z.number(),
  learning_steps: z.number(),
  reps: z.number(),
  lapses: z.number(),
  state: z.nativeEnum(State),
  last_review: z.coerce.date().optional(),
});

export type SchedulingCard = FsrsCard;

export interface ReviewOutcome {
  /** The rescheduled card to persist. */
  card: FsrsCard;
  /** Mirrored fields to store in indexed columns for queue queries. */
  due: Date;
  state: State;
  /** Data for the ReviewLog row. */
  log: {
    rating: ReviewRating;
    reviewedAt: Date;
    scheduledDays: number;
    elapsedDays: number;
    stateBefore: State;
  };
}

/** Create the FSRS state for a freshly saved word. */
export function createInitialCard(now: Date): FsrsCard {
  return createEmptyCard(now);
}

/** Apply a review grade and return the next card state plus the log entry. */
export function reviewCard(card: FsrsCard, rating: ReviewRating, now: Date): ReviewOutcome {
  const stateBefore = card.state;
  const { card: nextCard, log } = scheduler.next(card, now, RATING_TO_GRADE[rating]);
  return {
    card: nextCard,
    due: nextCard.due,
    state: nextCard.state,
    log: {
      rating,
      reviewedAt: now,
      scheduledDays: log.scheduled_days,
      elapsedDays: log.elapsed_days,
      stateBefore,
    },
  };
}

/** Parse a card loaded from JSON storage, reviving its `Date` fields. */
export function parseStoredCard(raw: unknown): FsrsCard {
  return fsrsCardSchema.parse(raw);
}
