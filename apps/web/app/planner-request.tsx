import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import type { Workspace } from "./shared";

export type Destination =
  | "Home"
  | "Consultation"
  | "Photography"
  | "Our plan"
  | "Wedding profile"
  | "Activity";

export function PlannerRequest({
  w,
  open,
  build,
  busy,
}: {
  w: Workspace;
  open: (tab: Destination) => void;
  build: () => void;
  busy: boolean;
}) {
  const [request, setRequest] = useState("");
  const [reply, setReply] = useState<{
    text: string;
    next?: Destination;
    label?: string;
    create?: boolean;
  } | null>(null);
  function ask(e: FormEvent) {
    e.preventDefault();
    const words = request.toLowerCase().trim();
    if (!words) return;
    const plan = w.jobs[0],
      photo = w.photography;
    if (/\b(pay|send|email|contact|book|publish|schedule)\b/.test(words)) {
      setReply({
        text: "You handle sending, bookings and payments. I can prepare photography inquiries for your review and keep track of the studios you tell me you contacted.",
        next: "Photography",
        label: "View photography",
      });
    } else if (/photograph|photo shortlist|photo quote/.test(words)) {
      const booked = w.profile.completed?.includes("photography");
      setReply({
        text: booked
          ? "You’ve already recorded a photographer booking."
          : photo && !["completed", "canceled"].includes(photo.state)
            ? "Your photography search is saved. Let’s pick up with its latest results and questions."
            : "Let’s agree on the brief. I can use your wedding details, or begin with studios and quotes you already have.",
        next: "Photography",
        label: booked ? "View booking status" : "Open photography brief",
      });
    } else if (/budget|afford|spend/.test(words)) {
      setReply({
        text:
          (w.profile.budget == null
            ? "We haven’t set a target budget yet."
            : "Your target budget is " +
              w.profile.currency +
              " " +
              w.profile.budget.toLocaleString() +
              ".") +
          " I’d need confirmed commitments and payments to calculate what’s left.",
        next: "Wedding profile",
        label: "Review wedding details",
      });
    } else if (
      /what.*(next|forget|waiting|decision)|progress|update|ready|status/.test(
        words,
      )
    ) {
      const pending = w.tasks.filter(
        (t) => !t.completed && !w.profile.completed?.includes(t.key),
      );
      const waiting =
        photo?.state === "waiting_external"
          ? photo.candidates
              .filter((c) => c.contacted_at)
              .map((c) => c.name)
              .join(", ")
          : "";
      const status = [
        plan?.state === "ready_for_review" &&
          "Your roadmap is ready for review.",
        plan?.state === "needs_input" && plan.question,
        plan &&
          ["queued", "running"].includes(plan.state) &&
          "Your roadmap is in preparation.",
        photo?.state === "ready_for_review" &&
          "Your photographer shortlist is ready.",
        photo?.state === "needs_input" && photo.question,
        waiting &&
          "You recorded contact with " +
            waiting +
            ". Check your channel for replies.",
        pending[0] && "Your next open milestone is “" + pending[0].title + "”.",
      ]
        .filter(Boolean)
        .join(" ");
      setReply({
        text:
          status ||
          "There are no open decisions recorded. Your home has the next step for this wedding.",
        next: "Home",
        label: "Open our briefing",
      });
    } else if (
      /plan|roadmap|timeline/.test(words) &&
      /build|prepare|create|start|review|our plan|roadmap/.test(words)
    ) {
      if (w.profile.consultation_step && !plan)
        setReply({
          text: "We can pick up your consultation where you left off and prepare a roadmap from your answers.",
          next: "Consultation",
          label: "Continue consultation",
        });
      else if (
        !plan ||
        ["completed", "failed", "canceled"].includes(plan.state)
      )
        setReply({
          text: "I can prepare a roadmap using your saved details and existing decisions. You’ll review it before anything changes in your plan.",
          label: "Prepare our roadmap",
          create: true,
        });
      else
        setReply({
          text:
            plan.state === "ready_for_review"
              ? "Your roadmap is ready. You can review the timing and choose what to approve."
              : "Your roadmap is already under way. Your home shows the current step.",
          next: plan.state === "ready_for_review" ? "Our plan" : "Home",
          label: "Open my roadmap",
        });
    } else {
      setReply({
        text: "I can prepare your wedding roadmap, start a photographer shortlist, or check what needs your decision. Which would help most?",
      });
    }
  }
  return (
    <section className="planner-request">
      <form onSubmit={ask}>
        <label htmlFor="planner-request">
          What can I take care of for you?
        </label>
        <div>
          <input
            id="planner-request"
            value={request}
            maxLength={500}
            onChange={(e) => {
              setRequest(e.target.value);
              setReply(null);
            }}
            placeholder="Find our photographer"
            required
          />
          <button
            className="primary"
            aria-label="Ask your planner"
            disabled={busy}
          >
            <ArrowRight size={18} />
          </button>
        </div>
      </form>
      {reply && (
        <div className="request-answer" role="status">
          <p>{reply.text}</p>
          {reply.label && (
            <button
              type="button"
              className="text-button"
              disabled={busy}
              onClick={() => {
                if (reply.create) build();
                else if (reply.next) open(reply.next);
                setReply(null);
                setRequest("");
              }}
            >
              {reply.label} <ArrowRight size={14} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
