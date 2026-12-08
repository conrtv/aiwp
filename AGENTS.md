# Repository instructions

Start with [setup and root commands](README.md), [architecture](docs/architecture.md) and the [handoff](docs/handoff.md). The [product brief](docs/product-brief.md) sets the decision rights. The [roadmap](docs/roadmap.md) tracks future work.

- Use Node 24, pinned pnpm, Python 3.11 and uv. Commit workspace and Python lockfiles with dependency changes.
- Run `pnpm db:start`, `pnpm env:local` on a new checkout, then `pnpm api`, `pnpm worker`, and `pnpm web` in separate terminals. `pnpm mobile` starts Expo.
- FastAPI owns authorization, persistence, approvals and OpenAPI. Generate client types with `pnpm client:generate` after changing API models. Keep the shared client usable in React Native.
- Constrain reads and writes by wedding membership and scope child lookups to the parent. Use a migration for every database change. Keep private tables out of the exposed Supabase schemas.
- Serialize plan mutations on the wedding row. Compare input revision and proposal version before applying work. Preserve manual edits and completed tasks. Keep proposals separate from approved tasks.
- A worker may die after any claim. Use the lease token for result writes and retain bounded retries. Publish state and activity together.
- Keep plan and photography jobs scoped by workflow as well as wedding. `PHOTO_RESEARCH_PROVIDER=fixture` is the repeatable local mode. Label synthetic evidence, keep searched and couple-supplied options distinguishable, and record manual contact only on explicit member action. See the photography section in the architecture record for stale-brief and retry semantics.
- Keep profile text and model output out of routine logs. Use only synthetic cases in tests. Never commit local credentials or database contents.
- Verify `pnpm lint`, `pnpm typecheck`, `pnpm api:test`, client drift, `pnpm build`, `pnpm mobile:bundle` and the applicable real browser flow. Update the handoff with checks actually performed.
