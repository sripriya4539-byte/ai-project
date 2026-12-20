# Pennywise

A calm, practical personal-expense tracker for seeing where your money goes without turning budgeting into a chore. Add, edit, search, filter and remove expenses; browse any month; and review category totals against a simple monthly spending guide.

## Features

- Responsive overview with monthly spending, budget progress and top category.
- Full expense CRUD with title, amount, date, category and optional note.
- Month navigation, quick search and category filtering.
- Category breakdown and helpful budget-state messaging.
- Express API with input validation, clear error responses and a health endpoint.
- MongoDB persistence through Mongoose.
- API tests covering validation, query filters and CRUD response behavior.

## Technology and architecture

- **MongoDB / Mongoose** — persistent expense records and schema constraints.
- **Express.js / Node.js** — REST API, validation and error middleware.
- **React / Vite** — responsive single-page client.
- **Zod, Axios, Node.js test runner, Supertest** — validation, API client and tests.

The repository is a small npm-workspaces monorepo. The browser client talks to `/api/expenses`; Vite proxies `/api` to the Express service in development. Express connects to the configured MongoDB database at startup.

```text
client/  React + Vite UI
server/  Express API, Mongoose model, validation, tests
```

## Requirements

- Node.js 20 or newer and npm.
- MongoDB running locally, or a MongoDB Atlas connection string.

## Setup

1. Install dependencies from the repository root with `npm install`.
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` to your MongoDB connection string. The example uses `mongodb://127.0.0.1:27017/pennywise`.
3. Start MongoDB if using a local database.
4. Start both apps with `npm run dev`.
5. Open `http://localhost:5173`. The API listens at `http://localhost:5000`; its health endpoint is `/api/health`.

Production client assets can be built with `npm run build`. The API is started with `npm start` after configuring `server/.env`. Host the Vite build and API separately (or configure a reverse proxy) for deployment.

## API

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/health` | API health check |
| GET | `/api/expenses?month=YYYY-MM&category=Food%20%26%20drink&q=coffee` | List records; filters are optional |
| POST | `/api/expenses` | Create an expense |
| PUT | `/api/expenses/:id` | Update supplied fields |
| DELETE | `/api/expenses/:id` | Delete an expense |

Expense amounts must be greater than zero and at most 1,000,000. Titles are 2–80 characters; notes are up to 240 characters. Categories are selected from the fixed list in the API model. The dashboard currency and budget guide are currently INR and ₹50,000; adjust `money` and `BUDGET` in `client/src/App.jsx` for a different default.

## Testing

Run `npm test` from the root. The API tests exercise validation, filtering and CRUD response behavior with an in-memory model stub; they do not prove an actual MongoDB server connection. For database verification, run the app with a configured MongoDB instance and exercise the workflows in the browser. Run `npm run build` to validate the production client bundle.

## Demo and screenshots

The project is designed to be demonstrated locally: start it using the steps above, add a few expenses in different categories, then try month navigation, search, category filtering, edit and delete. Capture a screenshot of the overview and include it here before publishing (for example, `docs/screenshot.png`). No hosted demo or screenshot is included yet.

## Code0 development experience

The Code0 VS Code extension was installed for this project. The current coding session cannot invoke or verify Code0's in-editor actions, so the activity record below is intentionally a **completion checklist**, not a claim that Code0 already performed these tasks. Before submission, open this repository in VS Code, use Code0 for the listed activities, record its concrete output, independently verify each result, and update [`CODE0_ACTIVITY_LOG.md`](CODE0_ACTIVITY_LOG.md). Do not report unperformed activities as completed.

## Known limitations

- This starter has no user accounts or authentication; it is intended for a single local user and should not be exposed publicly with real personal financial data.
- Currency and budget are configured in the frontend rather than user settings.
- No recurring expenses, exports, multi-currency conversion or hosted deployment are included.
- A public GitHub repository and live demo still need to be created by the project owner.
