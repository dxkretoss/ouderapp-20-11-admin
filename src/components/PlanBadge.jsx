import { Badge } from "@/components/ui";
import { PLAN_LABEL, STATE, planNote } from "@/lib/plan";

/** Current plan of a user: plan name, state and what is next. `sub` is the summary from list-users. */
export function PlanBadge({ sub }) {
  if (!sub) return <span className="text-ink-muted">—</span>;
  const [label, tone] = STATE[sub.state] ?? STATE.none;
  const note = planNote(sub);
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        {sub.plan ? <span className="text-[13px] font-semibold text-ink">{PLAN_LABEL[sub.plan]}</span> : null}
        <Badge tone={tone}>{label}</Badge>
      </div>
      <p className="mt-0.5 truncate text-xs text-ink-muted">{sub.covered_by_partner ? "Covered by the other parent" : note}</p>
    </div>
  );
}
