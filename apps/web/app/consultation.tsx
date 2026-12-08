import { useState, type FormEvent } from "react";
import type { PlannerClient } from "@aisle/api-client";
import { ArrowRight, Flower2 } from "lucide-react";
import {
  categories,
  result,
  type Profile,
  type Run,
  type Workspace,
} from "./shared";

type Step = NonNullable<Profile["consultation_step"]>;
const stages = [
  ["newly_engaged", "We just got engaged"],
  ["already_planning", "We’ve already started planning"],
  ["coming_up", "Our wedding is coming up soon"],
] as const;
const styleOptions = [
  "Romantic garden",
  "Classic elegance",
  "Modern minimalist",
  "Rustic countryside",
];
const questions: Record<Step, string> = {
  stage: "Where are you in your wedding planning journey?",
  bookings: "What have you already taken care of?",
  setting: "When and where are you picturing the day?",
  vision: "What do you imagine when you picture your wedding?",
  priorities: "What should I keep in mind?",
  budget: "How big a celebration are you imagining?",
  handoff: "Shall I put your first plan together?",
};

export function Consultation({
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
  // Hold the revision displayed with this question so a partner's edit cannot be overwritten.
  const [{ profile: p, revision }] = useState(() => ({
    profile: w.profile,
    revision: w.revision,
  }));
  const [requestId] = useState(() => crypto.randomUUID());
  const step = p.consultation_step!;
  const [stage, setStage] = useState(p.planning_stage);
  const [style, setStyle] = useState(p.aesthetic || "");
  const sequence: Step[] =
    stage === "already_planning" || stage === "coming_up"
      ? [
          "stage",
          "bookings",
          "setting",
          "budget",
          "priorities",
          "vision",
          "handoff",
        ]
      : [
          "stage",
          "vision",
          "priorities",
          "setting",
          "budget",
          "bookings",
          "handoff",
        ];
  const index = sequence.indexOf(step);
  function save(next: Step, patch: Partial<Profile> = {}) {
    return perform(async () => {
      await result(
        api.PUT("/weddings/{wid}/profile", {
          params: { path: { wid: w.id } },
          body: {
            revision,
            profile: { ...p, ...patch, consultation_step: next },
          },
        }),
      );
    });
  }
  function advance(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === "handoff") {
      void perform(async () => {
        await result(
          api.POST("/weddings/{wid}/jobs", {
            params: { path: { wid: w.id } },
            body: { request_id: requestId, consultation_revision: revision },
          }),
        );
      });
      return;
    }
    const data = new FormData(e.currentTarget);
    const str = (key: string) => String(data.get(key) || "").trim() || null;
    const number = (key: string) =>
      str(key) === null ? null : Number(str(key));
    let patch: Partial<Profile>;
    switch (step) {
      case "stage":
        patch = { planning_stage: stage };
        break;
      case "bookings":
        patch = {
          completed: categories.filter((k) => data.has(k)),
          decisions: str("decisions"),
        };
        break;
      case "setting":
        patch = {
          wedding_date: str("date"),
          season: str("season"),
          location: str("location"),
        };
        break;
      case "vision":
        patch = { aesthetic: style.trim() || null };
        break;
      case "priorities":
        patch = {
          priorities: str("priorities"),
          traditions: str("traditions"),
          delegation: str("delegation"),
        };
        break;
      case "budget":
        patch = {
          budget: number("budget"),
          guests: number("guests"),
          currency: str("currency") || "USD",
        };
        break;
    }
    void save(sequence[index + 1], patch);
  }
  return (
    <section className="consult panel">
      <p className="eyebrow">
        <Flower2 size={16} /> A note from your planner
      </p>
      {step === "stage" && (
        <p>
          Congratulations on your engagement! I’d love to hear about the two of
          you and take some planning off your hands.
        </p>
      )}
      <h2>{questions[step]}</h2>
      <form onSubmit={advance}>
        {step === "stage" && (
          <fieldset className="stage-options">
            <legend className="sr-only">Your planning stage</legend>
            {stages.map(([value, title]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="stage"
                  checked={stage === value}
                  onChange={() => setStage(value)}
                />
                {title}
              </label>
            ))}
          </fieldset>
        )}
        {step === "setting" && (
          <>
            <label>
              City or region
              <input
                name="location"
                maxLength={500}
                defaultValue={p.location || ""}
              />
            </label>
            <div className="form-grid">
              <label>
                Wedding date, if set
                <input
                  type="date"
                  min="1900-01-01"
                  name="date"
                  defaultValue={p.wedding_date || ""}
                />
              </label>
              <label>
                Season or rough timing
                <input
                  name="season"
                  maxLength={500}
                  defaultValue={p.season || ""}
                  placeholder="Autumn next year"
                />
              </label>
            </div>
          </>
        )}
        {step === "vision" && (
          <>
            <div className="style-choices">
              {styleOptions.map((option) => {
                const values = style
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                const active = values.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setStyle(
                        (active
                          ? values.filter((s) => s !== option)
                          : [...values, option]
                        )
                          .join(", ")
                          .slice(0, 500),
                      )
                    }
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            <label>
              Your vision, in your own words
              <textarea
                maxLength={500}
                value={style}
                onChange={(e) => setStyle(e.target.value)}
              />
            </label>
          </>
        )}
        {step === "priorities" && (
          <>
            <label>
              What matters most to you?
              <textarea
                name="priorities"
                maxLength={500}
                defaultValue={p.priorities || ""}
                placeholder="Candid photographs, a relaxed meal with everyone we love…"
              />
            </label>
            <label>
              Traditions, access needs or things to avoid
              <input
                name="traditions"
                maxLength={500}
                defaultValue={p.traditions || ""}
              />
            </label>
            <label>
              What would you most like to hand over?
              <input
                name="delegation"
                maxLength={500}
                defaultValue={p.delegation || ""}
              />
            </label>
          </>
        )}
        {step === "budget" && (
          <>
            <label>
              Estimated guests
              <input
                type="number"
                min="0"
                max="100000"
                name="guests"
                defaultValue={p.guests ?? ""}
              />
            </label>
            <div className="form-grid">
              <label>
                Target budget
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
                  maxLength={3}
                  pattern="[A-Z]{3}"
                  required
                  defaultValue={p.currency || "USD"}
                />
              </label>
            </div>
          </>
        )}
        {step === "bookings" && (
          <>
            <p>
              {stage === "coming_up"
                ? "Let’s start with what’s settled so we can focus on what still needs your attention."
                : "I’ll leave these out of the work I suggest."}
            </p>
            <fieldset className="checks">
              <legend>Confirmed bookings or finished plans</legend>
              {categories.map((k) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    name={k}
                    defaultChecked={p.completed?.includes(k)}
                  />
                  {k === "venue"
                    ? "Venue booked"
                    : k.charAt(0).toUpperCase() + k.slice(1)}
                </label>
              ))}
            </fieldset>
            <label>
              Other confirmed decisions
              <textarea
                name="decisions"
                maxLength={500}
                defaultValue={p.decisions || ""}
              />
            </label>
          </>
        )}
        {step === "handoff" && (
          <>
            <p>
              I’ll prepare milestones and priorities using what you’ve shared.
              You can leave while I work. You and your partner can review and
              edit the suggestions when you return.
            </p>
            <dl className="consult-summary">
              {[
                [
                  "The celebration",
                  [
                    p.wedding_date || p.season,
                    p.location,
                    p.guests == null ? null : p.guests + " guests",
                  ]
                    .filter(Boolean)
                    .join(" · "),
                ],
                ["Your vision", p.aesthetic],
                ["What matters most", p.priorities],
                ["Already arranged", p.completed?.join(", ")],
                [
                  "Budget",
                  p.budget == null
                    ? null
                    : p.currency + " " + p.budget.toLocaleString(),
                ],
                ["Keep in mind", p.traditions],
                ["You’d like help with", p.delegation],
              ]
                .filter(([, v]) => v)
                .map(([label, v]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
            <p>
              You’ll have the final say on bookings, contracts and payments.
              Photography inquiries are drafts for you to send.
            </p>
          </>
        )}
        <div className="consult-actions">
          <button
            className="primary"
            disabled={busy || (step === "stage" && !stage)}
          >
            {step === "handoff"
              ? "Build our wedding plan"
              : "Save and continue"}{" "}
            <ArrowRight size={16} />
          </button>
          {step !== "handoff" && (
            <button
              type="button"
              disabled={busy}
              className="text-button"
              onClick={() =>
                save(
                  step === "stage"
                    ? p.planning_stage && p.planning_stage !== "newly_engaged"
                      ? "bookings"
                      : "vision"
                    : sequence[index + 1],
                )
              }
            >
              Skip for now
            </button>
          )}
          {index > 0 && (
            <button
              type="button"
              disabled={busy}
              className="text-button"
              onClick={() => save(sequence[index - 1])}
            >
              Back
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
