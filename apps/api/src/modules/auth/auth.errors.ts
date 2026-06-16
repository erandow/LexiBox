import { AppError } from "../../errors.js";

/** Signup with an email that already exists. The one place we reveal email existence. */
export class EmailInUseError extends AppError {
  constructor() {
    super(409, "EMAIL_IN_USE", "That email is already registered.");
  }
}

/**
 * Login failure. Intentionally generic and identical for "unknown email" and
 * "wrong password" to prevent account enumeration (FR-007, SC-007).
 */
export class InvalidCredentialsError extends AppError {
  constructor() {
    super(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }
}

/** No valid session for a request that requires authentication. */
export class UnauthorizedError extends AppError {
  constructor() {
    super(401, "UNAUTHORIZED", "You are not signed in.");
  }
}
