import { useState } from "react";
import { monitoring } from "../../services/monitoring.api";

export default function DeliveryStats({ id }) {
  const [days, setDays] = useState(7);
  const { currentData: data, isError, refetch } = monitoring.useDeliveryAnalyticsQuery(
    { id, days }, { pollingInterval: 30000, refetchOnMountOrArgChange: true }
  );
  if (isError) return <button className="primary" onClick={() => refetch()}>Retry analytics</button>;
  if (!data) return <div role="status" className="panel animate-pulse">Loading metrics…</div>;

  const peak = Math.max(1, ...data.series.map(row => row.count));
  const stats = [
    ["Events", data.events], ["Delivered", data.counts.delivered],
    ["Failed", data.counts.dead], ["In progress", data.inFlight],
    ["Success rate", data.successRate == null ? "—" : data.successRate + "%"],
  ];
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Monitoring</h1>
        <select className="rounded-lg border border-slate-200 bg-white p-2 text-sm"
          value={days} aria-label="Reporting window" onChange={e => setDays(Number(e.target.value))}>
          <option value="1">Today · UTC</option>
          <option value="7">Last 7 days · UTC</option>
          <option value="30">Last 30 days · UTC</option>
        </select>
      </div>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className="panel">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="mt-2 text-2xl font-bold tabular-nums">{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
      <div className="panel">
        <h2 className="font-semibold">Daily events</h2>
        <div className="mt-4 flex h-36 items-end gap-1 border-b border-slate-200 bg-linear-to-t from-indigo-50/70">
          {data.series.map(({ date, count }) => (
            <div key={date} className="group relative flex h-full flex-1 items-end justify-center"
              tabIndex={0} aria-label={date + ": " + count + " events"}>
              <div className="w-full max-w-16 rounded-t bg-indigo-500 group-hover:bg-indigo-700"
                style={{ height: (count / peak * 80) + "%" }} />
              <span className="absolute top-0 z-10 hidden whitespace-nowrap rounded bg-slate-900 p-1 text-xs text-white group-hover:block group-focus:block">
                {date.slice(5)} · {count}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>{data.series[0].date}</span>{days > 1 && <span>{data.series.at(-1).date}</span>}
        </div>
        <p className="mt-5 text-xs text-slate-600">Success rate uses delivered and failed records only.
          {" "}Skipped: {data.counts.skipped}. Updated {new Date(data.asOf).toLocaleTimeString()}.</p>
      </div>
      {data.backlog > 0 && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        {data.backlog} events awaiting endpoint matching across all dates. Check the worker if this persists.
      </p>}
    </section>
  );
}
