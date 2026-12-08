import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Models, PlannerClient } from "@aisle/api-client";
import {
  BookOpen,
  Camera,
  ChevronRight,
  ClipboardList,
  CheckCheck,
  Clock3,
  Feather,
  Flower2,
  LogOut,
  Settings2,
} from "lucide-react";
import { Brand, result, when, type Run, type Workspace } from "./shared";
import { ProfileForm } from "./profile";
import { Plan, Review } from "./review";
import { Consultation } from "./consultation";
import { Briefing } from "./briefing";
import { PlannerRequest, type Destination } from "./planner-request";
import { Photography } from "./photography";

const navigation = [
  { name: "Home", icon: Feather },
  { name: "Wedding profile", icon: Settings2 },
  { name: "Our plan", icon: BookOpen },
  { name: "Photography", icon: Camera },
  { name: "Activity", icon: Clock3 },
] as const;
type Tab = Destination;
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
function weddingHeading(date?: string | null, season?: string | null) {
  if (!date) return season || "Your wedding";
  const today = new Date();
  const todayDay = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const days = Math.round(
    (Date.parse(date + "T00:00:00Z") - todayDay) / 86400000,
  );
  const formatted = new Date(date + "T12:00:00").toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return days === 0
    ? "Your wedding day"
    : days > 0
      ? formatted + " · " + days + " days to go"
      : formatted;
}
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
  const [chosenTab, setTab] = useState<Tab | null>(null),
    [w, setW] = useState<Workspace | null>(null);
  const [loadError, setLoadError] = useState(""),
    [saved, setSaved] = useState("");
  const serial = useRef(0);
  const [loadedRefreshKey, setLoadedRefreshKey] = useState(refreshKey);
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
        setLoadedRefreshKey(refreshKey);
        setLoadError("");
      }
    } catch (e) {
      if (serial.current === n)
        setLoadError(
          e instanceof Error ? e.message : "Unable to load your workspace.",
        );
    }
  }, [api, wid, refreshKey]);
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
      setSaved("Changes saved.");
    });
  const job = w?.jobs[0];
  const consultationOpen = Boolean(
    w?.profile.consultation_step && !w?.jobs.length,
  );
  const tab =
    chosenTab === "Consultation" && !consultationOpen
      ? "Home"
      : (chosenTab ?? (consultationOpen ? "Consultation" : "Home"));
  const build = () =>
    perform(async () => {
      await result(
        api.POST("/weddings/{wid}/jobs", {
          params: { path: { wid } },
          body: { request_id: crypto.randomUUID() },
        }),
      );
    });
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
            <Flower2 size={16} /> Your personal planner
          </span>
          {w && tab !== "Consultation" && (
            <a className="text-button" href="#planner-request">
              Ask your planner
            </a>
          )}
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
          ) : null}
        </header>
        <div className="content">
          {feedback}
          {loadError && (
            <div className="alert" role="alert">
              {loadError} <button onClick={load}>Try again</button>
            </div>
          )}
          {saved && (
            <p className="saved-status" role="status">
              {saved}
            </p>
          )}
          {!w ? (
            <p role="status">Opening workspace…</p>
          ) : (
            <>
              <p className="eyebrow">
                <span />
                {tab === "Home"
                  ? weddingHeading(w.profile.wedding_date, w.profile.season)
                  : w.name}
              </p>
              <h1>
                {tab === "Home"
                  ? w.name
                  : tab === "Consultation"
                    ? "Meet your planner."
                    : tab === "Photography"
                      ? "Your photographer."
                      : tab === "Activity"
                        ? "Wedding journal."
                        : tab + "."}
              </h1>
              {tab === "Consultation" && w.profile.consultation_step && (
                <Consultation
                  key={w.profile.consultation_step + ":" + loadedRefreshKey}
                  {...{ w, api, busy, perform }}
                />
              )}

              {tab === "Home" && (
                <>
                  <Briefing
                    {...{ w, api, busy, perform, build }}
                    open={changeTab}
                  />
                  <section className="panel">
                    <div className="row">
                      <h2>Recently handled</h2>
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
                <ProfileForm
                  key={loadedRefreshKey}
                  {...{ w, api, busy, perform }}
                />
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
              {tab !== "Consultation" && (
                <PlannerRequest {...{ w, busy, build }} open={changeTab} />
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
