# Dear Tomorrow API

The React frontend should use `/api/v1/letters`. The same routes are available under `/api/letters` as specified in the Phase 2 brief. The deployed API is a public classroom demonstration for fictional data without application authentication.

| Method | Versioned path                   | Success    | Purpose                                |
| ------ | -------------------------------- | ---------- | -------------------------------------- |
| POST   | `/api/v1/letters`                | 201        | Create a draft                         |
| GET    | `/api/v1/letters`                | 200        | List letter summaries                  |
| GET    | `/api/v1/letters/:id`            | 200        | Read a letter with status-based access |
| PATCH  | `/api/v1/letters/:id`            | 200        | Update a draft                         |
| DELETE | `/api/v1/letters/:id`            | 200        | Delete a draft                         |
| PATCH  | `/api/v1/letters/:id/seal`       | 200        | Seal a draft                           |
| GET    | `/api/v1/letters/:id/reflection` | 200        | Read a reflection                      |
| PUT    | `/api/v1/letters/:id/reflection` | 201 or 200 | Create or update a reflection          |

## Response and validation conventions

Success uses `{ statusCode, data, message, success: true }`. Errors use the following shape, with field details when applicable.

```json
{
  "statusCode": 422,
  "data": null,
  "message": "Check the supplied fields.",
  "errors": [
    { "field": "unlockAt", "message": "Choose an unlock time in the future." }
  ],
  "success": false
}
```

- `400` means malformed JSON, a malformed URL, or an invalid letter ID. Letter IDs must be 24 hexadecimal characters.
- `404` means the route or letter does not exist.
- `409` means the operation conflicts with the letter's current state or the draft changed during sealing.
- `413` means the request body exceeds the JSON parser's 100 KiB limit.
- `415` means the body uses an unsupported media type, character set, or encoding. Send request bodies as `application/json`.
- `422` means the JSON body or its fields failed validation.
- `500` returns a generic message for unexpected errors.
- `503` means MongoDB initialization failed and the letter handler did not run. A later request can retry the connection.

IDs are strings and timestamps are ISO 8601 UTC strings. Responses use `Cache-Control: no-store` to protect private drafts and reflections from being saved by HTTP caches.

## Status and countdown

A letter is `draft` when `sealedAt` is null, `sealed` while `unlockAt` is later than server time, and `unlocked` at or after `unlockAt`. The server calculates status for each request. MongoDB stores timestamps as `Date` values.

Send `unlockAt` as an ISO timestamp with `Z` or a numeric offset such as `+05:30`. Seconds are optional and fractional seconds can have up to three digits. Date-only strings, timestamps without a timezone, and impossible dates are rejected. A draft may keep a past date until the user selects a future date for sealing.

In React, convert a selected local datetime to UTC with `new Date(localDateTime).toISOString()`. For a date-only field, combine the date with the local time chosen by the UI before converting. For local midnight, use `new Date(selectedDate + "T00:00:00").toISOString()`.

List, detail, and sealing responses include an `X-Server-Time` header with the time used to calculate the returned status. The configured frontend origin can read it. The UI can subtract this timestamp from `unlockAt` when the response arrives, then count down from that duration. Refresh the letter at zero to check the status on the server.

## Frontend integration

Use `VITE_API_URL=http://127.0.0.1:3000/api/v1` locally and append paths such as `/letters`. On Vercel, use `VITE_API_URL=https://<backend-domain>/api/v1` and set the backend's `CORS_ORIGIN` to the exact frontend origin. Local origins on port 5173 are allowed by default. [Deployment setup](README.md#deploy-manually-on-vercel-hobby)

- Send JSON for create, update, and reflection requests. Read successful payloads from `data`.
- For `422`, display the response message and associate entries in `errors` with the matching form fields. For `409`, refetch the letter before retrying a state-dependent action.
- When a request fails to reach the API, keep unsaved inputs and give the user a way to retry. For a write whose outcome is unknown, refetch the vault or letter first to check whether it succeeded.

## Letter endpoints

### POST /api/v1/letters

Creates a draft and returns `201`. Send a JSON object. An empty object creates an incomplete draft. The same field rules apply to draft updates.

| Field           | Rules                                                                   |
| --------------- | ----------------------------------------------------------------------- |
| `title`         | Text up to 120 characters after trimming                                |
| `message`       | Text up to 20,000 characters with its formatting preserved              |
| `category`      | `personal`, `goals`, `memories`, `predictions`, `gratitude`, or `other` |
| `mood`          | `happy`, `hopeful`, `excited`, `anxious`, `sad`, `calm`, or `uncertain` |
| `envelopeColor` | `cream`, `blush`, `sage`, `sky`, or `lavender`                          |
| `unlockAt`      | ISO timestamp with a timezone                                           |

All six fields are optional and accept `null` in drafts. Use `null` to clear a value. Unknown and server-managed fields return `422`. The API creates the ID and timestamps and sets `sealedAt` to null.

Example request

```json
{ "title": "Graduation day", "message": "Dear future me…" }
```

Example response

```json
{
  "statusCode": 201,
  "data": {
    "id": "65bc6f8fe6441241346dbe31",
    "title": "Graduation day",
    "message": "Dear future me…",
    "category": null,
    "mood": null,
    "envelopeColor": null,
    "unlockAt": null,
    "sealedAt": null,
    "createdAt": "2030-01-01T12:00:00.000Z",
    "updatedAt": "2030-01-01T12:00:00.000Z",
    "status": "draft"
  },
  "message": "Draft created.",
  "success": true
}
```

### GET /api/v1/letters

Accepts no body. Returns `200` with a summary array, newest first. An empty vault returns `[]`. Summaries omit `message` and `mood` for every status. The React vault can filter and search this array locally.

```json
{
  "statusCode": 200,
  "data": [
    {
      "id": "65bc6f8fe6441241346dbe31",
      "title": "Graduation day",
      "category": "goals",
      "envelopeColor": "sage",
      "unlockAt": "2030-06-01T12:00:00.000Z",
      "sealedAt": "2030-01-01T12:20:00.000Z",
      "createdAt": "2030-01-01T12:00:00.000Z",
      "updatedAt": "2030-01-01T12:20:00.000Z",
      "status": "sealed"
    }
  ],
  "message": "Letters retrieved.",
  "success": true
}
```

### GET /api/v1/letters/:id

Accepts no body. Returns `200` with a letter object. A sealed letter has the summary shape. Draft and unlocked responses also include `message` and `mood`. Returns `400` for an invalid ID and `404` for a missing letter.

Example response after unlocking

```json
{
  "statusCode": 200,
  "data": {
    "id": "65bc6f8fe6441241346dbe31",
    "title": "Graduation day",
    "message": "Dear future me…",
    "category": "goals",
    "mood": "hopeful",
    "envelopeColor": "sage",
    "unlockAt": "2030-06-01T12:00:00.000Z",
    "sealedAt": "2030-01-01T12:20:00.000Z",
    "createdAt": "2030-01-01T12:00:00.000Z",
    "updatedAt": "2030-01-01T12:20:00.000Z",
    "status": "unlocked"
  },
  "message": "Letter retrieved.",
  "success": true
}
```

### PATCH /api/v1/letters/:id

Requires a JSON object with at least one draft field. Omitted fields keep their values. Returns `200` with the updated draft. Returns `400` for an invalid ID, `404` for a missing letter, `409` for a sealed or unlocked letter, and `422` for invalid fields or an empty patch.

Example request

```json
{
  "category": "goals",
  "mood": "hopeful",
  "envelopeColor": "sage",
  "unlockAt": "2030-06-01T12:00:00.000Z"
}
```

Example response

```json
{
  "statusCode": 200,
  "data": {
    "id": "65bc6f8fe6441241346dbe31",
    "title": "Graduation day",
    "message": "Dear future me…",
    "category": "goals",
    "mood": "hopeful",
    "envelopeColor": "sage",
    "unlockAt": "2030-06-01T12:00:00.000Z",
    "sealedAt": null,
    "createdAt": "2030-01-01T12:00:00.000Z",
    "updatedAt": "2030-01-01T12:15:00.000Z",
    "status": "draft"
  },
  "message": "Draft updated.",
  "success": true
}
```

### DELETE /api/v1/letters/:id

Deletes a draft. Send no body or an empty JSON object. Returns `200` with the deleted ID. Returns `400` for an invalid ID, `404` for a missing letter, `409` for a sealed or unlocked letter, and `422` if a request field is provided.

```json
{
  "statusCode": 200,
  "data": { "id": "65bc6f8fe6441241346dbe33" },
  "message": "Draft deleted.",
  "success": true
}
```

### PATCH /api/v1/letters/:id/seal

Send no body or an empty JSON object. Sealing requires a nonblank title and message, a supported category and envelope colour, and an unlock timestamp strictly after server time. Mood is optional. The server sets `sealedAt` and returns `200` with the summary. Compose can seal immediately by creating a draft and then sealing its ID.

Returns `400` for an invalid ID, `404` for a missing letter, `409` if the letter was already sealed or the validated draft changed during sealing, and `422` if validation fails.

```json
{
  "statusCode": 200,
  "data": {
    "id": "65bc6f8fe6441241346dbe31",
    "title": "Graduation day",
    "category": "goals",
    "envelopeColor": "sage",
    "unlockAt": "2030-06-01T12:00:00.000Z",
    "sealedAt": "2030-01-01T12:20:00.000Z",
    "createdAt": "2030-01-01T12:00:00.000Z",
    "updatedAt": "2030-01-01T12:20:00.000Z",
    "status": "sealed"
  },
  "message": "Letter sealed.",
  "success": true
}
```

## Reflection endpoints

Both reflection endpoints require an unlocked letter. They return `400` for an invalid ID, `404` if the letter does not exist, and `409` when the letter is a draft or is still sealed.

### GET /api/v1/letters/:id/reflection

Accepts no body. Returns `200` with the reflection in the same shape as the PUT example. An unlocked letter without a reflection returns this response.

```json
{
  "statusCode": 200,
  "data": null,
  "message": "No reflection yet.",
  "success": true
}
```

### PUT /api/v1/letters/:id/reflection

Requires a JSON object with nonblank `content` of at most 10,000 characters after trimming. Returns `422` for invalid content or extra fields. Creates the reflection with `201` or updates it with `200`. Updates preserve the reflection's ID and creation timestamp. Its modification timestamp is independent of the letter.

Example request

```json
{ "content": "I had a job offer three months before graduation." }
```

Example response on creation

```json
{
  "statusCode": 201,
  "data": {
    "id": "65bc6f8fe6441241346dbe32",
    "letterId": "65bc6f8fe6441241346dbe31",
    "content": "I had a job offer three months before graduation.",
    "createdAt": "2030-06-01T13:00:00.000Z",
    "updatedAt": "2030-06-01T13:00:00.000Z"
  },
  "message": "Reflection created.",
  "success": true
}
```

## Data protection

Draft edits and deletes use a MongoDB filter that requires `sealedAt: null`. The sealing write checks the validated version and requires the unlock date to still be in the future when MongoDB evaluates the write. Once a letter is sealed, the original cannot be edited, deleted, or unsealed through the API.

Individual reads query private fields only when the letter is a draft or has unlocked. Sealed reads, summaries, and sealing responses use metadata projections and explicit serializers. The unique reflection index and an atomic upsert allow one editable reflection per unlocked letter. Reflection writes target the reflection collection.

On a concurrent read and seal, the MongoDB read determines whether the request was authorized to receive draft content. An authorized draft response may still be in transit when sealing finishes. A client can retain content it already received. Direct MongoDB access can read stored messages regardless of API status, so keep database access restricted. The classroom API has no application authentication and is unsuitable for public hosting.
