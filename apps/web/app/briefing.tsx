import type { PlannerClient, Models } from "@aisle/api-client";
import { ArrowRight, Feather } from "lucide-react";
import { categories, result, type Workspace, type Run } from "./shared";
import type { Destination } from "./planner-request";
import { PhotoOverview } from "./photography";

export function Briefing({
  w,
  api,
  busy,
  perform,
  open,
  build,
}: {
  w: Workspace;
  api: PlannerClient;
  busy: boolean;
  perform: Run;
  open: (t: Destination) => void;
  build: () => void;
}) {
  const job = w.jobs[0],
    photo = w.photography;
  const isWorking = job && ["queued", "running"].includes(job.state);
  const openPhoto = () => open("Photography");
  const milestones = w.tasks.filter(
    (t) => !t.completed && !w.profile.completed?.includes(t.key),
  );
  let title = "Let’s bring your wedding to life.";
  let note =
    "I can put your first roadmap together from the details you’ve shared. You can review every suggestion before it joins your plan.";
  let label = "Build our wedding plan",
    act = build;
  if (job?.state === "needs_input") {
    title = "A quick question about your deposit.";
    note =
      "I want to leave the booking you’ve secured out of the remaining work.";
    label = "";
  } else if (job?.state === "ready_for_review") {
    title = w.stale_fields.length
      ? "Your wedding details have changed."
      : "Your wedding roadmap is ready.";
    note = w.stale_fields.length
      ? "Let’s refresh the proposal using your latest details before you approve it."
      : "I’ve put together your milestones and priorities. Take a look and tell me what feels right.";
    label =
      "Review " + (job.proposal?.tasks.length || 0) + " suggested changes";
    act = () => open("Our plan");
  } else if (
    photo &&
    ["ready_for_review", "needs_input", "failed", "waiting_external"].includes(
      photo.state,
    )
  ) {
    title =
      photo.state === "ready_for_review"
        ? "Your photographer shortlist is ready."
        : photo.state === "waiting_external"
          ? "You’re waiting for studio replies."
          : "Let’s revisit the photography brief.";
    note =
      photo.question ||
      photo.failure ||
      (photo.state === "waiting_external"
        ? "You recorded which studios you contacted. Their replies will arrive through the channel you used."
        : "I’ve gathered the sources and open questions so you can decide which studios to ask.");
    label = "Review photography";
    act = openPhoto;
  } else if (isWorking) {
    title =
      job.state === "queued"
        ? "Your roadmap is next."
        : "I’m preparing your roadmap.";
    note =
      "Your request is saved. You can leave and return here for the proposal.";
    label = "";
  } else if (job?.state === "failed") {
    title = "Your roadmap needs another try.";
    note = job.failure || "Your saved wedding details are ready to use again.";
    label = "Try preparing the roadmap again";
    act = () =>
      perform(async () => {
        await result(
          api.POST("/weddings/{wid}/jobs/{jid}/retry", {
            params: { path: { wid: w.id, jid: job.id } },
          }),
        );
      });
  } else if (w.profile.consultation_step && !job) {
    title = "Let’s pick up where we left off.";
    note =
      "Your confirmed answers are saved. We can continue with the next question when you’re ready.";
    label = "Continue consultation";
    act = () => open("Consultation");
  } else if (job?.state === "completed") {
    title = "Your wedding plan is in place.";
    const booked = w.profile.completed?.includes("venue");
    note =
      (booked ? "Your venue is already booked. " : "") +
      (milestones[0]
        ? "The next open milestone in your plan is “" +
          milestones[0].title +
          "”."
        : "There are no open milestones in your approved plan.");
    label = "See our plan";
    act = () => open("Our plan");
  }
  return (
    <>
      <section className="hero-panel">
        <div>
          <p className="eyebrow">
            <Feather size={16} /> A note from your planner
          </p>
          <h2>{title}</h2>
          <p>{note}</p>
          {label && (
            <button className="light-button" disabled={busy} onClick={act}>
              {label}
              <ArrowRight size={16} />
            </button>
          )}
          {job?.state === "needs_input" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const booking = String(
                  new FormData(e.currentTarget).get("booking"),
                ) as Models["Answer"]["booking"];
                void perform(async () => {
                  await result(
                    api.POST("/weddings/{wid}/jobs/{jid}/answer", {
                      params: { path: { wid: w.id, jid: job.id } },
                      body: { booking },
                    }),
                  );
                });
              }}
            >
              <label>
                {job.question}
                <select name="booking" required defaultValue="">
                  <option value="" disabled>
                    Select booking
                  </option>
                  {[...categories, "other"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <button className="light-button" disabled={busy}>
                Answer and resume
              </button>
            </form>
          )}
        </div>
      </section>
      <PhotoOverview w={w} open={openPhoto} />
      {isWorking && label && (
        <p className="notice">
          Your wedding roadmap is also in preparation. You can return when it’s
          ready.
        </p>
      )}
      {milestones.length > 0 && (
        <section className="panel">
          <h2>Upcoming milestones</h2>
          <ul className="milestones">
            {milestones.slice(0, 3).map((t) => (
              <li key={t.key}>
                <span>{t.title}</span>
                <small>
                  {t.due_date || t.weeks_before + " weeks before the wedding"}
                </small>
              </li>
            ))}
          </ul>
          <button className="text-button" onClick={() => open("Our plan")}>
            Open our plan <ArrowRight size={14} />
          </button>
        </section>
      )}
      <section className="panel profile-glance">
        <div className="row">
          <h2>Your wedding at a glance</h2>
          <button
            className="text-button"
            onClick={() => open("Wedding profile")}
          >
            Edit details
          </button>
        </div>
        <div className="facts">
          {[
            w.profile.wedding_date || w.profile.season || "Date open",
            w.profile.location,
            w.profile.guests == null ? null : w.profile.guests + " guests",
            w.profile.budget == null
              ? null
              : w.profile.currency +
                " " +
                w.profile.budget.toLocaleString() +
                " target",
            w.profile.completed?.includes("venue") && "Venue booked",
          ]
            .filter(Boolean)
            .map((v) => (
              <span key={String(v)}>{v}</span>
            ))}
        </div>
      </section>
      {job && (
        <details className="manage-roadmap">
          <summary>Roadmap options</summary>
          <p>
            {job.model?.startsWith("deterministic")
              ? "Prepared with the local development planner."
              : "Wedding roadmap"}
          </p>
          {["queued", "running", "ready_for_review", "needs_input"].includes(
            job.state,
          ) ? (
            <button
              className="text-button"
              disabled={busy}
              onClick={() =>
                perform(async () => {
                  await result(
                    api.POST("/weddings/{wid}/jobs/{jid}/cancel", {
                      params: { path: { wid: w.id, jid: job.id } },
                    }),
                  );
                })
              }
            >
              Cancel this roadmap request
            </button>
          ) : (
            <button className="text-button" disabled={busy} onClick={build}>
              Prepare a fresh roadmap
            </button>
          )}
        </details>
      )}
    </>
  );
}
