# Feature Specification: User Accounts & Authentication

**Feature Branch**: `001-user-auth`
**Created**: 2026-06-16
**Status**: Draft
**Input**: User description: "User accounts and authentication for LexiBox. A learner can create an account with an email address and a password, log in with those credentials, stay logged in across visits and across devices, view their own account (who am I), and log out. Authentication exists to protect each learner's private vocabulary: saved words, review schedules, and progress must be accessible only to the account owner, since LexiBox is a multi-user product with cloud sync."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Sign up for an account (Priority: P1)

A new learner arrives at LexiBox and creates a personal account using their email address and a password, giving them a private space where their vocabulary will live.

**Why this priority**: Nothing else in the product is reachable without an account. Account creation is the entry point to the entire multi-user experience.

**Independent Test**: Submit a valid, previously-unused email and an acceptable password; confirm the account is created and the learner lands in their own (empty) signed-in space.

**Acceptance Scenarios**:

1. **Given** an email that no account uses yet and a password meeting the policy, **When** the learner submits the sign-up form, **Then** an account is created and the learner is signed in.
2. **Given** an email already tied to an existing account, **When** the learner tries to sign up with it, **Then** sign-up is rejected with a clear message that the email is already in use.
3. **Given** a malformed email or a password that does not meet the policy, **When** the learner submits, **Then** sign-up is rejected with a specific, actionable validation message and no account is created.

---

### User Story 2 - Log in to an existing account (Priority: P1)

A returning learner signs in with the email and password they registered, regaining access to their saved words and progress.

**Why this priority**: Without login, returning users cannot reach their data. Together with sign-up this is the minimum viable authentication slice.

**Independent Test**: With a known account, submit correct credentials and confirm access is granted; submit incorrect credentials and confirm access is denied.

**Acceptance Scenarios**:

1. **Given** a registered account, **When** the learner submits the correct email and password, **Then** they are signed in and can reach their private vocabulary space.
2. **Given** a registered account, **When** the learner submits a wrong password, **Then** login is denied with a generic "email or password is incorrect" message.
3. **Given** an email with no account, **When** the learner attempts to log in, **Then** login is denied with the same generic message (no hint about whether the email exists).

---

### User Story 3 - Stay logged in across visits and devices (Priority: P2)

After signing in, the learner remains signed in when they return later or open LexiBox on another device, without re-entering credentials each time.

**Why this priority**: Daily practice depends on low-friction return visits; re-authenticating on every visit would undermine the daily-habit goal. Not part of the bare MVP, but essential for real use.

**Independent Test**: Sign in, close and reopen the app after a delay, and confirm the session is still active; sign in on a second device and confirm both sessions remain active independently.

**Acceptance Scenarios**:

1. **Given** a learner who signed in earlier, **When** they revisit within the session lifetime, **Then** they are still signed in without entering credentials.
2. **Given** a learner signed in on device A, **When** they sign in on device B, **Then** both devices stay signed in independently.
3. **Given** a session older than its allowed lifetime, **When** the learner revisits, **Then** they are treated as signed out and asked to log in again.

---

### User Story 4 - Log out (Priority: P2)

A learner deliberately ends their session on the current device so the account can no longer be accessed there.

**Why this priority**: Needed for shared or public devices and for basic user control, but the product is usable for a single trusted device without it.

**Independent Test**: While signed in, log out, then attempt to reach a private space and confirm access is denied until logging in again.

**Acceptance Scenarios**:

1. **Given** a signed-in learner, **When** they log out, **Then** their session on that device ends and private spaces are no longer reachable there.
2. **Given** a learner signed in on two devices, **When** they log out on device A, **Then** device B remains signed in.

---

### User Story 5 - See who I am (Priority: P3)

A signed-in learner can view which account they are currently using (their identity), so the app can show the right person and confirm they are authenticated.

**Why this priority**: A convenience and trust signal that supports the UI, but it does not gate the core authentication flows.

**Independent Test**: While signed in, request the current identity and confirm it returns the signed-in account; while signed out, confirm it reports no authenticated account.

**Acceptance Scenarios**:

1. **Given** a signed-in learner, **When** they request their current identity, **Then** the system returns the account they are signed in as.
2. **Given** no active session, **When** the current identity is requested, **Then** the system reports that no one is authenticated.

---

### Edge Cases

- **Duplicate email in different casing**: signing up with `Sam@x.com` when `sam@x.com` exists is treated as the same email and rejected.
- **Empty or whitespace-only fields**: sign-up and login reject blank email or password with validation messages.
- **Repeated failed logins**: many wrong-password attempts are throttled to deter brute-force guessing.
- **Expired session**: a stale session is rejected and the learner is asked to sign in again.
- **Accessing a private space while signed out**: requests for another's or any private data without a valid session are denied.
- **Account enumeration attempt**: wrong password and unknown email produce identical responses and timing-insensitive behavior so attackers cannot tell which emails are registered.
- **Password leakage**: passwords never appear in logs, error messages, stored records in recoverable form, or any response.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: System MUST let a new learner create an account using an email address and a password.
- **FR-002**: System MUST enforce that each email maps to at most one account, treating emails case-insensitively.
- **FR-003**: System MUST validate that the email is well-formed and the password meets the minimum strength policy before creating an account.
- **FR-004**: System MUST store passwords using a strong one-way transformation so the original password cannot be recovered from storage; plaintext or reversible storage is prohibited.
- **FR-005**: System MUST never expose passwords in logs, responses, or error messages.
- **FR-006**: System MUST authenticate a learner who submits the correct email and password and grant access to their own private space.
- **FR-007**: System MUST deny access on incorrect credentials and return a single generic message that does not reveal whether the email exists.
- **FR-008**: System MUST establish a session on successful sign-up or login that keeps the learner authenticated across visits without re-entering credentials.
- **FR-009**: System MUST allow a learner to be signed in on multiple devices at the same time, with each device's session independent of the others.
- **FR-010**: System MUST expire sessions after a defined lifetime and require re-authentication once expired.
- **FR-011**: System MUST let a signed-in learner log out, ending the session on the current device without affecting sessions on other devices.
- **FR-012**: System MUST expose the currently authenticated learner's identity to that learner, and report no identity when there is no active session.
- **FR-013**: System MUST ensure each learner can access only their own saved words, review schedules, and progress, never another account's data.
- **FR-014**: System MUST throttle or otherwise limit repeated failed login attempts to deter automated guessing.

### Key Entities _(include if feature involves data)_

- **Account**: Represents a single learner's identity. Key attributes: a unique email (the login handle), a securely stored password credential, and a creation timestamp. Owns all of the learner's vocabulary data.
- **Session**: Represents one authenticated sign-in on one device. Key attributes: the account it belongs to, an issue time, and an expiry. Multiple sessions may exist per account simultaneously; ending one does not end the others.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A new learner can create an account and reach their personal space in under 2 minutes on the first attempt.
- **SC-002**: A signed-in learner remains authenticated across visits for at least 30 days without re-entering credentials, unless they log out.
- **SC-003**: A learner signed in on one device remains independently signed in on a second device; logging out on one leaves the other unaffected.
- **SC-004**: 100% of stored password credentials are non-recoverable (one-way protected); no plaintext password ever appears in storage or logs.
- **SC-005**: Learners receive clear success or failure feedback for sign-up and login within 1 second under normal conditions.
- **SC-006**: There are zero instances of a learner accessing another account's saved words or progress.
- **SC-007**: Incorrect-credential responses are indistinguishable between "unknown email" and "wrong password," preventing account enumeration.

## Assumptions

- Email + password is the only authentication method for this feature. Social/SSO login, password reset, email verification, and multi-factor authentication are explicitly out of scope and will be separate features.
- Minimum password policy is at least 8 characters; exact additional rules can be tuned during planning without changing scope.
- Emails are normalized to lowercase and uniqueness is enforced case-insensitively.
- Sessions are long-lived (target ~30 days) with the ability to remain active on multiple devices simultaneously; logging out ends only the current device's session.
- Repeated failed logins are rate-limited; the exact threshold is an implementation detail resolved during planning.
- This feature is the prerequisite for all later LexiBox features (dictionary search, saving words, daily review, stats), which rely on the per-account data isolation defined here.
- Account profile management beyond viewing one's own identity (e.g., changing email, deleting the account) is out of scope for this feature.
