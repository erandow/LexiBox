/** Canonical error envelope returned by every endpoint: `{ error: { code, message } }`. */
export interface ErrorBody {
  error: { code: string; message: string };
}

/**
 * Base class for expected, user-facing errors. Carries the HTTP status and a
 * stable machine-readable `code` plus an actionable human message (constitution:
 * actionable errors). Unexpected errors are mapped to a generic 500 by the handler.
 */
export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }

  toBody(): ErrorBody {
    return { error: { code: this.code, message: this.message } };
  }
}
