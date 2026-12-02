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

| Variable      | Purpose                                                                           |
| ------------- | --------------------------------------------------------------------------------- |
| `MONGODB_URI` | Required MongoDB connection string, with an optional database name                |
| `PORT`        | Local HTTP port, defaults to `3000`                                               |
| `CORS_ORIGIN` | Optional extra browser origin. `localhost:5173` and `127.0.0.1:5173` work locally |
| `NODE_ENV`    | Express runtime mode. The example uses `development`                              |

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

The example sets `VITE_API_URL=http://127.0.0.1:3000/api/v1`. Update it if the backend runs on a different port. Local Vite works at `http://localhost:5173` and `http://127.0.0.1:5173`. Restart Vite after changing its environment file. Vite includes `VITE_*` values in the client bundle. Keep local Atlas credentials in `backend/.env`. [Frontend integration contract](API_DOCUMENTATION.md#frontend-integration) · [Vite environment variables](https://vite.dev/guide/env-and-mode)

### Frontend structure and routes

If the Vault reports a connection error while both servers are running, check that the backend port matches `VITE_API_URL`. If you serve Vite from another origin, set `CORS_ORIGIN` to that exact origin.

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

## Deploy manually on Vercel Hobby

Use your personal Vercel Hobby scope for this non-commercial classroom demo and keep the existing MongoDB Atlas Free (M0) cluster. The deployed app is public and has no sign-in. Use fictional letters and reflections only. Anyone can call the public API and access or change data where the letter lifecycle permits it. [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)

### 1. Set up the demonstration database in Atlas

1. Open the Atlas project that contains your existing **Free (M0)** cluster. Under **Security → Database & Network Access → Database Users**, choose **Add New Database User**. Choose **Password**, use a dedicated username such as `dear_tomorrow_demo_app`, and generate a strong unique password.
2. Under **Specific Privileges**, grant `readWrite` on `dear_tomorrow_demo` and leave the collection field blank. Remove any default project-wide role. Enable **Restrict Access to Specific Clusters** and select the existing M0 cluster, then save the user. The first database request creates the collections and the unique reflection index. [Atlas database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/)
3. Under **Security → Database & Network Access → IP Access List**, choose **Add IP Address**. For a direct connection from Vercel Hobby, add `0.0.0.0/0` because Hobby deployments have dynamic outbound IPs. This allows network connections from any IPv4 address to the Atlas project. Check the existing database users in that project for strong credentials before opening the list. [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/) · [Vercel Static IP availability](https://vercel.com/docs/networking/static-ips)
4. On the M0 cluster, choose **Connect → Drivers → Node.js** and copy the `mongodb+srv://` connection string. Substitute the demo username and URL-encoded password, put `/dear_tomorrow_demo` after the cluster hostname, and include `authSource=admin` in the query options. Keep the URI for the backend project only. The example below uses placeholders. [Atlas with Vercel](https://www.mongodb.com/docs/atlas/reference/partner-integrations/vercel/)

   ```text
   mongodb+srv://<demo-user>:<encoded-password>@<cluster-host>/dear_tomorrow_demo?retryWrites=true&w=majority&authSource=admin
   ```

### 2. Create the backend Vercel project

1. Push the prepared `main` branch to the Dear Tomorrow repository in your personal GitHub account. In your personal Hobby scope on Vercel, choose **Add New → Project** and import that repository. Choose a project name such as `dear-tomorrow-api`. [Vercel Git limits](https://vercel.com/docs/limits)
2. Edit **Root Directory** and select `backend`. Use the detected **Express** preset, leave **Build Command** and **Output Directory** at their defaults, and set the **Install Command** override to `npm ci`. Keep the default Node.js version in **Settings → Build and Deployment**, currently **26.x**. The package requires Node.js 24 or newer. [Vercel monorepo setup](https://vercel.com/docs/monorepos) · [Express on Vercel](https://vercel.com/docs/frameworks/backend/express) · [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
3. Add `MONGODB_URI` to the backend project's **Production** environment variables as a **Secret**, using the demo URI. Leave `PORT` and `NODE_ENV` to Vercel. You will set `CORS_ORIGIN` once you have the frontend's production domain. [Vercel environment variables](https://vercel.com/docs/environment-variables/rotating-secrets) · [Secret and Config types](https://vercel.com/changelog/environment-variables-now-use-config-and-secret-types)
4. Click **Deploy**. Copy the stable production URL from **Settings → Domains** once the project is ready. Open `https://<backend-domain>/api/v1/letters` and check for a JSON success response with `data: []` on a fresh database. The backend root `/` returns a JSON `404`.

### 3. Create the frontend Vercel project

1. Choose **Add New → Project** in the same Hobby scope and import the same GitHub repository again. Choose a different project name, such as `dear-tomorrow`.
2. Set **Root Directory** to `frontend`. Use the **Vite** preset, **Install Command** `npm ci`, **Build Command** `npm run build`, **Output Directory** `dist`, and the default **Node.js 26.x**. The Vite defaults already supply the build command and output directory. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
3. Add the **Production** environment variable `VITE_API_URL` as **Config**, with value `https://<backend-domain>/api/v1` using the backend's actual production domain.
4. Click **Deploy** and copy the frontend's stable production URL from **Settings → Domains**.

### 4. Connect and verify the production projects

1. In the backend project, go to **Settings → Environment Variables**. Add `CORS_ORIGIN` as **Production** **Config** with the frontend's exact origin, such as `https://dear-tomorrow.vercel.app`. Exclude any path and trailing slash. Under **Deployments**, redeploy the latest production backend deployment to apply the variable. Each change to either project's environment variables takes effect on its next deployment. [Vercel environment variable settings](https://vercel.com/docs/environment-variables/managing-environment-variables)
2. Open the production frontend. If either project prompts for Vercel sign-in on its production domain, set **Settings → Deployment Protection** to **Standard Protection** so production domains are public. Load and refresh `/compose`, `/vault`, and both `/letters/<id>` and `/letters/<id>/edit` after creating a fictional draft. The frontend's `vercel.json` serves `index.html` for direct navigation, then React Router selects the page. [Vercel Standard Protection](https://vercel.com/docs/deployment-protection#standard-protection)
3. Seal the draft with a short future unlock time. Verify the message is hidden and editing and reflections are unavailable before unlock. After unlock, open the letter and save a reflection. In browser DevTools, check a list or detail response for `X-Server-Time` and `Access-Control-Expose-Headers: X-Server-Time`.

### How the backend starts on Vercel

Vercel loads the default Express export from `backend/src/app.js`. The first letter request opens a small MongoDB connection pool and waits for the collections and reflection index. Requests in the same running function instance share that work and reuse the pool. CORS preflight requests and unmatched routes can respond without MongoDB. A startup failure returns `503`, and a later request can try connecting again. The frontend keeps its loading state during a slow request and offers a retry on read failures. Requests time out after 15 seconds, and the API client sends each write once. Local `npm run dev` and `npm start` still wait for MongoDB before opening the HTTP port.
