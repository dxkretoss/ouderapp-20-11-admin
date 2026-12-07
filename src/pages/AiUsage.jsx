import { useMemo, useState } from "react";
import { Bot, MessageSquareText, RefreshCw, Sparkles, Users as UsersIcon } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { errorText } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { BreakdownBars } from "@/components/charts";
import { Button, Card, Empty, ErrorBox, PageHeader, Select, Skeleton, StatCard } from "@/components/ui";

/** Feature ids as counted by the app (requireAiUser) -> readable names. Unknown ids are shown as they are. */
const FEATURES = {
  "co-chat": ["Talk with Co", "Sparren met Co"],
  coach: ["Writing help", "Rewrite a message in Messages"],
  tone: ["Tone check", "Checks the tone while a parent writes a message"],
  assistant: ["Ask Co", "The assistant in the page headers"],
  transcribe: ["Voice to text", "Speech typed out for the assistant"],
  summary: ["Conversation summary", "Summary of a conversation in Messages"],
  receipt: ["Read a receipt", "Receipt photo becomes a cost item"],
  "letter-photo": ["Letter photo", "Photo of a letter becomes an agenda suggestion"],
  "school-letter": ["Letter text", "Pasted school letter becomes agenda suggestions"],
  "school-message": ["Message to school", "Draft of a message to the school"],
  "parenting-plan": ["Parenting plan", "Agreements read from a parenting plan"],
};
const label = (f) => FEATURES[f]?.[0] ?? f;
const monthLabel = (m) => new Date(`${m}-01T12:00:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

export default function AiUsage() {
  const [range, setRange] = useState(6);
  const q = useApi("ai-usage", { months: range });
  const d = q.data;

  // Rows = features (most used first over the range), columns = months (newest first).
  const table = useMemo(() => {
    if (!d) return null;
    const byKey = new Map(d.rows.map((r) => [`${r.month}|${r.feature}`, r]));
    const sums = new Map();
    for (const r of d.rows) sums.set(r.feature, (sums.get(r.feature) ?? 0) + r.requests);
    const features = [...sums.keys()].sort((a, b) => sums.get(b) - sums.get(a));
    return { features, sums, cell: (m, f) => byKey.get(`${m}|${f}`) };
  }, [d]);

  const now = d?.totals[0];
  const thisMonth = d ? d.rows.filter((r) => r.month === d.months[0]).sort((a, b) => b.requests - a.requests) : [];

  return (
    <>
      <PageHeader title="AI usage" subtitle="How often Co and the AI helpers are used, per feature and per month. Counts only: no texts, photos or names."
        actions={<>
          <Select aria-label="Period" value={range} onChange={(e) => setRange(Number(e.target.value))} className="w-40">
            <option value={3}>Last 3 months</option>
            <option value={6}>Last 6 months</option>
            <option value={12}>Last 12 months</option>
          </Select>
          <Button variant="secondary" icon={RefreshCw} loading={q.loading && !!d} onClick={q.reload}>Refresh</Button>
        </>} />

      {q.error ? <ErrorBox message={errorText(q.error)} onRetry={q.reload} /> : null}

      {!d ? (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[118px] rounded-[22px]" />)}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard icon={Sparkles} label="AI requests this month" value={formatNumber(now?.requests)} hint={monthLabel(d.months[0])} />
            <StatCard icon={UsersIcon} label="Parents using AI this month" value={formatNumber(now?.users)} hint="Different parents, all features" />
            <StatCard icon={Bot} label="Most used this month" value={thisMonth[0] ? label(thisMonth[0].feature) : "-"} hint={thisMonth[0] ? `${formatNumber(thisMonth[0].requests)} requests` : "No requests yet"} />
            <StatCard icon={MessageSquareText} label="Last month" value={formatNumber(d.totals[1]?.requests)} hint={d.totals[1] ? `${monthLabel(d.totals[1].month)} · ${formatNumber(d.totals[1].users)} parents` : ""} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card padded={false} title="Requests per feature per month" subtitle="Each cell: requests, and below it the number of different parents">
                {table.features.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-[13px]">
                      <thead className="border-b border-line text-xs text-ink-muted">
                        <tr>
                          <th className="px-5 py-2.5 font-medium">Feature</th>
                          {d.months.map((m) => <th key={m} className="px-3 py-2.5 text-right font-medium">{monthLabel(m)}</th>)}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {table.features.map((f) => (
                          <tr key={f}>
                            <td className="px-5 py-3">
                              <p className="font-medium text-ink">{label(f)}</p>
                              {FEATURES[f] ? <p className="text-xs text-ink-muted">{FEATURES[f][1]}</p> : null}
                            </td>
                            {d.months.map((m) => {
                              const c = table.cell(m, f);
                              return (
                                <td key={m} className="px-3 py-3 text-right tabular-nums">
                                  {c ? <><span className="font-semibold text-ink">{formatNumber(c.requests)}</span><span className="block text-xs text-ink-muted">{formatNumber(c.users)} {c.users === 1 ? "parent" : "parents"}</span></> : <span className="text-ink-muted">0</span>}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t border-line-strong text-[13px]">
                        <tr>
                          <td className="px-5 py-3 font-semibold">Total</td>
                          {d.totals.map((t) => (
                            <td key={t.month} className="px-3 py-3 text-right tabular-nums">
                              <span className="font-semibold">{formatNumber(t.requests)}</span>
                              <span className="block text-xs text-ink-muted">{formatNumber(t.users)} {t.users === 1 ? "parent" : "parents"}</span>
                            </td>
                          ))}
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : <Empty icon={Sparkles} title="No AI requests yet" text="Counting started when this feature was deployed. Earlier months have no figures." />}
              </Card>
            </div>
            <Card title={`This month by feature`} subtitle={monthLabel(d.months[0])}>
              {thisMonth.length ? <BreakdownBars items={thisMonth.map((r) => ({ label: label(r.feature), value: r.requests }))} /> : <Empty compact icon={Sparkles} title="No requests this month yet" />}
            </Card>
          </div>
          <p className="mt-4 text-xs text-ink-muted">A request is counted when it passes the per-parent limit (20 per minute, 300 per day). Requests refused by that limit or by the subscription are not counted. Months follow Dutch time.</p>
        </>
      )}
    </>
  );
}
