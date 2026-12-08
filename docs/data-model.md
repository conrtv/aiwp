# Shared wedding records

All domain tables are private to the planner schema. The API resolves identity and membership before accessing a wedding or one of its children. The [migrations](../supabase/migrations) define the schema.

| Record | Meaning |
| --- | --- |
| weddings, members | Shared names and profile, individual identities, current revision and last editor. Profile JSON stores nullable wedding facts, explicit completed categories, consultation position, planning stage, aesthetic, traditions and delegation preferences. A preference records a wish and grants no external permission. |
| invitations | Email-bound, expiring, single-use partner invitations stored by token digest. |
| jobs, job_requests | Workflow, immutable-at-submission input snapshot, state, lease, attempts and proposal. Request receipts deduplicate submissions. A revision or retry captures fresh context. |
| tasks | Selected and approved milestones with origin, editor, manual protection, completion and calculated timing. |
| photographers, photo_exclusions | Per-objective candidates, source evidence, quote text supplied by members, draft and manual contact history. Exclusions belong to the wedding. |
| activity | Wedding-scoped event, actor, time and recorded changes. Worker results publish together with their events. |

The consultation migration changes the default profile for newly created weddings. It leaves old rows and job snapshots readable with optional fields. Earlier profile clients can still submit the fields they know. Quote intake adds optional keys to existing JSON. A financial ledger, delivered message and confirmed vendor booking each require distinct future records.
