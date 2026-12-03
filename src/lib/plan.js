import { formatDate } from "@/lib/format";

/** Label and badge tone for a subscription state (never colour alone: the label always says it). */
export const STATE = {
  trialing: ["Free trial", "info"],
  active: ["Active", "good"],
  cancelled_in_period: ["Cancelled", "warn"],
  read_only: ["Read-only", "warn"],
  closed: ["Closed", "bad"],
  none: ["No plan", "neutral"],
};
export const PLAN_LABEL = { family: "Family", solo: "Solo" };
export const INTERVAL_LABEL = { month: "Monthly", year: "Yearly" };
export const euro = (cents) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" }).format((cents ?? 0) / 100);

/** One-line "what is next" for a plan summary. */
export function planNote(p) {
  if (!p) return "";
  if (p.state === "trialing") return `Trial ends ${formatDate(p.trial_ends_at)}`;
  if (p.state === "active") return p.period_end ? `Renews ${formatDate(p.period_end)}` : "";
  if (p.state === "cancelled_in_period") return `Ends ${formatDate(p.period_end)}`;
  if (p.state === "read_only") return p.read_only_reason === "solo_coparent" ? "Payer has a Solo plan" : "Paid period ended";
  return "";
}
