import { useState } from "react";
import type { PlannerClient } from "@aisle/api-client";
import { Check, Link2 } from "lucide-react";
import { categories, result, type Run, type Workspace } from "./shared";

export function ProfileForm({
  w,
  api,
  perform,
  busy,
}: {
  w: Workspace;
  api: PlannerClient;
  perform: Run;
  busy: boolean;
}) {
  const [base, setBase] = useState(() => ({
    revision: w.revision,
    p: w.profile,
  }));
  const [link, setLink] = useState("");
  const p = base.p;
  return (
    <div className="stack">
      <form
        className="panel form-panel"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const s = (k: string) => String(f.get(k) || "").trim() || null;
          const n = (k: string) => (s(k) === null ? null : Number(s(k)));
          void perform(async () => {
            const saved = await result(
              api.PUT("/weddings/{wid}/profile", {
                params: { path: { wid: w.id } },
                body: {
                  revision: base.revision,
                  profile: {
                    ...p,
                    planning_stage: s("stage") as typeof p.planning_stage,
                    aesthetic: s("aesthetic"),
                    traditions: s("traditions"),
                    delegation: s("delegation"),
                    wedding_date: s("date"),
                    season: s("season"),
                    location: s("location"),
                    guests: n("guests"),
                    budget: n("budget"),
                    currency: s("currency") || "USD",
                    priorities: s("priorities"),
                    decisions: s("decisions"),
                    completed: categories.filter((x) => f.has("complete-" + x)),
                    unassigned_deposit: f.has("deposit"),
                  },
                },
              }),
            );
            setBase((previous) => ({ ...previous, revision: saved.revision }));
          });
        }}
      >
        <h2>Wedding details</h2>
        <p className="muted">
          Share what you know. You can fill in the rest later.
        </p>
        <label>
          Where you are in planning
          <select name="stage" defaultValue={p.planning_stage || ""}>
            <option value="">Still figuring it out</option>
            <option value="newly_engaged">Newly engaged</option>
            <option value="already_planning">Already planning</option>
            <option value="coming_up">Wedding coming up soon</option>
          </select>
        </label>
        <div className="form-grid">
          <label>
            Wedding date
            <input
              name="date"
              type="date"
              min="1900-01-01"
              defaultValue={p.wedding_date || ""}
            />
          </label>
          <label>
            Approximate season
            <input
              name="season"
              placeholder="Autumn 2027"
              defaultValue={p.season || ""}
              maxLength={500}
            />
          </label>
          <label>
            Location
            <input
              name="location"
              defaultValue={p.location || ""}
              maxLength={500}
            />
          </label>
          <label>
            Estimated guests
            <input
              name="guests"
              type="number"
              min="0"
              max="100000"
              defaultValue={p.guests ?? ""}
            />
          </label>
          <label>
            Total budget
            <input
              name="budget"
              type="number"
              min="0"
              max="100000000"
              step="0.01"
              defaultValue={p.budget ?? ""}
            />
          </label>
          <label>
            Currency
            <input
              name="currency"
              pattern="[A-Z]{3}"
              maxLength={3}
              defaultValue={p.currency || "USD"}
              required
            />
          </label>
        </div>
        <label>
          What matters most?
          <textarea
            name="priorities"
            maxLength={500}
            placeholder="Candid photos, good food, a small ceremony…"
            defaultValue={p.priorities || ""}
          />
        </label>
        <label>
          Wedding vision
          <input
            name="aesthetic"
            maxLength={500}
            defaultValue={p.aesthetic || ""}
          />
        </label>
        <label>
          Traditions, access needs or things to avoid
          <textarea
            name="traditions"
            maxLength={500}
            defaultValue={p.traditions || ""}
          />
        </label>
        <label>
          What you’d like to hand over
          <input
            name="delegation"
            maxLength={500}
            defaultValue={p.delegation || ""}
          />
        </label>
        <fieldset>
          <legend>What have you already taken care of?</legend>
          <div className="checks">
            {categories.map((x) => (
              <label key={x}>
                <input
                  type="checkbox"
                  name={"complete-" + x}
                  defaultChecked={p.completed?.includes(x)}
                />
                {x === "venue"
                  ? "Venue booked"
                  : x[0].toUpperCase() + x.slice(1)}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          Other confirmed decisions
          <textarea
            name="decisions"
            maxLength={500}
            defaultValue={p.decisions || ""}
          />
        </label>
        <label className="inline">
          <input
            type="checkbox"
            name="deposit"
            defaultChecked={p.unassigned_deposit}
          />{" "}
          We paid a deposit we still need to match to a booking.
        </label>
        <button className="primary" disabled={busy}>
          <Check size={16} /> Save wedding details
        </button>
      </form>
      <section className="panel form-panel">
        <h2>Share with your partner</h2>
        <p>{w.members.join(" · ")}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email"));
            void perform(async () => {
              const invite = await result(
                api.POST("/weddings/{wid}/invitations", {
                  params: { path: { wid: w.id } },
                  body: { email },
                }),
              );
              setLink(location.origin + "/#invite=" + invite.token);
            });
          }}
        >
          <label>
            Partner’s email
            <input type="email" name="email" required />
          </label>
          <button className="secondary" disabled={busy}>
            <Link2 size={16} /> Create invitation link
          </button>
        </form>
        {link && (
          <label>
            Share this link with your partner within 48 hours
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
        )}
      </section>
    </div>
  );
}
