# Dear Tomorrow

Dear Tomorrow is a digital time capsule for letters to your future self. Save a draft, seal it for a future date, and add a separate reflection after it unlocks. Letters stay in the app.

The backend uses Node.js, Express, Mongoose, and MongoDB Atlas. It supports draft creation, editing, and deletion, plus sealing, timed reading, and reflections. The frontend uses React, Vite, React Router, CSS Modules, and native Fetch. [API reference](API_DOCUMENTATION.md)

## Run the backend

Use Node.js 24 or newer. In Atlas, create a database user with read/write access to the `dear_tomorrow` database and add the backend machine's IP address to the project's Atlas IP access list. [Atlas IP access list guide](https://www.mongodb.com/docs/atlas/security/ip-access-list/)

```sh
cd backend
npm ci
```

For a new setup, copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` to the Atlas connection string. The backend uses `dear_tomorrow` when the URI omits a database name. Keep the real URI in the ignored `.env` file.

| Variable      | Purpose                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| `MONGODB_URI` | Required Atlas connection string, with an optional database name            |
| `PORT`        | HTTP port, defaults to `3000`                                               |
| `CORS_ORIGIN` | Browser origin allowed to call the API, defaults to `http://localhost:5173` |
| `NODE_ENV`    | Express runtime mode. The example uses `development`                        |

```sh
npm start
```

Startup waits for MongoDB, the two collections, and the unique reflection index before logging the listening address. Use `npm run dev` for automatic reloads. In a second terminal, request the vault summaries with `curl http://127.0.0.1:3000/api/v1/letters`. Adjust the URL if you set a different port.

## Test the backend

From `backend/`, run `npm test`. The model, validation, and letter status tests run without database credentials. Run `npm run test:integration` with MongoDB Community Server's `mongod` on your PATH, or set `MONGOD_BINARY` to its executable path. The suite starts a local MongoDB process on a temporary port, uses a fresh data directory, and cleans it up after the run. It supplies its own local connection string to the backend.

## Backend architecture

Express routes delegate to controllers for validation and services for lifecycle rules. Mongoose stores letters and reflections in separate collections. A letter's status comes from its seal and unlock timestamps. Each reflection references its letter through a unique index. [Request flows](FLOW.md)

## React integration

Keep the backend running in one terminal. From the repository root, open a second terminal and run the frontend.

```sh
cd frontend
npm run dev
```

On a fresh checkout, run `npm install` in `frontend/` and copy `.env.example` to `.env` before the first run. On Windows PowerShell, use `Copy-Item .env.example .env`.

**Vite opens `http://localhost:5173` in your default browser.** Port 3000 serves Express. Its root path returns a JSON `404`. The vault API is at `http://127.0.0.1:3000/api/v1/letters`.

The example sets `VITE_API_URL=http://127.0.0.1:3000/api/v1`. Update it if the backend runs on a different port. The backend's `CORS_ORIGIN` must match the browser origin exactly, so use `http://localhost:5173` with the default backend settings. Restart Vite after changing its environment file. Vite includes `VITE_*` values in the client bundle. Keep Atlas credentials in `backend/.env`. [Frontend integration contract](API_DOCUMENTATION.md#frontend-integration) · [Vite environment variables](https://vite.dev/guide/env-and-mode)

### Frontend structure and routes

If the Vault reports a connection error while both servers are running, check that the backend port matches `VITE_API_URL` and that `CORS_ORIGIN` matches the browser's exact origin. For local development, an explicit `CORS_ORIGIN=*` also allows browser requests.

`frontend/src` contains `main.jsx` and `App.jsx` for React and routing, reusable layout and states in `components/`, route screens in `pages/`, request state in `hooks/`, the eight Fetch functions in `services/api.js`, and shared options and date formatting in `constants/` and `utils/`.

| Route               | Current behavior                                                            |
| ------------------- | --------------------------------------------------------------------------- |
| `/`                 | Introduces the app and links to Compose and the Vault                       |
| `/compose`          | Write a letter, save an incomplete draft, or confirm sealing                |
| `/vault`            | Browse summaries with status counts, search, filters, and sorting           |
| `/letters/:id`      | Manage a draft, check the countdown, or read an unlocked letter and reflect |
| `/letters/:id/edit` | Update a draft or save and seal it using the shared form                    |
| `*`                 | Shows the app's Not Found page                                              |

Choose an unlock date and time in your local timezone. Drafts can have incomplete fields and past dates. Sealing requires complete fields and a future date. If draft creation succeeds and sealing fails, the form retains the saved draft ID for retry. If creation has an uncertain outcome, check the vault before submitting again.

The countdown uses the backend's `X-Server-Time` and browser elapsed time. At zero it checks the backend, retries briefly if the letter is still sealed, and offers a manual retry if needed. The original message and reflection are displayed separately after the backend confirms the unlock.

Dear Tomorrow uses an editorial stationery layout, with paper writing and reading surfaces and envelope artwork in the five supported colours. Once the server returns an unlocked letter, select **Open Letter** to reveal it. The opening transition respects the device's reduced-motion setting. Writing prompts remain a later enhancement.

From `frontend/`, run `npm test` for API client, form validation, date conversion, filtering, and countdown tests, `npm run lint` for linting, and `npm run build` to produce `dist/`. Stop the frontend dev server before running `npm run preview`. Preview uses the same `http://localhost:5173` origin so the default backend CORS rule applies.

The API binds to `127.0.0.1` and is intended for a single-user classroom demonstration. It has no application authentication and is unsuitable for publicly hosting private letters from multiple users.
