# Jira task catalog — E2E/unit test improvement initiative

> Scope: strictly what Henrique validated in his review of the test-improvement proposal
> (2026-10-08) — nothing more. Three tickets, one per decision. Anything broader (E2E
> stabilization backlog, CI reporting, per-file breakdowns, etc.) is intentionally left out; it
> can be proposed separately if/when there's a reviewer ask for it.

## Decisions this catalog is built on (validated with Henrique, 2026-10-08)

1. **E2E mocking**: migrate to typed Cypress interceptors as the *exclusive* network-mocking
   mechanism for E2E. MSW replaces PollyJS for local dev/Storybook only. Dev-level mocking must
   be fully disabled while Cypress runs — a Service Worker–based mock (MSW) intercepts below the
   layer Cypress's `cy.intercept()` can see, so nothing but Cypress's own interceptors may answer
   HTTP calls during E2E.
2. **Unit test scope**: logic-only for now (functions, thunks, selectors, validation schemas). No
   `jsdom` / React Testing Library / component tests at this stage.

## How to use this document

Each item below (Title / Description / Expected behavior / Technical notes) is written to be
pasted directly into a Jira issue as-is.

---

### 0. Umbrella ticket — Improve E2E and unit test coverage

**Title**

Improve E2E and unit test coverage (MSW, Cypress interceptors, logic-only unit tests)

**Description**

Three scoped efforts to improve test coverage across the codebase:

1. Activate MSW for local development and Storybook — done. MSW handlers already existed
   (`src/mocks/handlers/*`, typed via `openapi-msw`) but were dormant; `enableMocking()` now
   starts MSW for dev/Storybook, keeping PollyJS only for the E2E path until item 2 is complete.
2. Migrate E2E mocking from PollyJS to Cypress interceptors. PollyJS is invisible to Cypress's
   `cy.intercept()`, so every spec under `cypress/integrations/**` is migrated to typed Cypress
   interceptors mirroring the existing PollyJS routes/fixtures. The full 61-spec suite must pass
   with dev-mocking forced off (`VITE_USE_MOCK_API=false`) before PollyJS
   (`src/mocks/server.ts`, `src/mocks/routes/*`, `@pollyjs/*` deps) is removed entirely.
3. Add logic-only unit tests. Several modules with meaningful logic
   (formatting/sorting/storage utilities, API/auth helpers, permission checks, Yup validation
   schemas, Redux selectors and thunks) have no unit test coverage. Scope stays logic-only — no
   `jsdom`/React Testing Library/component tests at this stage. Includes a Vitest coverage
   report (text + HTML, no blocking threshold) and a documented reference pattern for testing a
   Redux thunk against a mocked API.

Items 1 and 3 are independent of item 2 and of each other, and can proceed in parallel. Item 2
proceeds spec by spec and only removes PollyJS once every spec is migrated and the suite is
green.

---

### 1. Activate MSW for local development and Storybook — done

**Description**

`src/mocks/handlers/*` already contains a full set of MSW handlers, typed via `openapi-msw`
against the generated OpenAPI types — but it is dormant. `enableMocking()` in
`src/mocks/utils.ts` has the MSW startup lines commented out and calls PollyJS's `makeServer()`
instead. PollyJS must not be touched yet for the E2E path — the E2E suite still depends on it
until the mocking migration (ticket 2) is complete.

**Expected behavior**

1. Running the app locally with `VITE_USE_MOCK_API=true` serves all mocked data through MSW, not
   PollyJS.
2. The set of MSW handlers matches the current `api/oh.yaml` — any endpoint missing a handler is
   added.

**Technical notes**

Uncomment/activate the `worker.start()` path in `src/mocks/utils.ts` and remove the PollyJS call
from `enableMocking()`. Leave `src/mocks/server.ts` and `src/mocks/routes/*` in place until
ticket 2 is done and PollyJS can be removed entirely.

---

### 2. Migrate E2E mocking from PollyJS to Cypress interceptors

**Description**

The E2E suite (`cypress/integrations/**`, 61 specs) is currently backed by PollyJS, which is
invisible to Cypress's `cy.intercept()` and therefore to the tests themselves. A Cypress
interceptors prototype already exists (`cypress/interceptors/`), explicitly designed to mirror
the MSW handlers, but only 5 endpoint files are covered so far. This ticket migrates every spec
to typed Cypress interceptors and removes PollyJS once nothing depends on it anymore.

**Expected behavior**

1. Every HTTP call made by any spec under `cypress/integrations/**` is answered by a Cypress
   interceptor, not by an app-level mock.
2. The full E2E suite passes with dev-mocking forced off (`VITE_USE_MOCK_API=false`), proving
   there is no silent PollyJS fallback left anywhere.
3. PollyJS (`src/mocks/server.ts`, `src/mocks/routes/*`, the `@pollyjs/*` dependencies) is fully
   removed from the codebase.

**Technical notes**

Extend `cypress/interceptors/*` to cover every domain currently handled by `src/mocks/routes/*`;
wire each spec's `beforeEach` to `setupInterceptors([...])`. Cypress's own `cy.intercept()` takes
precedence over PollyJS for the routes it explicitly covers, so migration can proceed spec by
spec without breaking specs not yet migrated — PollyJS is only removed as the last step, once
every spec is covered. Independent from ticket 1 (different contexts, no shared dependency).

---

### 3. Add logic-only unit tests

**Description**

Several modules with meaningful logic — formatting/sorting/storage utilities, API/auth helpers,
permission checks, Yup validation schemas, Redux selectors and thunks — have no unit test
coverage, and there is no visibility into how much of the codebase the existing 8 test files
actually exercise. Scope is logic-only: functions, thunks, selectors, validation schemas — no
`jsdom` / React Testing Library / component tests at this stage.

**Expected behavior**

1. Running a coverage script produces a report (text summary + HTML) of current Vitest coverage,
   with no threshold blocking the build at this stage.
2. The modules above each have colocated `*.test.ts` files, `describe`/`it` written in English,
   matching the style of the existing 8 test files, covering both nominal and edge cases
   (null/undefined/empty input, API error paths).
3. A reference pattern for testing a Redux thunk against a mocked API is established and
   documented, for the rest of the codebase to follow.

**Technical notes**

Add `@vitest/coverage-v8` and a `test:coverage` script. No new DOM-testing infra is needed since
scope stays logic-only. For thunks, choose between mocking the generated API client directly
(`vi.mock`) and `msw/node`; document the choice made, since it becomes the template others
follow.

---

## Planning reference (not part of the Jira ticket bodies)

Suggested branch naming follows `tests/<id>-<slug>` (e.g. `tests/01-msw-dev`).

Execution order: ticket 1 and ticket 3 are independent of each other and of ticket 2, so all
three can start in parallel. Ticket 2 proceeds spec by spec and only removes PollyJS once every
spec is migrated.
