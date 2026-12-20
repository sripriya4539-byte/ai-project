# Code0 activity log

**Completion status: PENDING actual Code0 use.** This is a record template, not evidence that the extension has already performed these tasks. Fill in the actual response, independent verification and final outcome for each activity in VS Code.

Install or open Code0 from the official VS Code extension marketplace: https://marketplace.visualstudio.com/items?itemName=frigga.code0

| # | Prompt to enter into Code0 | Independent verification | Code0 output / change / outcome |
| --- | --- | --- | --- |
| 1 | Explain the full data flow when I create an expense, from the React form through Axios, Express validation, Mongoose and MongoDB. Identify the exact files and methods. | Compare against App.jsx, expenses.js, expense.js and Expense.js; explain the flow in your own words. | Pending real use. |
| 2 | Review the expense validation and error middleware. Check impossible dates, boolean or null amounts, empty updates and whether an amount-only update preserves the existing note. Suggest one improvement if needed. | Run `npm test`, read the test output and review any suggested change. | Pending real use. |
| 3 | Review create, edit, delete, search, category filters and month navigation. Explain how overlapping API requests and moving an expense to a different month are handled. | Run the application against MongoDB and exercise each workflow. Confirm that data remains after restart. | Pending real use. |
| 4 | Suggest one small accessibility or maintainability improvement in App.jsx. Explain why it helps and how to test it. | Apply or reject the suggestion with a reason. Run `npm run build` and try the affected feature. | Pending real use. |

For each activity, capture a screenshot of the Code0 conversation if convenient and write:
- Date and actual prompt.
- What Code0 actually explained or changed.
- What I independently inspected, tested or corrected.
- Result (include command output or screenshot where useful).

Do not enter credentials or a MongoDB URI containing passwords into Code0. Never fabricate Code0 outputs. Update the README after completing the activities.
