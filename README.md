# Pennywise — Personal Expense Tracker

Pennywise is a small full-stack MERN application that helps a person track daily expenses, understand monthly spending and compare it with a fixed ₹50,000 monthly budget guide. It solves the problem of informal or scattered expense records by keeping a searchable transaction history in one place.

## Features

- Responsive dashboard with monthly total, budget usage and highest spending category.
- Add, view, edit and delete expenses (CRUD).
- Month-by-month navigation, transaction search and category filtering.
- Category-wise totals and spending breakdown.
- Currency amounts displayed to two decimal places.
- MongoDB persistence through Mongoose; validated REST APIs and helpful error messages.
- Automated API tests, a separate MongoDB integration test and a GitHub Actions CI workflow.

## Technology and architecture

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, Axios, CSS, Lucide icons |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Validation | Zod |
| Testing | Node.js test runner, Supertest |
| Automation | GitHub Actions |

```mermaid
flowchart LR
  UI[React dashboard] -->|Axios HTTP requests| API[Express REST API]
  API --> V[Zod request validation]
  V --> M[Mongoose expense model]
  M --> DB[(MongoDB)]
  DB --> M
  M --> API
  API --> UI
```

```text
client/
  src/App.jsx              Dashboard, form, API requests
  src/styles.css           Responsive interface
  vite.config.js           Dev proxy to Express
server/
  src/index.js             MongoDB connection and server startup
  src/app.js               Express app and error middleware
  src/models/Expense.js    Mongoose schema and index
  src/routes/expenses.js   Expense CRUD and query routes
  src/validation/expense.js Request schemas
  src/tests/               Stub-backed API regression tests
  src/integration/         Real MongoDB integration test
docs/                      UI screenshots and test report
.github/workflows/ci.yml   Continuous integration
CODE0_ACTIVITY_LOG.md      Required Code0 development record
```

**User workflow:** select a month, add an expense with title, amount, date and category, review totals, search/filter the entries, edit or delete an entry as needed. The browser sends requests to Express; Express validates input and uses Mongoose to store or retrieve data from MongoDB.

## Setup and running

### Prerequisites

- Node.js 20.19+ or 22.12+ (Node.js 22 LTS is recommended) and npm.
- MongoDB Community Server running locally, or a MongoDB Atlas connection string.
- VS Code and Git for development; Code0 for assessment activities.

### Installation (Windows Command Prompt)

Clone the repository or extract the ZIP and open the project root in VS Code.

```bash
git clone https://github.com/sripriya4539-byte/ai-project.git
cd ai-project
npm ci
```

In Windows Command Prompt, copy the example environment file:

```cmd
copy server\.env.example server\.env
```

In PowerShell, use:

```powershell
Copy-Item server/.env.example server/.env
```

For macOS/Linux, use `cp server/.env.example server/.env`.

Set the environment file values:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/pennywise
CLIENT_ORIGIN=http://localhost:5173
```

When using MongoDB Atlas, replace the local URI with the connection string for your own database. Do not commit the real `.env` file. If using local MongoDB, start its service before running the app (on Windows, check with `sc query MongoDB`; if installed as a service, start it from an administrator terminal with `net start MongoDB`).

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend health endpoint: http://localhost:5000/api/health — the JSON should report database `connected`.

Vite uses a development proxy for `/api`. For separately hosted frontend and backend, configure `VITE_API_URL` in a private client environment file and `CLIENT_ORIGIN` in the server environment. The application has no authentication and is intended for local, single-user demonstration.

Build the frontend with `npm run build`. Start the backend with `npm start` after configuring the database.

## API reference

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API and database connection |
| GET | `/api/expenses?month=YYYY-MM&category=Transport&q=bus` | List and optionally filter expenses |
| POST | `/api/expenses` | Create an expense |
| PUT | `/api/expenses/:id` | Update supplied fields |
| DELETE | `/api/expenses/:id` | Delete an expense |

Example create request:

```json
{
  "title": "Bus ticket",
  "amount": 50.25,
  "category": "Transport",
  "date": "2026-12-20",
  "note": "Daily commute"
}
```

Accepted amounts are JSON numbers from 0.01 to 1,000,000 with at most two decimal places. The server accepts valid calendar dates in `YYYY-MM-DD` format and stores them at midnight UTC. It returns appropriate HTTP status codes: 201 created, 200 success, 204 deleted, 400 invalid input, 404 not found, 413 oversized request, or 500 unexpected error.

## Testing and debugging

```bash
npm test
npm run build
```

The API regression suite uses a controlled in-memory model stub. The separate integration test checks actual MongoDB persistence and CRUD, including reconnecting to the database. To run it locally, start MongoDB and set a test connection:

**Command Prompt:**

```cmd
set MONGODB_TEST_URI=mongodb://127.0.0.1:27017
npm run test:integration
```

**PowerShell:**

```powershell
$env:MONGODB_TEST_URI="mongodb://127.0.0.1:27017"
npm run test:integration
```

This test creates and removes only a uniquely named temporary database. Use a test MongoDB instance/account that permits temporary databases.

GitHub Actions is configured to run the tests, MongoDB integration and production build on push or pull request. The first [GitHub Actions run](https://github.com/sripriya4539-byte/ai-project/actions/runs/50588926687) completed successfully, including the real MongoDB integration test, all API tests and the production build. The expanded suite now contains 11 API tests; see [latest CI](https://github.com/sripriya4539-byte/ai-project/actions) and the [test report](docs/TEST_REPORT.md).

## Screenshots

The screenshots below were captured from the running React application using synthetic expenses in a controlled Express test fixture. They demonstrate the interface and workflows, not a verified MongoDB connection.

### Dashboard

![Desktop expense dashboard with synthetic entries](docs/dashboard-demo.png)

### Add expense

![Expense form with example values](docs/add-expense-demo.png)

### Mobile

![Responsive mobile dashboard with synthetic entries](docs/mobile-demo.png)

## Code0 development experience

The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was used for **three actual review activities**, meeting the assessment's requested 3–5 tasks. The project owner supplied the actual Code0 responses. Each was compared separately with the current GitHub code and test results; summaries and the decisions are in [CODE0_ACTIVITY_LOG.md](CODE0_ACTIVITY_LOG.md).

| Activity | Code0 assistance | Verification and outcome |
| --- | --- | --- |
| Architecture and create-expense flow | Explained React, Axios, Vite, Express, Zod, Mongoose and MongoDB, including relevant files. | Checked the actual source and corrected small inaccuracies about Axios and Vite. No implementation change needed. |
| API validation and error handling | Reviewed amounts, dates, partial updates and HTTP errors. | Identified older-snapshot findings; verified the strict schemas, note-preservation tests and the 413 response already in the latest source. |
| Application workflow and test coverage | Reviewed create/edit/delete/search/filter/month workflows and suggested calendar boundary and partial-update tests. | Rejected incorrect recommendations to disable validators. Added month-boundary and field-preservation assertions and expanded real MongoDB integration to verify moving an expense to a different month. Local API tests: 11/11 passed; build passed. |

Independent source reviews and test execution described here were performed separately from Code0 with ChatGPT assistance. The owner should review them personally before submission. Code0 outputs were not treated as automatically correct.

## Known limitations

- A local, single-user application; no login, cloud deployment or user isolation.
- Fixed INR currency and monthly budget guide.
- No recurring expenses, exports or multi-currency support.
- API regression and browser checks used a test fixture; a separate real MongoDB integration test passed in GitHub Actions.
