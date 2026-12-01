# Decisions

## Phase 6

- Reuse one CSS envelope for home, vault and letter details. The colour and status props select appearance without changing the letter data.
- Let the server authorize the letter and let Open Letter control its presentation. The page reveals the readable letter immediately, with a brief CSS transition for users who allow motion.

## Phase 4

| Decision                                          | Alternatives considered                                     | Why it was chosen                                                                        | Viva talking point                                                           |
| ------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Use CSS Modules and global CSS variables          | Tailwind from the reusable architecture example             | The Phase 4 brief calls for introductory CSS Modules and a lightweight visual foundation | The shared tokens control theme values while module styles stay local        |
| Use Vite on port 5173 for development and preview | Serve the React app from Express or use distinct Vite ports | Both modes can use the existing Express CORS origin                                      | Vite serves the interface on 5173 and Express serves JSON on 3000            |
| Keep Fetch requests in one service                | Fetching independently in route components                  | The response envelope, server time and API errors can be handled consistently            | React components own rendering and request state while the service owns HTTP |

## Phase 3

| Decision                                       | Alternatives considered                  | Why it was chosen                                                                   | Viva talking point                                                          |
| ---------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Recheck the deadline in the sealing write      | Checking only in Express before dispatch | A delayed database write can arrive after the requested unlock time                 | The atomic predicate protects the validated version and the cutoff together |
| Run the HTTP suite on disposable local MongoDB | Reusing Atlas or mocking persistence     | The suite exercises real query predicates, indexes and races with isolated fixtures | Production credentials are unnecessary for running the integration suite    |

## Phases 1 and 2

| Decision                                        | Alternatives considered                                               | Why it was chosen                                                                                                                     | Viva talking point                                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Use MongoDB Atlas and Mongoose                  | SQLite or a self-managed MongoDB server                               | Atlas is the selected deployment and Mongoose provides schemas and indexes for the Express API                                        | The same connection code works against a temporary local MongoDB by changing the URI                   |
| Derive letter status from two timestamps        | Persisting status or scheduling unlock jobs                           | A request can determine the current status from server time without a background update                                               | A letter becomes unlocked when `unlockAt` equals the current server time                               |
| Store reflections in a separate collection      | Embedding editable reflection content in the letter document          | An independent document keeps reflection edits separate from the sealed letter, and a unique index enforces one reflection per letter | Waiting for index creation makes the constraint available from the first request                       |
| Keep the demonstration local and single-user    | Adding app accounts now                                               | The phase focuses on the letter lifecycle and the course's React fundamentals                                                         | Atlas database credentials authenticate the backend to MongoDB. The API has no end-user authentication |
| Version the API                                 | A single unversioned API                                              | `/api/v1` follows the repository convention                                                                                           | A future version can change the contract while existing clients keep using `/api/v1`                   |
| Mount the Phase 2 endpoints under both prefixes | Updating all callers to use one prefix                                | The brief uses `/api/letters` and the repository uses `/api/v1/letters`                                                               | One router implements both paths, with the versioned path documented for React                         |
| Match the validated draft version when sealing  | Relying on a read followed by an unconditional update                 | A concurrent draft edit can invalidate fields that already passed validation                                                          | Each edit increments the version, allowing the sealing query to reject stale validation                |
| Project private fields only when readable       | Loading full documents and removing private fields before sending     | A MongoDB filter can check access in the same operation that selects message and mood                                                 | The serializer also omits both fields from sealed detail                                               |
| Return server time in a response header         | Adding a dedicated clock endpoint or changing the response data shape | React can anchor its countdown to the time used for the status in the same response                                                   | The model derives status without background jobs                                                       |
| Define a small envelope palette and text limits | Accepting arbitrary colours and unbounded text                        | The API and schema can validate the same values that the React form offers                                                            | The palette retains `sage` from the foundation and adds `cream`, `blush`, `sky`, and `lavender`        |

## Phase 5

- Compose and Edit Draft use one controlled letter form. Saving first gives sealing a stable draft ID and lets the user correct a failed seal.
- The countdown advances the last server timestamp using elapsed browser time. The API response controls when the page can render the original message.
