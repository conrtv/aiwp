# AI Wedding Planner

Enjoy being engaged. We’ll handle the planning. Meet a personal AI wedding planner, share what you know, and delegate your roadmap or photographer search. Both partners can leave and return to the same decisions. The [complete customer journey](docs/product/customer-journey.md) defines the experience.

## Local setup

Use Node 24, pnpm 11.25.0, Python 3.11, uv, and a running Docker engine with Linux containers. Run from the repository root. The checked-in locks cover both languages. The default planner runs without a paid account.

```sh
pnpm install --frozen-lockfile
uv sync --project apps/api --frozen
pnpm db:start
pnpm env:local
```

`env:local` creates the ignored `.env` from local Supabase status. Run it once for a fresh checkout. Existing configurations can be updated using [.env.example](.env.example). On an existing local database, apply new migrations with `pnpm exec supabase migration up --local`.

Start each process in its own terminal from the root.

| Command | Service |
| --- | --- |
| `pnpm api` | FastAPI on port 8000. Interactive contract at [/docs](http://127.0.0.1:8000/docs). |
| `pnpm worker` | Independent process claiming durable planning jobs. |
| `pnpm web` | [Web planner](http://localhost:3000). |
| `pnpm mobile` | Expo Metro. Open with a compatible SDK 54 development client or Expo Go. |

The API reads the root environment on startup. The client launchers load public environment values from the root. Rebuild exported bundles or restart development processes after changing URLs. Local Supabase uses ports 54321 and 54322 for Auth and PostgreSQL. Local signup auto-confirms fictional email addresses. Configure confirmed email delivery for hosted use.

## Try the delegated journey

1. Choose **Meet your planner**, create a fictional account and give the planner your names. Choose how far along you are. Each **Save and continue** confirms the current answers. Skip any unknowns and reload to resume.
2. For an already-planning wedding, mark **Venue booked**. Add an approximate season, a budget and what matters most. Choose **Build our wedding plan** at the handoff. Leave and return to **Home** to review the roadmap. Suggestions retain relative timing when the date is open.
3. Open **Wedding profile** to make corrections or create an invitation for a second email. The partner can accept in a separate browser profile. They can review, edit and approve suggested milestones, then mark one complete in **Our plan**.
4. Ask “What needs my decision?” or “Find our photographer” from the planner entry. Inspect **Activity** for the actual history. To try a stale proposal, edit the profile before approval. To try a planner question, flag an unmatched deposit before building a plan.

## Try Find our photographer

Open **Photography** from the workspace navigation, Home, or an open photography task. The form reuses the wedding profile. Add a photography-specific budget, coverage hours, and any exclusions. Select **Start photographer research** and leave the browser. The other partner can return to the shortlist, inspect evidence and open questions, select studios, and prepare individually addressed inquiries.

The default local directory is fictional and covers Madison, Wisconsin. Try Madison, eight hours and USD 2,500. For the alternate entry, choose **We already have names or quotes** and enter one studio per line. Select **We already have quotes** to paste original terms per studio. These appear as couple-supplied options. Copy a draft, contact the studio yourself, then choose the channel and record the manual contact. Home shows who owes a reply. Opening or copying a draft does not record contact.

For live discovery, set the server-side `PHOTO_RESEARCH_PROVIDER=brave` and `BRAVE_SEARCH_API_KEY` in the root environment. Restart both the API and worker. Run `uv run --directory apps/api python -m planner.photo.evaluate` for one bounded live query using fictional couple preferences. Inspect the source URLs, studio identity, area, style, price basis and unanswered questions before evaluating an actual web job. The adapter uses the [Brave Web Search API](https://api-dashboard.search.brave.com/documentation/services/web-search). Return to `PHOTO_RESEARCH_PROVIDER=fixture` for browser tests.

## Mobile

The Expo shell checks API health and signs a partner in to list their authorized weddings using the generated client. For a physical phone, replace loopback in `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SUPABASE_URL` with the development machine’s reachable LAN address. For an Android Studio emulator the host alias is `10.0.2.2`. Keep Docker, Auth and the API reachable on that network. iOS native execution requires compatible Apple hardware or a simulator. Use the web app for editing.

## Verification

```sh
pnpm lint
pnpm typecheck
pnpm api:test
pnpm client:generate
git diff --exit-code -- packages/api-client
pnpm build
pnpm mobile:bundle
pnpm exec playwright install chromium
pnpm test:browser
```

API tests create and drop a uniquely named scratch database on the configured PostgreSQL server. Use the local development database or a CI database with permission to create databases. Browser tests expect local Auth, API, worker and web processes and create fictional accounts. Use the production web build with `node scripts/client.mjs web start` instead of the web development command when testing the bundle.

To include the exported Expo shell in the same browser test, serve it with `python -m http.server 8081 --bind 127.0.0.1 --directory apps/mobile/dist`. Set `EXPO_TEST_URL=http://localhost:8081` in the test process environment. On PowerShell use `$env:EXPO_TEST_URL='http://localhost:8081'`. Checked-in CI runs the same journey.

## Live planner evaluation

Set `PLAN_PROVIDER=openai`, `PLAN_MODEL`, and `OPENAI_API_KEY` in the root environment, then run `uv run --directory apps/api python -m planner.workflow.evaluate`. This sends four fictional cases to the configured model, applies the production validators, and prints the proposals beside their expected behaviors for human review. Evaluate specificity, respect for completed bookings, budget sensitivity, and preference changes. Exact deterministic wording is specific to the development provider.

Restart the worker and API to try a full live job. Review the proposal and its assumptions, and approve a selected subset. Restore `PLAN_PROVIDER=deterministic` for local CI-equivalent runs.

See the [product brief](docs/product-brief.md), [architecture](docs/architecture.md), [roadmap](docs/roadmap.md), and [verification handoff](docs/handoff.md).
