# Problems faced

## Phase 4

| Area              | Problem                                    | Root cause                                             | Solution                                                 | Viva talking point                                                            |
| ----------------- | ------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Local development | Opening port 3000 shows a JSON route error | Express serves the API and Vite serves the browser app | Start both packages and open Vite on localhost port 5173 | The two servers have distinct roles and communicate through the versioned API |

## Phase 3

| Area      | Problem                                                           | Root cause                                            | Solution                                                                                                       | Viva talking point                                           |
| --------- | ----------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Lifecycle | A valid seal request could still reach MongoDB after its deadline | The application checked time before sending the write | Include MongoDB's current time in the atomic predicate and return a field error if the unchanged draft expired | Time-sensitive rules must still hold when the write executes |

## Phases 1 and 2

| Area               | Problem                                                                          | Root cause                                                                            | Solution                                                                                                                  | Viva talking point                                                                        |
| ------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Database integrity | Two reflection writes could target the same letter                               | A client-side existence check can race with another request                           | Define a unique MongoDB index on `reflections.letterId` and wait for it during startup                                    | The database rejects duplicates even when requests run at the same time                   |
| Verification       | The Atlas cluster and connection string were pending during the foundation phase | Atlas provisioning was scheduled after the foundation was built                       | Exercise the server and database initialization against a temporary local MongoDB using an environment override           | Connection behavior can be verified independently of Atlas network access and credentials |
| Database integrity | An edit can arrive after a draft has passed sealing validation                   | The read and the sealing update are separate operations                               | Increment the draft version on each edit and include the validated version in the write filter                            | A stale seal returns a conflict while the newer draft remains editable                    |
| Date validation    | JavaScript can accept an impossible date such as February 30                     | The Date parser can roll an out-of-range date into the next month                     | Check the timestamp format and compare its local fields with a normalized UTC representation before accepting the instant | A timestamp can be parseable and still describe an invalid calendar date                  |
| Privacy            | A stored or cached draft response could still expose a message after sealing     | Draft content is private, and a state change does not revoke prior HTTP cache entries | Send `Cache-Control: no-store` and require a permitted state in the query that selects private fields                     | Database access control and cache policy protect different parts of the request           |

## Phase 5

- **A create request can succeed before the connection drops.** The form offers a link to check the vault before creating another draft. If creation was confirmed and sealing failed, it keeps the returned draft ID.
- **A minute-resolution editor can lose stored precision.** The form retains the exact ISO timestamp when the displayed unlock date and time are left unchanged.
