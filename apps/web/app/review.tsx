import { useState } from "react";
import type { Models, PlannerClient } from "@aisle/api-client";
import { Check, Pencil, RefreshCw } from "lucide-react";
import { result, type Job, type Run, type Workspace } from "./shared";

type Props = { w: Workspace; api: PlannerClient; perform: Run; busy: boolean };
export function Review({ w, api, perform, busy, job }: { job: Job } & Props) {
  const tasks = job.proposal?.tasks || [];
  const [selected, setSelected] = useState(() => tasks.map((t) => t.key));
  const [draft, setDraft] = useState(tasks);
  const path = { wid: w.id, jid: job.id };
  function toggle(key: Models["Draft"]["key"]) {
    const next = new Set(selected);
    const existing = new Set(w.tasks.map((t) => t.key));
    function add(k: typeof key) {
      if (next.has(k) || (existing.has(k) && k !== key)) return;
      next.add(k);
      tasks.find((t) => t.key === k)?.dependencies.forEach(add);
    }
    function remove(k: typeof key) {
      if (!next.delete(k) || existing.has(k)) return;
      tasks
        .filter((t) => t.dependencies.includes(k))
        .forEach((t) => remove(t.key));
    }
    if (next.has(key)) remove(key);
    else add(key);
    setSelected([...next]);
  }
  return (
    <section className="panel form-panel">
      <p className="eyebrow">Planner proposal</p>
      <h2>Review your plan</h2>
      <p>
        Choose the milestones you want to keep. Approving adds them to your
        shared plan. You can change the wording and timing before you decide.
      </p>
      {!w.stale_fields.length && w.profile.budget != null && (
        <BudgetOutline
          budget={w.profile.budget}
          currency={w.profile.currency || "USD"}
        />
      )}
      {w.stale_fields.length > 0 && (
        <div className="alert" role="status">
          Changed since this proposal: {w.stale_fields.join(", ")}.
          <button
            disabled={busy}
            onClick={() =>
              perform(async () => {
                await result(
                  api.POST("/weddings/{wid}/jobs/{jid}/retry", {
                    params: { path },
                  }),
                );
              })
            }
          >
            <RefreshCw size={14} /> Regenerate proposal
          </button>
        </div>
      )}
      {job.proposal?.assumptions.map((a) => (
        <p className="assumption" key={a}>
          {a}
        </p>
      ))}
      {!tasks.length && (
        <p>Your current plan already covers the suggested work.</p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void perform(async () => {
            await result(
              api.POST("/weddings/{wid}/jobs/{jid}/approve", {
                params: { path },
                body: {
                  proposal_updated_at: job.updated_at,
                  selected: draft
                    .filter((t) => selected.includes(t.key))
                    .map(({ key, title, priority, weeks_before }) => ({
                      key,
                      title,
                      priority,
                      weeks_before,
                    })),
                },
              }),
            );
          });
        }}
      >
        {draft.map((t, i) => {
          const old = w.tasks.find((x) => x.key === t.key);
          const date = w.profile.wedding_date
            ? new Date(w.profile.wedding_date + "T00:00:00Z")
            : null;
          if (date) date.setUTCDate(date.getUTCDate() - 7 * t.weeks_before);
          const change = (patch: Partial<Models["Draft"]>) =>
            setDraft((rows) =>
              rows.map((x, j) => (j === i ? { ...x, ...patch } : x)),
            );
          return (
            <div className="proposal-row" key={t.key}>
              <label className="inline">
                <input
                  type="checkbox"
                  checked={selected.includes(t.key)}
                  onChange={() => toggle(t.key)}
                />
                <strong>
                  {old ? "Update" : "Add"} · {t.key}
                </strong>
              </label>
              {old && (
                <p className="muted">
                  Current plan: {old.title} · {old.priority} priority ·{" "}
                  {old.weeks_before} weeks before
                  {old.due_date ? " · " + old.due_date : ""}
                </p>
              )}
              <h3>{t.title}</h3>
              <p>{t.reason}</p>
              <small>
                {t.priority} priority · {t.weeks_before} weeks before the
                wedding
              </small>
              <details>
                <summary>Adjust this milestone</summary>
                <fieldset disabled={!selected.includes(t.key)}>
                  <label>
                    Task title
                    <input
                      value={t.title}
                      onChange={(e) => change({ title: e.target.value })}
                      required
                      maxLength={500}
                    />
                  </label>
                  <div className="form-grid">
                    <label>
                      Priority
                      <select
                        value={t.priority}
                        onChange={(e) =>
                          change({
                            priority: e.target.value as typeof t.priority,
                          })
                        }
                      >
                        {["high", "normal", "low"].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Weeks before wedding
                      <input
                        type="number"
                        min={0}
                        max={104}
                        required
                        value={t.weeks_before}
                        onChange={(e) =>
                          change({ weeks_before: Number(e.target.value) })
                        }
                      />
                    </label>
                  </div>
                </fieldset>
              </details>
              {date && !w.stale_fields.length && (
                <small>
                  Proposed due date · {date.toISOString().slice(0, 10)}
                </small>
              )}
              {t.dependencies.length > 0 && (
                <small>After {t.dependencies.join(", ")}</small>
              )}
            </div>
          );
        })}
        <button className="primary" disabled={busy || !!w.stale_fields.length}>
          <Check size={16} /> Approve {selected.length} tasks
        </button>
      </form>
    </section>
  );
}
function BudgetOutline({
  budget,
  currency,
}: {
  budget: number;
  currency: string;
}) {
  const format = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  });
  const scale = 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2);
  const total = Math.round(budget * scale);
  const event = Math.round(total * 0.5),
    reserve = Math.round(total * 0.1);
  const amounts = [
    ["Venue and guest experience", event],
    ["Other vendors and personal priorities", total - event - reserve],
    ["Contingency", reserve],
  ] as const;
  return (
    <details className="budget-outline">
      <summary>Suggested starting budget</summary>
      <p>
        One starting split for your {format.format(budget)} target is 50% for
        the setting and your guests, 40% for other priorities, and 10% in
        reserve. Actual quotes and commitments still need review.
      </p>
      <dl>
        {amounts.map(([name, minor]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{format.format(minor / scale)}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
export function Plan({
  w,
  api,
  perform,
  busy,
  openPhotography,
}: Props & { openPhotography: () => void }) {
  const [edit, setEdit] = useState<{ key: string; revision: number } | null>(
    null,
  );
  return (
    <section className="panel form-panel">
      <h2>Approved tasks</h2>
      {w.tasks.length === 0 && (
        <p>
          Approve a planner proposal to add the first tasks to your shared plan.
        </p>
      )}
      {w.tasks.map((t) => (
        <div className="task-row" key={t.key}>
          <div className="row">
            <div>
              <p className="eyebrow">
                {t.completed ? "Complete" : t.priority + " priority"}
              </p>
              <h3>{t.title}</h3>
              {t.key === "photography" &&
                !t.completed &&
                !w.profile.completed?.includes("photography") && (
                  <button className="text-button" onClick={openPhotography}>
                    Find our photographer
                  </button>
                )}
            </div>
            <button
              className="icon-button"
              aria-label={"Edit " + t.title}
              onClick={() =>
                setEdit(
                  edit?.key === t.key
                    ? null
                    : { key: t.key, revision: w.revision },
                )
              }
            >
              <Pencil size={16} />
            </button>
          </div>
          <p className="muted">
            {t.due_date || t.weeks_before + " weeks before the wedding"}
            {t.dependencies.length
              ? " · After " + t.dependencies.join(", ")
              : ""}
            {t.manual ? " · Edited by a partner" : ""}
          </p>
          {edit?.key === t.key && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void perform(async () => {
                  await result(
                    api.PATCH("/weddings/{wid}/tasks/{key}", {
                      params: { path: { wid: w.id, key: t.key } },
                      body: {
                        revision: edit.revision,
                        title: String(f.get("title")),
                        priority: String(
                          f.get("priority"),
                        ) as typeof t.priority,
                        weeks_before: Number(f.get("weeks")),
                        completed: f.has("completed"),
                      },
                    }),
                  );
                  setEdit(null);
                });
              }}
            >
              <label>
                Task title
                <input
                  name="title"
                  defaultValue={t.title}
                  maxLength={500}
                  required
                />
              </label>
              <div className="form-grid">
                <label>
                  Priority
                  <select name="priority" defaultValue={t.priority}>
                    {["high", "normal", "low"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Weeks before wedding
                  <input
                    type="number"
                    name="weeks"
                    min={0}
                    max={104}
                    defaultValue={t.weeks_before}
                    required
                  />
                </label>
              </div>
              <label className="inline">
                <input
                  type="checkbox"
                  name="completed"
                  defaultChecked={t.completed}
                />{" "}
                Mark complete
              </label>
              <button className="secondary" disabled={busy}>
                Save task
              </button>
            </form>
          )}
        </div>
      ))}
    </section>
  );
}
