import { useState } from "react";
import type { Models, PlannerClient } from "@aisle/api-client";
import {
  ArrowRight,
  Camera,
  Clock3,
  Copy,
  ExternalLink,
  Mail,
  Search as SearchIcon,
} from "lucide-react";
import { result, when, type Run, type Workspace } from "./shared";

type Props = { w: Workspace; api: PlannerClient; perform: Run; busy: boolean };
type Search = Models["Search"];
const labels: Record<Search["state"], string> = {
  queued: "Waiting to begin research",
  running: "Research in progress",
  needs_input: "Needs your input",
  ready_for_review: "Shortlist ready",
  waiting_external: "Waiting for replies",
  failed: "Research needs a retry",
  completed: "Search complete",
  canceled: "Search closed",
};

export function PhotoOverview({ w, open }: { w: Workspace; open: () => void }) {
  const job = w.photography,
    contacts = job?.candidates.filter((c) => c.contacted_at) || [];
  const done = w.profile.completed?.includes("photography");
  return (
    <section className="panel photo-overview">
      <div className="row">
        <div>
          <p className="eyebrow">
            <Camera size={16} /> Photography
          </p>
          <h2>
            {job
              ? labels[job.state]
              : done
                ? "Photographer booked"
                : "Find our photographer"}
          </h2>
        </div>
        <button className="secondary" onClick={open}>
          {job
            ? "Open search"
            : done
              ? "View booking"
              : "Have my planner handle this"}
          <ArrowRight size={16} />
        </button>
      </div>
      <p>
        {job?.question ||
          job?.failure ||
          (job?.state === "waiting_external"
            ? "Waiting on " +
              contacts.map((c) => c.name).join(", ") +
              ". Check the channel you used for their replies."
            : job?.state === "ready_for_review"
              ? job.candidates.length +
                " options to review. Choose studios for a draft inquiry."
              : done
                ? "Your wedding profile records this booking."
                : job?.state === "queued" || job?.state === "running"
                  ? "Your planner is preparing the shortlist. You can leave and return later."
                  : "Start a shortlist using your wedding details, or bring names you already like.")}
      </p>
    </section>
  );
}

function BriefForm({
  w,
  api,
  busy,
  perform,
  job,
  after,
}: { job: Search | null; after: () => void } & Props) {
  const [version] = useState(job?.updated_at);
  const brief = job?.snapshot.brief;
  const [existing, setExisting] = useState(Boolean(brief?.names?.length));
  const [namesText, setNamesText] = useState(brief?.names?.join("\n") || "");
  const [withQuotes, setWithQuotes] = useState(
    Boolean(Object.keys(brief?.quotes || {}).length),
  );
  const [quotes, setQuotes] = useState<Record<string, string>>(
    brief?.quotes || {},
  );
  const names = namesText
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const [omissions, setOmissions] = useState(
    w.photography_exclusions.map((i) => ({ ...i })),
  );
  const area = w.profile.location,
    style = [w.profile.aesthetic, w.profile.priorities]
      .filter(Boolean)
      .join(", ");
  return (
    <form
      className="panel form-panel"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const val = (k: string) => String(f.get(k) || "").trim() || null;
        const names = existing
          ? (val("names") || "")
              .split(/\r?\n/)
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
        const next = {
          area: val("area"),
          style: val("style"),
          ceiling: val("ceiling"),
          hours: val("hours") ? Number(val("hours")) : null,
          names,
          quotes: Object.fromEntries(
            names
              .filter((name) => withQuotes && quotes[name]?.trim())
              .map((name) => [name, quotes[name]]),
          ),
        };
        void perform(async () => {
          if (job && version) {
            await result(
              api.POST("/weddings/{wid}/photography/{jid}/revise", {
                params: { path: { wid: w.id, jid: job.id } },
                body: {
                  updated_at: version,
                  brief: next,
                  exclusions: omissions,
                },
              }),
            );
          } else {
            await result(
              api.POST("/weddings/{wid}/photography", {
                params: { path: { wid: w.id } },
                body: {
                  request_id: crypto.randomUUID(),
                  brief: next,
                  exclusions: omissions,
                },
              }),
            );
          }
          after();
        });
      }}
    >
      <div>
        <p className="eyebrow">
          <Camera size={15} /> Your photography brief
        </p>
        <h2>{job ? "Update your search" : "Find our photographer"}</h2>
      </div>
      <p>
        I’ll use{" "}
        {w.profile.wedding_date || w.profile.season || "flexible timing"}
        {area ? " in " + area : ""}.
        {style ? " Your priorities include " + style + "." : ""}
      </p>
      <fieldset className="photo-choices">
        <legend>Where should your planner start?</legend>
        <label className="inline">
          <input
            type="radio"
            name="entry"
            checked={!existing}
            onChange={() => setExisting(false)}
          />{" "}
          Find studios for us
        </label>
        <label className="inline">
          <input
            type="radio"
            name="entry"
            checked={existing}
            onChange={() => setExisting(true)}
          />{" "}
          We already have names or quotes
        </label>
      </fieldset>
      {existing ? (
        <>
          <label>
            Photographer names · one per line
            <textarea
              name="names"
              rows={3}
              maxLength={846}
              value={namesText}
              onChange={(e) => setNamesText(e.target.value)}
              required
            />
            <small>Bring up to six names to the shortlist.</small>
          </label>
          <label className="inline">
            <input
              type="checkbox"
              checked={withQuotes}
              onChange={(e) => setWithQuotes(e.target.checked)}
            />
            We already have quotes
          </label>
          {withQuotes &&
            [...new Set(names)].slice(0, 6).map((name) => (
              <label key={name}>
                Quote from {name}
                <textarea
                  maxLength={3000}
                  value={quotes[name] || ""}
                  onChange={(e) =>
                    setQuotes({ ...quotes, [name]: e.target.value })
                  }
                  placeholder="Paste the studio’s original terms"
                />
              </label>
            ))}
        </>
      ) : w.photography_provider === "fixture" ? (
        <p className="notice">
          Demo research uses fictional Madison, Wisconsin studios. Select
          Madison to try the sample directory.
        </p>
      ) : (
        <p className="muted">
          Live web research checks public studio search results in your area.
        </p>
      )}
      <div className="form-grid">
        <label>
          Search area
          <input
            name="area"
            maxLength={140}
            placeholder={area || "City or region"}
            defaultValue={brief?.area || ""}
          />
        </label>
        <label>
          Photography style
          <input
            name="style"
            maxLength={140}
            placeholder={style || "e.g. Documentary"}
            defaultValue={brief?.style || ""}
          />
        </label>
        <label>
          Photography budget ({w.profile.currency})
          <input
            name="ceiling"
            type="number"
            min=".001"
            step=".001"
            placeholder="Optional"
            defaultValue={brief?.ceiling || ""}
          />
        </label>
        <label>
          Hours of coverage
          <input
            name="hours"
            type="number"
            min="1"
            max="24"
            placeholder="Optional"
            defaultValue={brief?.hours ?? ""}
          />
        </label>
      </div>
      <fieldset>
        <legend>Studios to leave out</legend>
        {omissions.map((x, i) => (
          <div className="exclusion-line" key={i}>
            <label>
              Studio name
              <input
                value={x.name}
                maxLength={140}
                required
                onChange={(e) =>
                  setOmissions(
                    omissions.map((a, j) =>
                      j === i ? { ...a, name: e.target.value } : a,
                    ),
                  )
                }
              />
            </label>
            <label>
              Reason
              <input
                value={x.reason}
                maxLength={140}
                required
                onChange={(e) =>
                  setOmissions(
                    omissions.map((a, j) =>
                      j === i ? { ...a, reason: e.target.value } : a,
                    ),
                  )
                }
              />
            </label>
            <button
              type="button"
              className="text-button"
              onClick={() => setOmissions(omissions.filter((_, j) => i !== j))}
            >
              Remove
            </button>
          </div>
        ))}
        {omissions.length < 20 && (
          <button
            type="button"
            className="text-button"
            onClick={() =>
              setOmissions([...omissions, { name: "", reason: "" }])
            }
          >
            Add an excluded studio
          </button>
        )}
      </fieldset>
      <button className="primary" disabled={busy}>
        <SearchIcon size={16} />
        {job
          ? "Update and research"
          : existing
            ? "Review our options"
            : "Start photographer research"}
      </button>
    </form>
  );
}

function CandidateCard({
  candidate: c,
  job,
  w,
  api,
  perform,
  busy,
  checked,
  toggle,
}: {
  candidate: Models["Candidate"];
  job: Search;
  checked: boolean;
  toggle: () => void;
} & Props) {
  const [copyStatus, setCopyStatus] = useState("");
  const available =
    !job.changed.length &&
    ["ready_for_review", "waiting_external"].includes(job.state);
  const path = { wid: w.id, jid: job.id, cid: c.id };
  return (
    <article className="panel candidate">
      <div className="row">
        <div>
          <p className="eyebrow">
            {c.evidence.origin === "fixture"
              ? "Fictional studio"
              : c.evidence.origin === "couple"
                ? "Your existing option"
                : "Web research"}
          </p>
          <h3>{c.name}</h3>
        </div>
        {available && !c.contacted_at && (
          <label className="inline">
            <input
              type="checkbox"
              aria-label={"Select " + c.name}
              checked={checked}
              onChange={toggle}
            />
            Select
          </label>
        )}
      </div>
      <p>{c.fit}</p>
      <blockquote>{c.evidence.excerpt}</blockquote>
      {c.evidence.supplied_quote && (
        <details open>
          <summary>Quote supplied by you</summary>
          <blockquote className="inquiry">
            {c.evidence.supplied_quote}
          </blockquote>
        </details>
      )}
      {c.evidence.url && (
        <a href={c.evidence.url} target="_blank" rel="noopener noreferrer">
          Open source page <ExternalLink size={13} />
        </a>
      )}
      <small>
        {c.evidence.origin === "fixture"
          ? "Sample directory reviewed"
          : c.evidence.origin === "couple"
            ? "Added to shortlist"
            : "Search result checked"}{" "}
        · {when(c.checked_at)}
      </small>
      <dl className="photo-facts">
        <div>
          <dt>Pricing</dt>
          <dd>
            {c.evidence.price ||
              (c.evidence.supplied_quote
                ? "See your supplied quote above"
                : "Itemized quote needed")}
          </dd>
        </div>
        <div>
          <dt>Availability</dt>
          <dd>Unconfirmed</dd>
        </div>
      </dl>
      {c.draft && (
        <details open={!!c.contacted_at || undefined}>
          <summary>Inquiry for {c.name}</summary>
          <p className="inquiry">{c.draft}</p>
          {available && !c.contacted_at && (
            <button
              className="secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(c.draft!);
                  setCopyStatus("Copied.");
                } catch {
                  setCopyStatus("Select and copy the inquiry text above.");
                }
              }}
            >
              <Copy size={14} />
              Copy inquiry
            </button>
          )}
          <small role="status">{copyStatus}</small>
        </details>
      )}
      {c.contacted_at ? (
        <p className="contacted">
          <Clock3 size={16} /> Contact recorded by {c.contact_actor} ·{" "}
          {when(c.contacted_at)} · {c.contact_method}
        </p>
      ) : (
        available &&
        c.draft && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const method = String(
                new FormData(e.currentTarget).get("method"),
              ) as Models["Contact"]["method"];
              void perform(async () => {
                await result(
                  api.POST(
                    "/weddings/{wid}/photography/{jid}/candidates/{cid}/contact",
                    {
                      params: { path },
                      body: { updated_at: job.updated_at, method },
                    },
                  ),
                );
              });
            }}
          >
            <label>
              How did you contact {c.name}?
              <select name="method" defaultValue="" required>
                <option value="" disabled>
                  Select channel
                </option>
                {["Email", "Contact form", "Phone", "Other"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <button disabled={busy} className="secondary">
              Record manual contact
            </button>
          </form>
        )
      )}
      {available && !c.contacted_at && (
        <details>
          <summary>Exclude this studio</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const reason = String(
                new FormData(e.currentTarget).get("reason"),
              );
              void perform(async () => {
                await result(
                  api.POST(
                    "/weddings/{wid}/photography/{jid}/candidates/{cid}/exclude",
                    {
                      params: { path },
                      body: { updated_at: job.updated_at, reason },
                    },
                  ),
                );
              });
            }}
          >
            <label>
              Why exclude {c.name}?
              <input name="reason" maxLength={140} required />
            </label>
            <button className="secondary" disabled={busy}>
              Save exclusion
            </button>
          </form>
        </details>
      )}
    </article>
  );
}

export function Photography(props: Props) {
  const { w, api, busy, perform } = props,
    job = w.photography,
    closed = job?.state === "canceled" || job?.state === "completed";
  const [editing, setEditing] = useState(false),
    [selected, setSelected] = useState<string[]>([]);
  const picked =
    job?.candidates
      .filter((c) => !c.contacted_at && selected.includes(c.id))
      .map((c) => c.id) || [];
  if (!job || closed) {
    return (
      <div className="stack">
        {closed && (
          <p className="notice">
            Previous search closed. Your exclusions are saved.
          </p>
        )}
        {w.profile.completed?.includes("photography") ? (
          <section className="panel">
            <h2>Photographer booked</h2>
            <p>
              Your profile records this decision. Both partners can see it in
              Wedding profile.
            </p>
          </section>
        ) : (
          <BriefForm {...props} job={null} after={() => setEditing(false)} />
        )}
      </div>
    );
  }
  const ctx = job.snapshot;
  return (
    <div className="stack">
      <section className="panel photo-summary">
        <div className="row">
          <div>
            <p className="eyebrow">
              <Camera size={16} /> Find our photographer
            </p>
            <h2>{labels[job.state]}</h2>
          </div>
          <button className="text-button" onClick={() => setEditing(!editing)}>
            {editing ? "Hide brief" : "Edit search brief"}
          </button>
        </div>
        <p>
          {[
            ctx.area,
            ctx.date || ctx.season,
            ctx.style,
            ctx.brief.hours ? ctx.brief.hours + " hours" : null,
            ctx.brief.ceiling
              ? ctx.currency + " " + ctx.brief.ceiling + " maximum"
              : null,
          ]
            .filter(Boolean)
            .join(" · ") || "Brief started"}
        </p>
        <small>
          {ctx.brief.names?.length
            ? "Couple-supplied candidates"
            : ctx.provider === "fixture"
              ? "Demo research · fictional sources"
              : "Live discovery · Brave Search"}
        </small>
        {job.question && <p className="assumption">{job.question}</p>}
        {job.failure && (
          <p className="alert" role="alert">
            {job.failure}
          </p>
        )}
        {job.changed.length > 0 && (
          <p className="alert">
            Updated wedding details: {job.changed.join(", ")}. Review the brief
            and run the search again before using a new inquiry.
          </p>
        )}
        {["queued", "running"].includes(job.state) && (
          <p role="status">
            Your planner is working. Both partners can return here for the
            result.
          </p>
        )}
        {job.state === "waiting_external" && (
          <p className="assumption">
            Waiting on{" "}
            {job.candidates
              .filter((c) => c.contacted_at)
              .map((c) => c.name)
              .join(", ")}
            . Check the channel you used for replies.
          </p>
        )}
      </section>
      {(editing ||
        job.state === "needs_input" ||
        job.state === "failed" ||
        !!job.changed.length) && (
        <BriefForm
          key={job.id + job.updated_at}
          {...props}
          job={job}
          after={() => setEditing(false)}
        />
      )}
      {["ready_for_review", "waiting_external"].includes(job.state) && (
        <>
          <div className="row">
            <h2>Your shortlist</h2>
            <span>{job.candidates.length} studios</span>
          </div>
          {job.candidates.length < 3 && (
            <p className="muted">
              {job.candidates.length
                ? "Only these options matched the current brief."
                : "No options remain on the shortlist."}{" "}
              Edit the brief to consider more.
            </p>
          )}
          {job.candidates.map((c) => (
            <CandidateCard
              key={c.id}
              {...props}
              job={job}
              candidate={c}
              checked={selected.includes(c.id)}
              toggle={() =>
                setSelected((current) =>
                  current.includes(c.id)
                    ? current.filter((id) => id !== c.id)
                    : [...current, c.id],
                )
              }
            />
          ))}
          <button
            disabled={busy || !picked.length || !!job.changed.length}
            className="primary draft-button"
            onClick={() =>
              perform(async () => {
                await result(
                  api.POST("/weddings/{wid}/photography/{jid}/drafts", {
                    params: { path: { wid: w.id, jid: job.id } },
                    body: { updated_at: job.updated_at, ids: picked },
                  }),
                );
                setSelected([]);
              })
            }
          >
            <Mail size={16} /> Prepare {picked.length || ""}{" "}
            {picked.length === 1 ? "inquiry" : "inquiries"}
          </button>
        </>
      )}
      <details className="panel">
        <summary>Close this search</summary>
        <p>
          Close the search when you no longer need a shortlist. Recorded contact
          history stays in Activity.
        </p>
        <button
          className="text-button"
          disabled={busy}
          onClick={() =>
            perform(async () => {
              await result(
                api.POST("/weddings/{wid}/photography/{jid}/cancel", {
                  params: { path: { wid: w.id, jid: job.id } },
                  body: { updated_at: job.updated_at },
                }),
              );
              setEditing(false);
              setSelected([]);
            })
          }
        >
          Close photographer search
        </button>
      </details>
    </div>
  );
}
