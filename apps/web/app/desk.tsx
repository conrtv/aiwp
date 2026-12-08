import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Models, PlannerClient } from "@aisle/api-client";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCheck,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Clock3,
  Feather,
  Flower2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Settings2,
  Sparkles,
  UsersRound,
} from "lucide-react";
import {
  Brand,
  categories,
  result,
  states,
  when,
  type Run,
  type Workspace,
} from "./shared";
import { ProfileForm } from "./profile";
import { Plan, Review } from "./review";
import { Photography, PhotoOverview } from "./photography";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Wedding profile", icon: Settings2 },
  { name: "Our plan", icon: BookOpen },
  { name: "Photography", icon: Camera },
  { name: "Activity", icon: Clock3 },
] as const;
type Tab = (typeof navigation)[number]["name"];
type Props = {
  wid: string;
  api: PlannerClient;
  run: Run;
  busy: boolean;
  feedback: ReactNode;
  refreshKey: number;
  email: string;
  weddings: Models["Wedding"][];
  switchWedding: (id: string) => void;
  signOut: () => void;
};
export function Desk({
  wid,
  api,
  run,
  busy,
  feedback,
  refreshKey,
  email,
  weddings,
  switchWedding,
  signOut,
}: Props) {
  const [tab, setTab] = useState<Tab>("Overview"),
    [w, setW] = useState<Workspace | null>(null);
  const [loadError, setLoadError] = useState(""),
    [saved, setSaved] = useState("");
  const serial = useRef(0);
  const [lastVisit] = useState(() =>
    localStorage.getItem("visit:" + email + wid),
  );
  useEffect(() => {
    localStorage.setItem("visit:" + email + wid, new Date().toISOString());
  }, [email, wid]);
  const load = useCallback(async () => {
    const n = ++serial.current;
    try {
      const data = await result(
        api.GET("/weddings/{wid}", { params: { path: { wid } } }),
      );
      if (serial.current === n) {
        setW(data);
        setLoadError("");
      }
    } catch (e) {
      if (serial.current === n)
        setLoadError(
          e instanceof Error ? e.message : "Unable to load your workspace.",
        );
    }
  }, [api, wid]);
  useEffect(() => {
    void load();
    return () => {
      serial.current++;
    };
  }, [load, refreshKey]);
  useEffect(() => {
    const id = setInterval(
      () => {
        if (document.visibilityState === "visible") void load();
      },
      [w?.jobs[0]?.state, w?.photography?.state].some(
        (state) => state === "queued" || state === "running",
      )
        ? 1500
        : 12000,
    );
    return () => clearInterval(id);
  }, [load, w?.jobs, w?.photography?.state]);
  const perform: Run = (action) =>
    run(async () => {
      setSaved("");
      await action();
      await load();
      setSaved("Workspace updated.");
    });
  const job = w?.jobs[0],
    active =
      job &&
      ["queued", "running", "ready_for_review", "needs_input"].includes(
        job.state,
      );
  const changeTab = (t: Tab) => {
    setTab(t);
    setSaved("");
  };
  const activity = (limit: number) =>
    w?.activity.slice(0, limit).map((a) => (
      <li key={a.id}>
        <span className="timeline-dot" />
        <div>
          <strong>{a.detail}</strong>
          <small>
            {a.actor} · {when(a.created_at)}
            {lastVisit && new Date(a.created_at) > new Date(lastVisit)
              ? " · New since your visit"
              : ""}
          </small>
        </div>
      </li>
    ));
  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <div className="side-rule" />
        <nav aria-label="Workspace">
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              onClick={() => changeTab(name)}
              aria-current={tab === name ? "page" : undefined}
            >
              <Icon size={19} />
              {name}
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <span>{email}</span>
          <button onClick={signOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <main className="desk">
        <header className="desk-head">
          <span>
            <Flower2 size={16} /> Wedding workspace
          </span>
          {weddings.length > 1 ? (
            <select
              aria-label="Switch wedding"
              value={wid}
              onChange={(e) => switchWedding(e.target.value)}
            >
              {weddings.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          ) : (
            <span>{w?.name}</span>
          )}
        </header>
        <div className="content">
          {feedback}
          {loadError && (
            <div className="alert" role="alert">
              {loadError} <button onClick={load}>Try again</button>
            </div>
          )}
          {saved && (
            <p className="notice" role="status">
              {saved}
            </p>
          )}
          {!w ? (
            <p role="status">Opening workspace…</p>
          ) : (
            <>
              <p className="eyebrow">
                <span />
                {w.name}
              </p>
              <h1>
                {tab === "Overview" ? (
                  <>
                    The planning <em>desk.</em>
                  </>
                ) : tab === "Our plan" ? (
                  <>
                    Our <em>plan.</em>
                  </>
                ) : tab === "Photography" ? (
                  <>
                    Photography <em>desk.</em>
                  </>
                ) : tab === "Wedding profile" ? (
                  <>
                    Wedding <em>profile.</em>
                  </>
                ) : (
                  <>
                    Workspace <em>activity.</em>
                  </>
                )}
              </h1>
              {tab === "Overview" && (
                <>
                  <section className="hero-panel">
                    <div>
                      <p className="eyebrow">
                        <Feather size={15} /> Your planner
                      </p>
                      <h2>Build our wedding plan</h2>
                      <p>
                        Turn your wedding details into a prioritized checklist,
                        with timing and room for the decisions you’ve already
                        made.
                      </p>
                      {!active ? (
                        <button
                          disabled={busy}
                          className="light-button"
                          onClick={() =>
                            perform(async () => {
                              await result(
                                api.POST("/weddings/{wid}/jobs", {
                                  params: { path: { wid } },
                                  body: { request_id: crypto.randomUUID() },
                                }),
                              );
                            })
                          }
                        >
                          Build our wedding plan <ArrowRight size={16} />
                        </button>
                      ) : (
                        <span className="light-status">
                          <Clock3 size={15} />
                          {states[job.state]}
                        </span>
                      )}
                    </div>
                    <div aria-hidden="true" className="hero-emblem">
                      <Flower2 size={77} strokeWidth={0.8} />
                    </div>
                  </section>
                  <PhotoOverview w={w} open={() => changeTab("Photography")} />
                  <div className="overview-grid">
                    <section className="panel">
                      <p className="eyebrow">
                        <CircleHelp size={15} /> Your decisions
                      </p>
                      <h2>
                        {job?.state === "ready_for_review"
                          ? "Review your proposal"
                          : job?.state === "needs_input"
                            ? "A question for you"
                            : w.photography?.state === "ready_for_review"
                              ? "Choose photography inquiries"
                              : w.photography?.state === "needs_input"
                                ? "Complete the photography brief"
                                : "No decisions waiting"}
                      </h2>
                      {job?.state === "ready_for_review" ? (
                        <button
                          className="text-button"
                          onClick={() => changeTab("Our plan")}
                        >
                          Review {job.proposal?.tasks.length} suggested changes{" "}
                          <ChevronRight size={15} />
                        </button>
                      ) : job?.state === "needs_input" ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const booking = String(
                              new FormData(e.currentTarget).get("booking"),
                            ) as Models["Answer"]["booking"];
                            void perform(async () => {
                              await result(
                                api.POST("/weddings/{wid}/jobs/{jid}/answer", {
                                  params: { path: { wid, jid: job.id } },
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
                              {[...categories, "other"].map((x) => (
                                <option key={x}>{x}</option>
                              ))}
                            </select>
                          </label>
                          <button className="secondary" disabled={busy}>
                            Answer and resume
                          </button>
                        </form>
                      ) : w.photography?.state === "ready_for_review" ||
                        w.photography?.state === "needs_input" ? (
                        <button
                          className="text-button"
                          onClick={() => changeTab("Photography")}
                        >
                          Open photography decision <ChevronRight size={15} />
                        </button>
                      ) : (
                        <p>
                          Questions and proposals appear here when your planner
                          needs you.
                        </p>
                      )}
                    </section>
                    <section className="panel">
                      <p className="eyebrow">
                        <Sparkles size={15} /> Planner activity
                      </p>
                      <h2>{job ? states[job.state] : "Ready when you are"}</h2>
                      <p>
                        {job?.failure ||
                          (job?.state === "running" || job?.state === "queued"
                            ? "You can close this page while your planner works."
                            : job?.state === "completed"
                              ? "Your approved tasks are in the shared plan."
                              : job
                                ? "Build our wedding plan"
                                : "Add what you know, then delegate your first plan.")}
                      </p>
                      {job?.model && (
                        <small>
                          {job.model.startsWith("deterministic")
                            ? "Development planner · deterministic"
                            : job.model}
                        </small>
                      )}
                      {job?.state === "failed" && (
                        <button
                          className="secondary"
                          disabled={busy}
                          onClick={() =>
                            perform(async () => {
                              await result(
                                api.POST("/weddings/{wid}/jobs/{jid}/retry", {
                                  params: { path: { wid, jid: job.id } },
                                }),
                              );
                            })
                          }
                        >
                          Retry planning job
                        </button>
                      )}
                      {active && (
                        <button
                          className="text-button"
                          disabled={busy}
                          onClick={() =>
                            perform(async () => {
                              await result(
                                api.POST("/weddings/{wid}/jobs/{jid}/cancel", {
                                  params: { path: { wid, jid: job.id } },
                                }),
                              );
                            })
                          }
                        >
                          Cancel job
                        </button>
                      )}
                    </section>
                  </div>
                  <section className="panel profile-glance">
                    <div className="row">
                      <h2>Wedding details</h2>
                      <button
                        className="text-button"
                        onClick={() => changeTab("Wedding profile")}
                      >
                        Edit profile <ChevronRight size={14} />
                      </button>
                    </div>
                    <div className="facts">
                      <span>
                        <CalendarDays />
                        {w.profile.wedding_date ||
                          w.profile.season ||
                          "Date open"}
                      </span>
                      <span>
                        <MapPin />
                        {w.profile.location || "Location open"}
                      </span>
                      <span>
                        <UsersRound />
                        {w.profile.guests != null
                          ? w.profile.guests + " guests"
                          : "Guest count open"}
                      </span>
                    </div>
                  </section>
                  <section className="panel">
                    <div className="row">
                      <h2>Recent changes</h2>
                      <button
                        className="text-button"
                        onClick={() => changeTab("Activity")}
                      >
                        View activity <ChevronRight size={14} />
                      </button>
                    </div>
                    <ul className="timeline">{activity(3)}</ul>
                  </section>
                </>
              )}
              {tab === "Photography" && (
                <Photography {...{ w, api, busy, perform }} />
              )}
              {tab === "Wedding profile" && (
                <ProfileForm key={refreshKey} {...{ w, api, busy, perform }} />
              )}
              {tab === "Our plan" && (
                <div className="stack">
                  {job?.state === "ready_for_review" && (
                    <Review
                      key={job.id + ":" + job.updated_at}
                      {...{ w, api, job, perform, busy }}
                    />
                  )}
                  <div className="plan-summary">
                    <ClipboardList size={18} />
                    {w.tasks.length} tasks <span>·</span>
                    <CheckCheck size={18} />
                    {w.tasks.filter((t) => t.completed).length} complete
                  </div>
                  <Plan
                    {...{ w, api, perform, busy }}
                    openPhotography={() => changeTab("Photography")}
                  />
                </div>
              )}
              {tab === "Activity" && (
                <section className="panel">
                  <h2>Wedding journal</h2>
                  <ul className="timeline">{activity(150)}</ul>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
