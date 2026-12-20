# Code0 activity log

**Completion status: 2 of 4 Code0 activities documented.** Actual Code0 response supplied by the project owner. Source checks performed separately from Code0 are explicitly labelled; the owner should personally review the findings before submission.

Install or open Code0 from the official VS Code extension marketplace: https://marketplace.visualstudio.com/items?itemName=frigga.code0

| # | Prompt to enter into Code0 | Independent verification | Code0 output / change / outcome |
| --- | --- | --- | --- |
| 1 | Explain the architecture of my Pennywise MERN expense tracker. Describe how React, Express.js, Node.js and MongoDB work together when a user adds an expense. Identify the relevant files. | Source review separate from Code0: inspected the actual React form, Axios instance, Vite proxy, Express app/router, Zod schema, Mongoose model and MongoDB bootstrap. | **Code0 used (20 Dec 2026).** Its response described the complete create-expense flow and identified the files. The explanation was substantially correct, with clarifications below. No code change was needed. |
| 2 | Review my Pennywise backend API validation and error handling. Check invalid amounts, impossible dates, empty updates, invalid IDs and whether updating only the amount preserves the existing note. Identify any bugs and suggest improvements. | Separately compared the current GitHub validation, route, middleware and regression-test files; confirmed the latest available CI run passed. | **Code0 used (20 Dec 2026).** It detected date-coercion and body-size gaps in an older local snapshot and suggested more detailed Mongoose errors. Current GitHub code already resolves the critical issues. Generic database errors retained as a defensive choice. |
| 3 | Review create, edit, delete, search, category filters and month navigation. Explain how overlapping API requests and moving an expense to a different month are handled. | Run the application against MongoDB and exercise each workflow. Confirm that data remains after restart. | Pending real use. |
| 4 | Suggest one small accessibility or maintainability improvement in App.jsx. Explain why it helps and how to test it. | Apply or reject the suggestion with a reason. Run `npm run build` and try the affected feature. | Pending real use. |

For each activity, capture a screenshot of the Code0 conversation if convenient and write:
- Date and actual prompt.
- What Code0 actually explained or changed.
- What I independently inspected, tested or corrected.
- Result (include command output or screenshot where useful).

Do not enter credentials or a MongoDB URI containing passwords into Code0. Never fabricate Code0 outputs. Update the README after completing the activities.

## Activity 1 — architecture and data-flow review (20 December 2026)

**Actual Code0 assistance:** Code0 inspected repository files and explained the create-expense flow: React form submission → Axios POST to `/api/expenses` → Vite proxy → Express JSON middleware and route → Zod validation → Mongoose `Expense.create(req.validatedBody)` → MongoDB persistence → HTTP 201 and React refresh. It also identified `App.jsx`, `vite.config.js`, `app.js`, `routes/expenses.js`, `validation/expense.js`, `models/Expense.js` and `index.js`.

**Separate source verification (ChatGPT review, not Code0 or a claimed owner test):** The current GitHub source confirms the overall flow and 201 response. The frontend uses the configured Axios instance `api.post(API, payload)`, rather than a direct `axios.post` call. The app is a Vite React SPA, not a Create React App project. Zod verifies the calendar-date format and transforms it to a UTC Date; the Mongoose schema stores a Date. After saving, the UI refreshes that month or switches to the expense's actual month. The verified GitHub Actions integration test also covers expense persistence. The architecture explanation was accepted with these clarifications; no code modification was necessary.

## Activity 2 — API validation and error handling (20 December 2026)

**Actual Code0 assistance:** Code0 read the backend files and inspected Git history. It identified the risk of coercing impossible calendar dates (e.g. 2026-02-30) and null dates, noted that MongoDB validation errors returned generic messages, and recommended an HTTP 413 response for oversized JSON requests. It also discussed invalid identifiers, empty updates and preserving the existing note on partial updates.

**Separate verification (ChatGPT review, not a claimed owner test):** The response referred to an older local implementation using `z.coerce.date()`, `z.coerce.number()` and `mongoose.isValidObjectId()`. The current GitHub implementation instead requires a YYYY-MM-DD string and compares it with the parsed UTC date before conversion, uses a strict finite numeric amount, uses `isObjectIdOrHexString`, preserves omitted update fields, and handles the correct Express error type `entity.too.large` with status 413. The existing regression tests explicitly cover invalid date inputs, invalid amounts, note preservation, empty updates, malformed identifiers and oversized requests. The [latest verified CI run](https://github.com/sripriya4539-byte/ai-project/actions/runs/50590325948) passed. Code0's proposed date snippets were not copied because they validated only the already-normalized Date or checked for null after coercion; the current original-string comparison is stronger. Mongoose fallback errors remain intentionally generic to avoid exposing internal exception detail, while Zod sends field-level details for ordinary invalid API input. No additional code change was necessary. The owner should open the latest GitHub version locally before the next activity.
