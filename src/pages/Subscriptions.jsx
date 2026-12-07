import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CalendarClock, CircleDollarSign, Hourglass, RefreshCw, Repeat, TrendingDown, Users as UsersIcon, BadgeEuro } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { errorText } from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/format";
import { INTERVAL_LABEL, PLAN_LABEL, STATE, euro } from "@/lib/plan";
import { Avatar, Badge, Button, Card, Empty, ErrorBox, PageHeader, Pagination, Select, Skeleton, StatCard } from "@/components/ui";

const FILTERS = [["all", "All"], ["trialing", "Free trial"], ["active", "Active"], ["cancelled_in_period", "Cancelled"], ["past_due", "Payment issue"], ["read_only", "Read-only"], ["closed", "Closed"]];
const PAGE_SIZE = 20;

/** Revenue per month: thin bars on one baseline, value on hover (title) and in the visually hidden table. */
function RevenueBars({ data }) {
  const max = Math.max(1, ...data.map((d) => d.cents));
  return (
    <div>
      <div className="flex h-44 items-end gap-2" role="img" aria-label="Revenue per month">
        {data.map((d) => (
          <div key={d.month} className="flex h-full flex-1 flex-col justify-end" title={`${d.month}: ${euro(d.cents)}`}>
            <div className="w-full rounded-t-[4px] bg-chart" style={{ height: `${Math.max(d.cents ? 3 : 0, (d.cents / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 text-[11px] text-ink-muted">{data.map((d) => <span key={d.month} className="flex-1 text-center">{d.month.slice(5)}</span>)}</div>
      <table className="sr-only"><tbody>{data.map((d) => <tr key={d.month}><td>{d.month}</td><td>{euro(d.cents)}</td></tr>)}</tbody></table>
    </div>
  );
}

export default function Subscriptions() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const state = params.get("state") ?? "all";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const set = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (!v || v === "all" || (k === "page" && v === 1)) next.delete(k); else next.set(k, String(v)); }
    setParams(next, { replace: true });
  };
  const ov = useApi("subscription-overview");
  const list = useApi("list-subscriptions", { state: state === "all" ? undefined : state, page, page_size: PAGE_SIZE });
  const o = ov.data;
  const rows = list.data?.subscriptions ?? [];
  const reload = () => { ov.reload(); list.reload(); };

  return (
    <>
      <PageHeader title="Subscriptions" subtitle="Plans, renewals, cancellations and revenue. Payments come from Stripe through RevenueCat."
        actions={<Button variant="secondary" icon={RefreshCw} loading={(ov.loading && !!o) || (list.loading && !!list.data)} onClick={reload}>Refresh</Button>} />

      {ov.error ? <ErrorBox message={errorText(ov.error)} onRetry={ov.reload} /> : null}
      {o && !o.enforce ? <p className="mb-5 rounded-[18px] border border-warn/20 bg-warn-soft px-4 py-3 text-[13px] text-warn" role="status">Plans are not enforced yet: every user still has full access. Turn on <b>enforce</b> in billing settings to start requiring a plan.</p> : null}

      {!o ? (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[118px] rounded-[22px]" />)}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard icon={BadgeEuro} label="Monthly recurring revenue" value={euro(o.mrr_cents)} hint="Paying subscriptions, yearly plans spread over 12 months" />
            <StatCard icon={Hourglass} label="In free trial" value={formatNumber(o.counts.trialing)} hint="Not charged yet" />
            <StatCard icon={UsersIcon} label="Paying" value={formatNumber(o.counts.active + o.counts.cancelled_in_period)} hint={`Family ${formatNumber(o.by_plan.family)} · Solo ${formatNumber(o.by_plan.solo)}`} />
            <StatCard icon={CalendarClock} label="Renewals, next 30 days" value={formatNumber(o.renewals_next_30_days)} hint="Trials that start paying count too" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard icon={TrendingDown} label="Cancelled, still running" value={formatNumber(o.cancel_scheduled)} hint="Access until the paid period ends" />
            <StatCard icon={Repeat} label="Cancellations, last 30 days" value={formatNumber(o.cancelled_last_30_days)} />
            <StatCard icon={CircleDollarSign} label="Payment issues" value={formatNumber(o.counts.past_due)} hint="Last payment failed" />
            <StatCard icon={UsersIcon} label="Read-only / closed" value={`${formatNumber(o.counts.read_only)} / ${formatNumber(o.counts.closed)}`} hint="Paid period over" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card title="Revenue per month" subtitle="Purchases and renewals, last 12 months (from the payment events)">
                <RevenueBars data={o.revenue_per_month} />
              </Card>
            </div>
            <Card title="Prices" subtitle="Charged in euro, VAT shown at checkout">
              <ul className="space-y-2.5 text-[13px]">
                {o.plans.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3">
                    <span className="font-medium">{PLAN_LABEL[p.plan]} · {INTERVAL_LABEL[p.interval]}</span>
                    <span className="tabular-nums text-ink-soft">{euro(p.price_cents)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}

      <div className="mt-6">
        <Card padded={false}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <p className="text-[15px] font-semibold">All subscriptions</p>
            <Select aria-label="State" value={state} onChange={(e) => set({ state: e.target.value, page: 1 })} className="w-48">
              {FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </div>
          {list.error ? <div className="p-4"><ErrorBox message={errorText(list.error)} onRetry={list.reload} /></div> : null}
          {!list.data && list.loading ? <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div> : null}
          {list.data ? (rows.length ? (
            <div className={`overflow-x-auto transition-opacity ${list.loading ? "opacity-60" : ""}`}>
              <table className="w-full min-w-[900px] text-left text-[13px]">
                <thead className="border-b border-line text-xs text-ink-muted">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Paying parent</th>
                    <th className="px-3 py-2.5 font-medium">Plan</th>
                    <th className="px-3 py-2.5 font-medium">State</th>
                    <th className="px-3 py-2.5 font-medium">Trial ends</th>
                    <th className="px-3 py-2.5 font-medium">Renews / ends</th>
                    <th className="px-3 py-2.5 font-medium">Source</th>
                    <th className="px-3 py-2.5 font-medium">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => {
                    const [label, tone] = STATE[r.state] ?? STATE.none;
                    return (
                      <tr key={r.id} onClick={() => navigate(`/users/${r.user_id}`)} className="cursor-pointer transition hover:bg-white/50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={r.name} email={r.email} id={r.user_id} size={32} />
                            <div className="min-w-0">
                              <Link to={`/users/${r.user_id}`} onClick={(e) => e.stopPropagation()} className="block max-w-[240px] truncate font-medium text-ink hover:underline">{r.name || "—"}</Link>
                              <p className="max-w-[240px] truncate text-xs text-ink-muted">{r.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">{PLAN_LABEL[r.plan]} · {INTERVAL_LABEL[r.interval]}</td>
                        <td className="px-3 py-3"><div className="flex flex-wrap gap-1"><Badge tone={tone}>{label}</Badge>{r.trial_only ? <Badge tone="neutral">Trial cancelled, never paid</Badge> : null}{r.past_due ? <Badge tone="bad">Payment issue</Badge> : null}</div></td>
                        <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{formatDate(r.trial_ends_at)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{r.trial_only ? "-" : r.state === "read_only" ? `Deleted ${formatDate(r.read_only_until)}` : formatDate(r.current_period_end)}</td>
                        <td className="px-3 py-3 capitalize text-ink-soft">{r.source}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{formatDate(r.created_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <Empty icon={CircleDollarSign} title={state === "all" ? "No subscriptions yet" : "No subscriptions in this state"} text="Subscriptions appear here after a parent starts a trial or pays." />) : null}
          {list.data && list.data.total > 0 ? <Pagination page={list.data.page} pageSize={list.data.page_size} total={list.data.total} onPage={(p) => set({ page: p })} /> : null}
        </Card>
      </div>
    </>
  );
}
