# Engineering handoff

## Current increment · Meeting your planner

The [customer journey](product/customer-journey.md) is the authoritative experience specification. Read the [assessment](product/realignment.md) for the baseline findings and implementation sequence. Both original Chromium journeys passed before work began.

The web entry now invites a couple to meet their planner. The consultation saves each confirmed group of answers, including planning stage, vision, priorities, traditions, preferred delegation and existing bookings. Newly engaged couples start with vision. Couples already planning or close to their date start with settled arrangements. They can skip, go back, leave and resume, or use the direct profile editor. The local planner compresses suggested lead times for late arrivals.

Finishing the consultation commits its completion and the plan request together. Either partner can return to the home briefing, review suggested milestones, inspect a starting budget split, edit or approve a subset and see recorded progress. The budget split is an illustrative 50/40/10 starting point applied to the target, rounded in the display currency. Approval applies selected tasks. It does not create financial commitments. Natural-language entry uses bounded intent routing for status, roadmap, budget target and photography handoffs. There is no general conversation history or autonomous communication integration.

Photographer discovery still accepts a brief without names or files. Members can also paste a quote alongside an existing studio. That source text stays attached to the supplied candidate for review. Availability, outreach and booking are distinct. The app records manual contact only after explicit member action.

### Architecture and local setup

The existing authentication, wedding membership, shared client, private schema, leases, bounded retries, evidence, stale checks and atomic approval boundary remain in use. The new migration changes only the default profile for newly created weddings. Existing profile editors preserve new consultation fields they omit. Old weddings and queued snapshots remain readable. Run `pnpm exec supabase migration up --local`, then restart API, worker and web together. The new profile schema and worker need to run together on a shared queue. The migration was applied to the existing local database and all three local processes were restarted.

The previous full profile form reused its budget and guest-count field names for completion checkboxes. The editor now saves those flags independently. Previously recorded flags are preserved because historical records do not distinguish an accidental value from an intentional one. Members can correct them in Wedding profile and regenerate their plan.

### Verification

| Check | Evidence |
| --- | --- |
| Final local build | Both redesigned Chromium journeys passed together on the normal local app at localhost:3000 in 56.6 seconds, including the regression assertions for unfinished budget and guest milestones. |
| Baseline | Both original production Chromium journeys passed with two real local Supabase identities per wedding before redesign. |
| Booked venue | The owner selected “already planning”, recorded the venue, reloaded mid-consultation, supplied a season and budget, invited a partner and delegated the roadmap. The partner answered the deposit question at phone width. The proposal omitted both confirmed bookings and retained the unfinished budget and guest milestones. The partner reviewed the budget split, edited and approved milestones, then completed one. The owner returned to the same plan and approval history. Direct outsider reads and writes returned 404. |
| Newly engaged | The owner chose a style and priorities, supplied Madison, skipped unknowns, requested a plan, then used “Find our photographer” from the planner input. They commissioned research with zero names, excluded a studio and closed the browser. The partner reviewed the labelled fixture evidence, prepared an inquiry and recorded manual contact. A reload showed who owed a reply. Supplied names and a pasted quote returned to the same shortlist with their provenance. |
| Automated checks | ESLint and Ruff passed. Web and mobile type checks passed. All 20 PostgreSQL and workflow tests passed, including consultation revision conflict, legacy profile writes, concurrent handoff replay and late arrivals. Regenerated OpenAPI and TypeScript were byte-identical on a second generation. Next.js production build and iOS, Android and web Expo exports passed. The test client emitted a dependency deprecation warning and Next.js emitted its existing ESLint plugin advisory. |
| Integration boundaries | Auth, FastAPI, the worker and PostgreSQL were real local services. Plan generation used the deterministic provider. Photography used the labelled Madison fixture and couple-supplied text. No OpenAI or Brave key was configured. Live research quality, live model quality, hosted operation and native-device use remain unverified. |

Run the commands in the [README](../README.md). The browser suite saves screenshots of the landing, consultation handoff and mobile briefing in its Playwright output directory. An isolated local verification stack can use `PLANNER_WEB_URL` for the Playwright base URL. Align the web build’s public API URL and server CORS origin with that stack.

**Next customer experience.** Let either partner bring an actual studio reply back to the saved objective, compare equivalent coverage with unknown travel fees visible, then confirm a booking and its included deposit exactly once. The lifecycle roadmap continues through authorized follow-ups, other vendors, design and website, wedding party, guests, final preparation and wedding-day coordination.

The [landing photograph](../apps/web/public/garden-engagement.webp) was generated with the built-in image tool. The generation prompt was “Photorealistic-natural editorial engagement photograph for a wedding planner. Vertical 3:4 frame, a newly engaged couple in informal linen clothing walking hand in hand away from the camera, along a winding path in a green walled cottage garden, quiet intimacy, loose foreground blooms, late afternoon light, soft warm ivory and muted sage foliage, fine film grain, a sense of space, no text or graphics.”

## Historical increment · Find our photographer

The responsive web app accepts a photography brief from either partner, reuses existing wedding details and works after the requester closes the app. A returning partner can inspect the sources and open questions, choose studios, preview or copy drafts, and record contact separately for each studio. The job stays open while replies are outstanding. A couple with names enters the same review flow directly. A studio exclusion persists across searches until a member corrects it.

The implementation is in `apps/api/planner/photo`, the shared worker, `apps/web/app/photography.tsx`, and the generated API client. Migration `202612070003_photographer.sql` extends the queue and adds private candidate and exclusion tables. It was applied to the existing local database without resetting wedding data. The public-facing name is AI Wedding Planner. Existing package names, mobile identifiers and Supabase project identifiers are retained.

### Run and verify

From an existing checkout with its local environment, run the following in order.

```sh
pnpm install --frozen-lockfile
uv sync --project apps/api --frozen
pnpm db:start
pnpm exec supabase migration up --local
```

On a fresh checkout, also run `pnpm env:local`. Start `pnpm api`, `pnpm worker` and `pnpm web` in separate terminals. Open [the planning desk](http://localhost:3000), choose Photography and try Madison, eight hours and a USD 2,500 ceiling. Local demo evidence is labeled fictional. Existing names work for any region.

| Check | Evidence |
| --- | --- |
| Real local Auth, API, worker and PostgreSQL | Two Chromium journeys passed against the production Next.js build. The existing plan journey still works. The photography owner started with zero names and documents, excluded a studio, submitted the job and closed the browser. A different account opened the shortlist at phone width, inspected evidence and unconfirmed availability, prepared an inquiry and recorded manual contact. Reload retained the waiting state. The existing-names entry also produced selectable options and a draft. |
| API and research logic | All 18 tests passed. PostgreSQL tests covered parallel plan and photography jobs, lease recovery, one manual contact record after concurrent requests, missing area, empty results, unavailable provider recovery, stale briefs, protected contact history, access isolation, corrected exclusions and an already-booked photographer. The Brave adapter test used a synthetic HTTP response. |
| Engineering checks | ESLint, Ruff, web and mobile type checks, Next.js production build and Expo iOS/Android/web exports passed. Regenerated OpenAPI JSON and TypeScript definitions matched byte for byte. The original Expo web smoke check passed against local Auth and the API. |
| Live services | No Brave search key or OpenAI model key was configured. Genuine search quality and live-model quality remain unverified. Native-device execution and hosted CI remain pending. |

Use `pnpm api:test`, `pnpm lint`, `pnpm typecheck`, `pnpm client:generate`, `pnpm build`, `pnpm mobile:bundle` and `pnpm test:browser` to reproduce the checks. The [README](../README.md) covers the optional Expo browser smoke check. For live research, configure `BRAVE_SEARCH_API_KEY` and `PHOTO_RESEARCH_PROVIDER=brave`, restart the API and worker, run `uv run --directory apps/api python -m planner.photo.evaluate`, then inspect a shortlist from the web UI. Confirm each studio identity and service area against its source page. Availability stays unconfirmed until a vendor replies.

**Next implementation task.** Capture a manual vendor reply on its existing photographer and job. Preserve the original quote alongside corrected structured terms. Compare eight hours at $2,400 including travel with six hours at $2,100 plus two $200 hours and unknown travel. Connect explicit booking confirmation to one financial commitment and its included deposit. Keep the current waiting state open until a reply or explicit closure.

## Historical Stage 1 verification

Verified locally on December 7, 2026 using Windows, Node 24, Python 3.11, Docker, Supabase Auth/PostgreSQL, and Chromium. The [root README](../README.md) contains the exact startup, journey, mobile and live-evaluation commands.

## What works

Two individual accounts can share a wedding through an expiring, email-bound invitation link. Either partner can correct the profile, delegate planning, answer an open question, approve an edited selection, and edit or complete approved tasks. The planner continues independently of the browser. The overview and activity journal identify planner work, decisions and member actions.

The deterministic provider covers eight stable task categories. It uses confirmed bookings, headcount, location, budget, priorities, relative timing and existing plan state. The explicit completed-category controls are the authoritative booking inputs for this provider. Additional free-text notes are stored and surfaced for review. The live provider receives the full validated snapshot. The invitation creator shares a link directly.

## Verification record

| Check | Execution and result |
| --- | --- |
| Reproducible setup | pnpm frozen offline install and frozen uv sync succeeded. Local Supabase started, applied both migrations and loaded the fictional seed. |
| End-to-end web journey | One Playwright test passed on the final production web build using real Supabase signups and separate browser contexts. The owner created a wedding, entered preferences, recorded the booked venue, invited a partner, submitted a job and closed their browser. The partner returned at a 390-pixel viewport, answered the deposit question, reviewed a proposal that omitted both confirmed bookings, edited a title, approved and completed a task. The owner signed in again and saw the shared result and approval author. |
| Access control | With a real unrelated token, direct reads and profile writes to a known wedding ID returned 404. Anonymous access returned 401. API tests also covered invitations, nested job operations, task writes, a job ID under the wrong parent, and expired or reused invitations. |
| Queue and approvals | PostgreSQL tests exercised request replay, resume on the same job, expired lease reclamation, rejection of a late worker write, three failed provider attempts, retry and cancellation. The interruption test abandons a committed claim and advances its lease expiry. Two simultaneous approval requests produced one approval event and one selected set of tasks. |
| Changes and conflicts | Profile changes and manual task edits blocked stale approvals. Regenerating the proposal also invalidated approval from an older tab. Replanning preserved edited and completed tasks and proposed new timing after a date change. |
| Workflow and API suite | `pnpm api:test` passed all 13 cases on an isolated PostgreSQL database. This includes the four deterministic behavior cases and negative domain-validation cases. API integration tests override only identity. Browser tests exercise the production identity verification path. |
| Contract and web | ESLint, Ruff, both client type checks and the Next.js production build passed. Regeneration produced byte-identical OpenAPI JSON and TypeScript types. |
| Mobile | Metro exported iOS, Android and web bundles. The final browser run also opened the exported Expo web shell, checked live health, signed in through Supabase, and displayed the wedding returned by the shared API client. |
| CI | The GitHub Actions workflow is checked in. Its commands and local equivalent journey were exercised here. Hosted CI execution remains pending. |

## Remaining checks and limits

- No paid provider key was configured. Run the four fictional live cases with `uv run --directory apps/api python -m planner.workflow.evaluate` and the settings in the README. Then complete one live delegated job through the UI.
- No native device or simulator was available. Launch `pnpm mobile` on a compatible device with reachable API and Auth URLs. Verify health, sign in as the invited member, and confirm the shared wedding appears.
- The mobile shell currently covers connection and workspace discovery. The web app owns onboarding and review. The activity view shows the most recent 150 events, and the last-visit marker is specific to the browser.
- Local Auth auto-confirms fictional accounts. Hosted rollout needs email confirmation, a restricted database role, migrations and supervised API/worker processes. The local build emitted a Next-specific ESLint plugin advisory and the Python test client emitted a dependency deprecation warning. Neither failed its check.
