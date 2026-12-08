"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import { plannerClient, type Models } from "@aisle/api-client";
import { ArrowRight, BookOpen, Check, Feather, Flower2 } from "lucide-react";
import { Brand, result, type Run } from "./shared";
import { Desk } from "./desk";

const authUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const auth = authUrl && authKey ? createClient(authUrl, authKey) : null;
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

function Folio() {
  return (
    <aside className="folio" aria-label="Wedding planning folio">
      <div className="folio-shadow">
        <div className="folio-cover">
          <div className="cover-frame">
            <Flower2 size={58} strokeWidth={0.85} />
            <span className="cover-title">
              Our wedding
              <br />
              <i>plan</i>
            </span>
            <span className="cover-rule" />
            <span className="cover-sign">AI Wedding Planner</span>
          </div>
        </div>
        <div className="ribbon" />
      </div>
      <div className="paper-slip">
        <Feather size={23} />
        <span>Planning notes</span>
        <i />
        <i />
        <i />
      </div>
    </aside>
  );
}

export default function Page() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [signup, setSignup] = useState(false),
    [ticket, setTicket] = useState("");
  const [list, setList] = useState<Models["Wedding"][] | null>(null),
    [wid, setWid] = useState("");
  const [reload, setReload] = useState(0);
  const api = useMemo(
    () => plannerClient(apiUrl, session?.access_token),
    [session?.access_token],
  );
  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1)).get(
      "invite",
    );
    if (fragment) {
      sessionStorage.setItem("partner-invitation", fragment);
      window.history.replaceState(null, "", window.location.pathname);
    }
    setTicket(sessionStorage.getItem("partner-invitation") || "");
    if (!auth) {
      setReady(true);
      return;
    }
    const { data } = auth.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setReady(true);
      if (!s) {
        setList(null);
        setWid("");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    result(api.GET("/weddings"))
      .then((rows) => {
        if (active) {
          setList(rows);
          setWid((old) =>
            rows.some((w) => w.id === old) ? old : rows[0]?.id || "",
          );
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [api, userId, reload]);
  const run: Run = useCallback(async (action) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to connect. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }, []);
  const feedback = (
    <>
      {error && (
        <div className="alert" role="alert">
          {error}{" "}
          <button
            onClick={() => {
              setError("");
              setReload((v) => v + 1);
            }}
          >
            Refresh
          </button>
        </div>
      )}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
    </>
  );
  if (!ready)
    return (
      <main className="loading">
        <Brand />
        <p role="status">Opening your planner…</p>
      </main>
    );
  if (session && wid && !ticket)
    return (
      <Desk
        key={wid}
        {...{ api, wid, run, busy, feedback }}
        email={session.user.email || ""}
        refreshKey={reload}
        weddings={list || []}
        switchWedding={setWid}
        signOut={() =>
          run(async () => {
            await auth!.auth.signOut();
          })
        }
      />
    );
  return (
    <div className="welcome">
      <header>
        <Brand />
        {session && (
          <button
            className="text-button"
            onClick={() =>
              run(async () => {
                await auth!.auth.signOut();
              })
            }
          >
            Sign out
          </button>
        )}
      </header>
      <main className="welcome-main">
        <section className="welcome-copy">
          <p className="eyebrow">
            <span /> Your wedding workspace
          </p>
          <h1>
            {session ? (
              ticket ? (
                <>
                  Join your
                  <br />
                  <em>partner.</em>
                </>
              ) : (
                <>
                  Your wedding
                  <br />
                  <em>starts here.</em>
                </>
              )
            ) : (
              <>
                Your planning
                <br />
                <em>desk.</em>
              </>
            )}
          </h1>
          <p className="intro">
            {session
              ? ticket
                ? "Accept the invitation to share a wedding profile, decisions, and plan."
                : "Give your shared workspace a name. You can start with as little as a season in mind."
              : "Build a shared wedding plan, shortlist photographers, and prepare the questions you want to ask them."}
          </p>
          {feedback}
          {!session ? (
            <form
              className="auth-form"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run(async () => {
                  if (!auth)
                    throw Error(
                      "Configure the public Supabase URL and key in .env, then restart the web app.",
                    );
                  const credentials = {
                    email: String(f.get("email")).trim(),
                    password: String(f.get("password")),
                  };
                  const r = signup
                    ? await auth.auth.signUp(credentials)
                    : await auth.auth.signInWithPassword(credentials);
                  if (r.error) throw r.error;
                  if (!r.data.session)
                    setNotice(
                      "Check your email to confirm your account, then sign in.",
                    );
                });
              }}
            >
              <div className="tabs" aria-label="Account action">
                {["Sign in", "Create account"].map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    className={signup === !!i ? "active" : ""}
                    aria-pressed={signup === !!i}
                    onClick={() => {
                      setSignup(!!i);
                      setError("");
                      setNotice("");
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete={signup ? "new-password" : "current-password"}
                  minLength={signup ? 8 : 1}
                  required
                />
              </label>
              <button className="primary" disabled={busy}>
                {busy
                  ? "Please wait…"
                  : signup
                    ? "Create your account"
                    : "Sign in to your desk"}
                <ArrowRight size={17} />
              </button>
            </form>
          ) : ticket ? (
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const w = await result(
                    api.POST("/invitations/redeem", {
                      body: { token: ticket },
                    }),
                  );
                  sessionStorage.removeItem("partner-invitation");
                  setTicket("");
                  setWid(w.id);
                  setReload((v) => v + 1);
                })
              }
            >
              <Check size={16} /> Accept partner invitation
            </button>
          ) : list === null ? (
            <p role="status">Loading your weddings…</p>
          ) : (
            <form
              className="auth-form"
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(new FormData(e.currentTarget).get("name"));
                void run(async () => {
                  const w = await result(
                    api.POST("/weddings", { body: { name } }),
                  );
                  setList([...(list || []), w]);
                  setWid(w.id);
                });
              }}
            >
              <label>
                Wedding name
                <input
                  name="name"
                  maxLength={100}
                  placeholder="e.g. Rowan & Jules"
                  required
                />
              </label>
              <button className="primary" disabled={busy}>
                <BookOpen size={17} /> Create wedding workspace
              </button>
            </form>
          )}
          {session && ticket && (
            <button
              className="text-button"
              onClick={() => {
                sessionStorage.removeItem("partner-invitation");
                setTicket("");
              }}
            >
              Return to my weddings
            </button>
          )}
        </section>
        <Folio />
      </main>
    </div>
  );
}
