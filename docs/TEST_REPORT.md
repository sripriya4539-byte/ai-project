# Pennywise test report

**Review date:** 20 December 2026

## Automated API tests — passed

Environment: Node.js v24.24.0, npm 11.21.3.

The original suite passed 4/4 tests before changes. The final regression suite passed 10/10 tests (0 failures). It used Express, Zod and Supertest with a model stub, so it does not prove database persistence.

| Test | Result |
| --- | --- |
| API health response | PASS |
| Invalid expense field details | PASS |
| Create/list/filter/update/delete API workflow | PASS |
| Invalid amount types and precision | PASS |
| Impossible date rejection and valid leap day | PASS |
| Partial update retains note; empty update rejected | PASS |
| Literal search characters safely escaped | PASS |
| Unknown categories/fields and malformed JSON | PASS |
| Oversized body and missing route handling | PASS |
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

## Real MongoDB — pending in local or CI environment

Two real MongoDB versions (8.3.16 and 7.0.24) could be downloaded but failed to start in the review environment because of host CPU/proc and operation permission restrictions. No database integration pass is claimed.

A separate integration test was written to connect to a real MongoDB instance, create a test expense, reconnect, query/filter, edit and delete it. GitHub Actions is configured with a MongoDB 7 service. The project owner must verify this test on their machine or in the GitHub Actions workflow.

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
- [ ] Run `npm run test:integration` and record the result.
- [ ] Add a sample expense, restart app, confirm it remains, then edit and delete.
- [ ] Complete the four actual Code0 activities and record the results.
- [ ] Push the revised files to GitHub, check the public repository and CI status.
