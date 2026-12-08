# Architecture and decision record

## Ownership and identity

The Next.js app and Expo shell use Supabase for individual authentication and a platform-neutral OpenAPI client for domain calls. FastAPI verifies the bearer token against the configured Supabase Auth user endpoint and requires a confirmed email. User IDs in domain records come from that response. Browser and mobile clients receive only public URLs and the Supabase public client key.

PostgreSQL is the source of truth. Domain tables live in the private `planner` schema, outside the Supabase Data API’s exposed schemas. Every wedding read or mutation joins the verified user to membership. Child lookups include the wedding ID. Nonmembers get the same missing-resource response as a nonexistent wedding. The workspace read uses a repeatable-read transaction so the profile, jobs, tasks, and history agree.

A creator and invited partner have equal planning rights. Invitations are user-shared links. The server stores a SHA-256 digest of a random token, recipient email, inviter, expiry and redemption time. Authenticated redemption consumes the token and creates membership atomically. The web client carries the token in the URL fragment, clears it from the address bar, and retains it in session storage until acceptance.

See the [agent architecture](agent-architecture.md) for customer handoffs and the [data model](data-model.md) for record ownership.

## Wedding memory

A versioned, validated JSON profile holds nullable facts, preferences, explicit completed categories and additional decision notes. Unknowns stay null. Profile and task events retain the author, time and changed values. A checked completed category is a confirmed decision. Vendor interest stays a preference. The development provider uses explicit categories for booking suppression. The live prompt also receives decision notes as data.

Jobs contain the requested workflow version, requester, snapshot of the profile and existing tasks, input revision, claim count, model, proposal, question, timing and outcome. A profile correction replaces the active value and increments the wedding revision. Suggestions stay on the job until approval. Stable task category keys make additions and changes recognizable across runs. An approved task links to its job and has its own last editor and timestamp.

## Queue and recovery

Submission locks the wedding row, snapshots the context and returns HTTP 202. Request receipts make resubmission with the same request ID safe after completion. A partial unique index permits one active job per wedding and workflow version. Plan generation and photography research can run side by side. A worker claims a job using PostgreSQL row locking with `SKIP LOCKED` and a two-minute lease. It releases the transaction before calling the provider. Completion must still match the lease token and running state. A canceled or superseded worker cannot publish a result.

| State | Trigger | Next action |
| --- | --- | --- |
| queued | Submitted, resumed, retried or regenerated | A worker claims it |
| running | Lease committed | Publish a valid proposal, ask the deposit question, retry or fail |
| needs_input | The couple flagged an unmatched deposit | Record the answer, rebuild context and requeue the same job |
| ready_for_review | Validated proposal persisted | Review, regenerate or cancel |
| completed | Approval transaction committed | Use the shared tasks or delegate another run |
| failed | Three failed attempts or repeated expired leases | Explicit retry captures current context |
| canceled | A member cancels an open job | A new request can start another job |

Only application code reads or writes domain records. The model sees structured wedding data and a versioned prompt. Schema and domain checks bound output size and timing, resolve prerequisites, detect cycles, reject duplicate or protected tasks and calendar deadlines with unknown wedding dates. Calendar due dates are computed from the saved wedding date. Routine worker logs contain job ID, workflow, model, duration and outcome.

## Approval and conflicts

Profile edits, task edits and approvals serialize on the wedding row. Clients send the revision they edited. Approval also names the exact published proposal timestamp so a stale tab cannot apply its choices to a regenerated result. A mismatch returns 409. The review screen names changed profile fields or tasks and regenerates on request.

Approvals validate the selected subset and its prerequisites again. One transaction updates selected task keys, records selected keys, the approver and approval time, appends an event and closes the job. A repeated approval returns the original receipt. An unselected existing task stays in the plan. Manual edits during or after review and completed tasks are protected against later model writes. A date correction can propose retiming untouched tasks. Both clients rely on this boundary.

## Find our photographer, version 1

`planner/photo` owns the research input, evidence and finding schemas, searchable fixture directory, live search adapter, manual inquiry composition and wedding-scoped operations. The workflow uses source retrieval and deterministic application logic. No language model is required. A job snapshot freezes the provider, optional photography ceiling and hours, named options, remembered exclusions, and the applicable wedding details. A missing area pauses discovery. Supplied names can proceed without an area. A confirmed photography booking prevents a redundant search.

Live discovery makes one Brave request per attempt, requesting up to 15 indexed results with a 15-second timeout. The shared worker allows three attempts. The query includes region, applicable style terms, and optional coverage and photography budget. Dates, names of wedding members, contact history and private decision notes stay out of the query. Candidate identity uses the source host for discovered entries and a normalized name for user-supplied or fixture entries. The worker filters common directory hosts, deduplicates, applies saved exclusions and ranks explanatory matches. It publishes up to three discovered leads or six couple-supplied options. A missing match, unverified fee or unknown availability remains visible. Indexed excerpts carry the time of the search, not a claim of direct vendor verification.

PostgreSQL commits the shortlist and state under the worker lease. Members select recipients and preview a separate draft per studio. The API checks membership, job type, candidate parent and version. Draft preparation leaves the job in review. Explicit manual attestation records actor, channel and recording time per candidate. The first such contact moves the job to `waiting_external`. Replaying that contact leaves the first record intact. No mail integration is involved.

The search compares only inherited fields relevant to the brief when checking for stale work. Rebuilding invalidates uncontacted drafts and retains the exact draft and history of an already-contacted studio. Each photo operation locks the wedding before the job. Worker publication locks only its job. Manual waiting and plan review can proceed independently. Logs record workflow, provider identifier, attempts, latency, outcome and error class. Provider billing and vendor-confirmed offers are outside this increment.

## Operating boundaries

Local development uses the Supabase database owner for migrations and tests. For deployment, provision a separate API/worker database role with privileges on the private schema and a separate migration owner, configure confirmed email delivery and TLS, and supervise the API and worker independently. A process supervisor can restart a worker without losing jobs. Stage 1 uses polling and one database. A message broker and vector store are unnecessary for the current workload.
