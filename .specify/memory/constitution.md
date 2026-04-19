<!--
SYNC IMPACT REPORT
==================
Version change: none → 1.0.0 (initial ratification)
Bump rationale: First populated constitution. No prior ratified version exists;
all placeholders replaced with concrete content, so this is a MAJOR baseline.

Principles defined (4, not the template's 5 — user explicitly scoped to four):
  - I. Code Quality
  - II. Testing Standards (NON-NEGOTIABLE)
  - III. User Experience Consistency
  - IV. Performance Requirements

Added sections:
  - Quality & Delivery Constraints (replaces generic SECTION_2)
  - Development Workflow & Review Gates (replaces generic SECTION_3)
  - Governance

Removed sections: none (template slots reused)

Templates requiring updates:
  ✅ .specify/templates/plan-template.md — "Constitution Check" gate references
      principles in this constitution by name; no edits needed (principle names
      are loaded dynamically by /speckit.plan).
  ✅ .specify/templates/spec-template.md — Success Criteria and Functional
      Requirements sections align with Principle III (UX consistency) and
      Principle IV (performance). No edits needed.
  ✅ .specify/templates/tasks-template.md — Phase categorization (Setup,
      Foundational, Polish) accommodates quality/testing/UX/performance
      task types. Tests remain OPTIONAL at the template level; Principle II
      enforces them at the project level for production features.
  ✅ .specify/templates/checklist-template.md — generic; no edits needed.

Follow-up TODOs: none. All fields filled.
-->

# LexiBox Constitution

## Core Principles

### I. Code Quality

Code MUST be readable, reviewable, and safe to change before it is merged.

- Every change MUST pass the project's configured linter and formatter with zero warnings
  treated as errors in CI. Auto-fixable violations MUST be fixed, not suppressed.
- Public functions, exported types, and module boundaries MUST have clear names that make
  comments unnecessary. Comments are reserved for explaining *why* a non-obvious decision
  was made, never *what* the code does.
- Cyclomatic complexity of any single function SHOULD stay below 10; functions that exceed
  this MUST be justified in the PR description or refactored.
- No dead code, commented-out blocks, or `TODO` markers without an associated issue number
  may land on the main branch.
- Dependencies MUST be pinned, auditable, and removed when unused. Adding a new runtime
  dependency requires a one-line rationale in the PR description.

**Rationale**: LexiBox is early-stage; the cost of sloppy code compounds quickly across a
small team. Keeping the bar high from day one is cheaper than retrofitting quality later.

### II. Testing Standards (NON-NEGOTIABLE)

Every user-facing feature MUST ship with automated tests that would fail if the feature
regressed.

- Tests MUST be written before or alongside implementation, not after. For bug fixes, a
  failing regression test MUST be committed in the same change that introduces the fix.
- Coverage thresholds: each package MUST maintain ≥80% line coverage and ≥70% branch
  coverage. Drops below threshold block the merge.
- Contract tests are REQUIRED for every public API boundary (HTTP, CLI, library export).
  Contract tests MUST fail when the contract changes in a backward-incompatible way.
- Integration tests are REQUIRED for any feature that crosses a process or storage
  boundary. Mocks MAY substitute for external third-party services, but MUST NOT replace
  the system's own datastore in integration tests.
- Flaky tests MUST be quarantined within 24 hours of detection and fixed or deleted within
  one week. Silencing a test without a tracking issue is a constitution violation.

**Rationale**: Testing discipline is the cheapest insurance against regressions in a
product where correctness — especially around user-facing language content — is the
headline feature.

### III. User Experience Consistency

Every user-touching surface MUST behave predictably across the product.

- Terminology, iconography, copy tone, and interaction patterns MUST be drawn from a
  single source of truth (the design system / style guide). Ad-hoc deviations require
  explicit design review, recorded in the PR.
- Error messages MUST be actionable: they state what happened, why, and what the user can
  do next. Raw stack traces or error codes without human-readable context MUST NOT surface
  to end users.
- Accessibility: all interactive UI MUST meet WCAG 2.1 AA at minimum (keyboard navigation,
  sufficient color contrast, correct semantic roles, focus management). CI MUST run an
  automated a11y linter on UI changes.
- Latency perception: any user action taking longer than 200ms MUST show a loading state;
  longer than 1s MUST be cancellable where feasible.
- Feature flags MUST NOT produce silently different UX for users in the same cohort
  without explicit product approval.

**Rationale**: UX inconsistency is a trust tax. Consistent behavior is what lets users
build accurate mental models and reduces support load.

### IV. Performance Requirements

Performance is a feature, not an afterthought. Every change MUST know its performance
cost.

- Each feature plan MUST declare explicit performance budgets for the critical paths it
  introduces (latency p95, memory ceiling, payload size, or domain-appropriate metric).
  `NEEDS CLARIFICATION` is acceptable during `/speckit.plan` but MUST be resolved before
  `/speckit.tasks`.
- Default budgets for user-facing operations, unless the plan justifies otherwise:
  - API endpoints: p95 ≤ 200ms, p99 ≤ 500ms under expected load.
  - Cold-start interactive screens: first meaningful paint ≤ 1.5s on a mid-tier device.
  - Background jobs: MUST report throughput and queue depth metrics.
- Any change that regresses a budgeted metric by >10% MUST either be reverted, optimized,
  or have the budget explicitly renegotiated with rationale recorded.
- Performance-sensitive paths MUST have repeatable benchmarks checked into the repo.
  Benchmark results MUST be attached to the PR when the path is touched.
- Premature optimization is still discouraged: optimize based on measurement, not
  intuition. "Measured once, committed once" beats "rewrote speculatively."

**Rationale**: Performance regressions are invisible until they aren't. Declaring budgets
up front turns "fast enough" from an opinion into a test.

## Quality & Delivery Constraints

- **Security hygiene**: no secrets in the repo (enforced by pre-commit secret scanner);
  dependencies scanned for known CVEs on every PR; auth, authz, and input-validation code
  require a second reviewer familiar with the security context.
- **Observability**: every service MUST emit structured logs (JSON, with request IDs),
  expose `/health` and `/ready` endpoints where applicable, and surface the four golden
  signals (latency, traffic, errors, saturation) via metrics. Log levels MUST be
  configurable at runtime.
- **Data handling**: personally identifiable information MUST be classified, logged
  redaction-safe, and retained only as long as the documented policy permits.
- **Environments**: production changes MUST flow through at least one pre-production
  environment that mirrors production configuration. Direct prod hotfixes require an
  incident record.

## Development Workflow & Review Gates

- **Feature flow**: every non-trivial feature MUST go through `/speckit.specify`,
  `/speckit.plan`, and `/speckit.tasks` before implementation. Trivial changes (typos,
  copy fixes, dependency bumps with no behavior change) MAY bypass this flow.
- **Constitution Check gate**: `/speckit.plan` MUST run a Constitution Check before Phase
  0 (research) and after Phase 1 (design). Violations MUST either be resolved or recorded
  in the plan's Complexity Tracking table with a justification.
- **Code review**: every PR requires at least one reviewer approval. PRs touching
  security, data migration, or performance-critical paths require two. Self-merges are
  allowed only for revert commits and trivial doc fixes.
- **CI gates (all MUST pass before merge)**: linter, formatter, type check, unit + contract
  + integration tests, coverage threshold, a11y linter (UI), dependency vulnerability
  scan, secret scan, performance benchmark where applicable.
- **Commit discipline**: commits SHOULD be small, self-contained, and have imperative
  subject lines. Squash-merge is the default; preserve commit history only when the
  individual commits tell a meaningful story.

## Governance

This constitution supersedes ad-hoc conventions, tribal knowledge, and individual
preference. When a rule here conflicts with a codebase habit, the constitution wins until
it is formally amended.

- **Amendments**: any contributor may propose an amendment via PR to this file. The PR
  MUST include: (a) the motivating problem, (b) the proposed rule change, (c) the
  migration plan for code that would become non-compliant, and (d) a version bump
  following the policy below.
- **Versioning policy** (semantic):
  - **MAJOR** — a principle is removed, renamed, or redefined in a backward-incompatible
    way; or governance rules change in a way that invalidates prior approvals.
  - **MINOR** — a new principle or section is added, or existing guidance is materially
    expanded.
  - **PATCH** — clarifications, wording, typo fixes, non-semantic refinements.
- **Review cadence**: the constitution MUST be reviewed at least once per quarter. The
  review MAY be a no-op, but the review itself MUST be recorded (commit or issue).
- **Compliance**: reviewers MUST flag constitution violations during PR review. Unjustified
  violations block the merge. Justified violations (recorded in the plan's Complexity
  Tracking table) are permitted but tracked so that systemic drift is visible.
- **Runtime guidance**: day-to-day development conventions (stack, layout, commands) live
  in `CLAUDE.md` and feature-specific plan files, which MUST defer to this constitution
  on matters of principle.

**Version**: 1.0.0 | **Ratified**: 2026-04-19 | **Last Amended**: 2026-04-19
