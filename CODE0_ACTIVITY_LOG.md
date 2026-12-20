# Code0 activity record — completion required

Code0 has been installed in VS Code. This log is a template because its in-editor interactions were not available to the implementation agent. Complete the entries only after performing the activities in Code0; include a brief prompt/output summary and the independent check you ran. Never state that a task was Code0-assisted unless it was.

| # | Activity to perform with Code0 | Code0 output / help received | Independent verification and outcome |
| --- | --- | --- | --- |
| 1 | Ask Code0 to explain the data flow from the React expense form through Express validation to MongoDB persistence. | **Complete after using Code0.** | Compare its explanation with `client/src/App.jsx`, `server/src/routes/expenses.js`, `server/src/validation/expense.js` and `server/src/models/Expense.js`; correct any inaccuracies. |
| 2 | Ask Code0 to review API validation and error handling, especially invalid amounts, dates and IDs. | **Complete after using Code0.** | Run `npm test`; inspect each response status/body in `server/src/tests/expenses.test.js`. Record any additional manual checks. |
| 3 | Ask Code0 to review the dashboard's create, edit, delete, month and filter workflows for edge cases. | **Complete after using Code0.** | Exercise each flow in the browser against MongoDB; verify changed records in the UI and database. |
| 4 | Ask Code0 to identify a maintainability or accessibility improvement in the React UI, then apply or reject the suggestion with a reason. | **Complete after using Code0.** | Run `npm run build` and inspect the changed behavior at desktop and mobile widths. Record the final decision. |

When complete, replace the placeholders above with actual observations. Include dates or concise notes if useful. This record is intended to document real Code0 use, not planned use.
