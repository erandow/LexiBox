import { AppError } from "../../errors.js";

/** The dictionary provider failed and we have no cached copy to fall back to. */
export class ProviderUnavailableError extends AppError {
  constructor() {
    super(
      503,
      "DICTIONARY_UNAVAILABLE",
      "The dictionary is temporarily unavailable. Please try again.",
    );
  }
}
