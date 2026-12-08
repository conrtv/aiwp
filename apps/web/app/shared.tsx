import type { Models } from "@aisle/api-client";
import { Flower2 } from "lucide-react";

export type Workspace = Models["Workspace"];
export type Job = Models["Job"];
export type Profile = Models["Profile"];
export type Key = Models["Draft"]["key"];
export const categories: Key[] = [
  "budget",
  "guests",
  "venue",
  "photography",
  "catering",
  "ceremony",
  "music",
  "invitations",
];
export const states: Record<Job["state"], string> = {
  queued: "Queued",
  running: "In progress",
  needs_input: "Question for you",
  ready_for_review: "Ready for review",
  completed: "Approved",
  failed: "Needs a retry",
  canceled: "Canceled",
};
export const when = (s: string) =>
  new Date(s).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export function Brand() {
  return (
    <span className="brand">
      <Flower2 aria-hidden="true" strokeWidth={1.4} /> <span>AI Wedding Planner</span>
    </span>
  );
}
export type Run = (action: () => Promise<void>) => Promise<void>;
export async function result<T>(
  request: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const r = await request;
  if (!r.response.ok || r.data === undefined) {
    const e = r.error as { detail?: unknown } | undefined;
    throw Error(
      typeof e?.detail === "string"
        ? e.detail
        : "The request could not be completed. Please try again.",
    );
  }
  return r.data;
}
