# Backend flow

## Startup

```text
src/index.js
  dotenv/config loads backend/.env when npm starts in backend/
  startServer validates PORT and calls connectDatabase
    src/db/index.js connects Mongoose using MONGODB_URI
    Letter.init and Reflection.init wait for collections and indexes
  startServer listens on 127.0.0.1
```

If the database or listener fails during startup, the process reports the failure and exits with a nonzero status.

On Vercel, the function loads the default Express export from `src/app.js`. The first matching letter request waits for `connectDatabase` before reaching its controller. Concurrent requests share the same initialization and connection pool within the function instance. If initialization fails, the API returns `503` and a later request can retry the connection.

## Draft operations and the vault

```text
src/app.js sets Cache-Control, checks the content type, and parses JSON
  src/routes/letter.routes.js dispatches the letter request
    requireDatabase waits for MongoDB and the reflection index
    src/controllers/letter.controller.js validates the inputs
      src/services/letter.service.js queries the Letter model
        Edits and deletes match only a draft at the time of the database write
        List reads project summary fields and sort by creation time
      src/utils/letter.utils.js serializes the result
    The controller responds with ApiResponse
```

## Reading and sealing a letter

```text
src/controllers/letter.controller.js validates the letter ID
  src/services/letter.service.js handles the operation
    getLetter queries for message and mood with the same filter that checks access
      If that query is empty, a metadata-only query finds a sealed letter
    sealDraft loads a draft and validates the complete document
      The write checks the draft state, validated version, and live MongoDB time
    src/utils/letter.utils.js derives the response status from server time
  The controller sends X-Server-Time and the serialized response
```

## Reflections

```text
src/routes/letter.routes.js dispatches GET or PUT on /:id/reflection
  src/controllers/reflection.controller.js validates the ID and PUT body
    src/services/reflection.service.js reads the parent letter's timestamps
      getLetterStatus checks eligibility against server time
      Reflection.findOne reads or Reflection.findOneAndUpdate upserts the reflection
      A competing insert that hits the unique index retries as an update
    The controller returns the reflection or the empty success response
```

Errors from all three flows pass through `src/middlewares/error.middleware.js`, which formats them as JSON.

## Frontend vault and details

```text
frontend/src/main.jsx starts React and BrowserRouter
  App.jsx matches the route and renders it inside AppLayout
    VaultPage or LetterDetailsPage calls useApiResource
      services/api.js sends a Fetch request using VITE_API_URL
      The hook cancels outdated requests and stores the result or error
    The page renders loading, empty, error or letter content using the response
```

## Frontend draft and reflection writes

```text
ComposePage renders LetterForm, or EditDraftPage loads a draft first
  LetterForm validates fields and confirms sealing with ConfirmDialog
    api.js creates or updates the draft
    When sealing, the form saves the draft ID before requesting the seal
    Success navigates to Letter Details with a notice
    Failure keeps inputs and any known draft ID

LetterDetailsPage shows Countdown while the letter is sealed
  Countdown advances the server timestamp using elapsed time
  At zero it requests details and passes an unlocked response to the page
  The unlocked page offers Open Letter and reveals the reading surface on selection
  ReflectionPanel then loads or edits the reflection separately
```
