# Pennywise test report

**Review date:** 20 December 2026

## Automated API tests — passed

Environment: Node.js v24.24.0, npm 11.21.3.

The original suite passed 4/4 tests before changes. The initial improved regression suite passed 10/10 tests; after Code0's workflow review, the expanded suite passed 11/11 tests locally (0 failures). It used Express, Zod and Supertest with a model stub, so it does not prove database persistence.

| Test | Result |
| --- | --- |
| API health response | PASS |
| Invalid expense field details | PASS |
| Create/list/filter/update/delete API workflow | PASS |
| Invalid amount types and precision | PASS |
| Impossible date rejection and valid leap day | PASS |
| Partial update retains title, category, date and note; empty update rejected | PASS |
| Literal search characters safely escaped | PASS |
| Unknown categories/fields and malformed JSON | PASS |
| Oversized body and missing route handling | PASS |
| Leap-day and year-boundary month filtering | PASS |
| Invalid month and ID handling | PASS |

Production build: `npm run build` completed successfully using Vite 8.4.4. The browser bundle was generated.

## Browser workflow verification — passed with test fixture

A Chromium browser executed the real React interface against the Express routes with a synthetic in-memory model fixture. This test did not bypass the real request validation; it replaced only database model operations.

| Workflow | Result |
| --- | --- |
| Desktop dashboard and sample transactions | PASS |
| Create expense | PASS |
| Edit amount and display decimal precision | PASS |
| Search and category filters | PASS |
| Delete expense | PASS |
| Previous and current month navigation | PASS |
| Escape closes expense dialog | PASS |
| Mobile layout and navigation | PASS |
| Unhandled page JavaScript errors | None observed |

The three screenshots in this directory show synthetic demo records, not personal data or evidence of actual MongoDB persistence.

## Real MongoDB — passed in GitHub Actions

The first [Pennywise CI workflow run](https://github.com/sripriya4539-byte/ai-project/actions/runs/50588926687) completed successfully. It used a real MongoDB 7 service, installed dependencies with `npm ci`, ran `npm test`, ran `npm run test:integration`, and built the client. GitHub reported success for each step. The real database integration test creates a record, reconnects to MongoDB, lists and filters the record, updates it and deletes it, using an isolated temporary database. After activity 3, the integration test was expanded to move the expense into a new month and verify its old/new month queries. Follow the [latest CI run](https://github.com/sripriya4539-byte/ai-project/actions) for the execution result of the expanded integration test.

The separate local review environment could not start MongoDB because of CPU/proc and operation-permission restrictions. The successful GitHub Actions run provides the real database verification instead. UI screenshots still use synthetic data.

## Bugs found and fixed

- A coerced boolean previously became an amount of 1, and invalid or null dates could become valid timestamps. Request schemas now enforce numeric amounts and genuine calendar dates.
- Empty/partial updates previously received the creation default for note, potentially deleting an existing note. Update validation no longer applies defaults.
- The frontend no longer silently rounds paise away or caps the displayed percentage at 100%.
- Out-of-order month requests are ignored; moving an expense to another month opens that month.
- Failed list requests now show a retryable error instead of a misleading saved/empty state.
- Oversized JSON has a clear 413 response, and search escapes regex syntax.
- The UI supports Escape dismissal, clear error messages and labelled search/navigation controls.

## Owner's final checks

- [ ] Run against local MongoDB or Atlas.
- [ ] Verify `/api/health` reports database connected.
- [x] Run `npm run test:integration` and record the result (passed in GitHub Actions).
- [ ] Add a sample expense, restart app, confirm it remains, then edit and delete.
- [x] Document three actual Code0 activities (assessment requires 3–5).
- [ ] Review the latest CI result after the expanded regression tests.
