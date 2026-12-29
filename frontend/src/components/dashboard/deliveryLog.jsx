import { useState } from "react";
import { toast } from "react-hot-toast";
import { webhooks } from "../../services/webhooks.api";
import { monitoring } from "../../services/monitoring.api";
import Modal from "./modal.component";

const states = ["pending", "running", "retrying", "delivered", "dead", "skipped"];

export default function DeliveryLog({ id }) {
  const {data:targets=[]}=webhooks.useListWebhooksQuery(id);
  const [state, setState] = useState("");
  const [pages, setPages] = useState([]);
  const [selected, select] = useState(null);
  const [replay, request] = monitoring.useReplayDeliveryMutation();
  const { currentData: data, isError, refetch } = monitoring.useDeliveryHistoryQuery(
    { id, state, before: pages.at(-1) }, { pollingInterval: 15000, refetchOnMountOrArgChange: true }
  );

  async function confirm() {
    const result = await replay({ id, deliveryId: selected });
    select(null);
    if (result.error) toast.error("Retry unavailable. Check the latest status.");
    else {
      setPages([]);
      setState("");
      toast.success("Delivery queued");
    }
  }

  return (
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Deliveries · all dates</h2>
        <select aria-label="Delivery status" className="rounded-lg border border-slate-200 p-2 text-sm"
          value={state} onChange={e => { setState(e.target.value); setPages([]); }}>
          <option value="">All statuses</option>
          {states.map(s => <option key={s} value={s}>{s === "dead" ? "Failed" : s}</option>)}
        </select>
      </div>
      {isError ? <button className="primary mt-4" onClick={() => refetch()}>Retry history</button>
        : !data ? <p role="status" className="py-6">Loading deliveries…</p>
        : !data.items.length ? <p className="py-8 text-center text-slate-500">No matching deliveries.</p>
        : data.items.map(row => (
          <details key={row._id} className="mt-3 border-t border-slate-100 pt-3 text-sm">
            <summary className="cursor-pointer">
              <strong className={row.state === "dead" ? "text-red-700" : "text-indigo-700"}>
                {row.state === "dead" ? "Failed" : row.state}
              </strong>
              <span className="ml-3 font-mono">{targets.find(t=>t._id===row.endpoint)?.name || "#"+row._id.slice(-8)}</span>
              <span className="ml-3 inline-block text-slate-600">
                {new Date(row.createdAt).toLocaleString()} · Attempts: {row.attempts}
              </span>
            </summary>
            <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-4 wrap-anywhere">
              <p>Event <code>{row.event}</code></p>
              <p>Endpoint <code>{row.endpoint}</code></p>
              {row.state === "retrying" && <p>Next retry {new Date(row.due).toLocaleString()}</p>}
              {row.history.map((item, i) => (
                <p key={i}>{new Date(item.at).toLocaleString()} · {item.outcome} {item.status} · {item.durationMs} ms</p>
              ))}
              {row.state === "dead" && <button className="primary" onClick={() => select(row._id)}>Retry delivery</button>}
            </div>
          </details>
        ))}
      <div className="mt-4 flex justify-between font-semibold text-indigo-700">
        {pages.length > 0 && <button onClick={() => setPages(pages.slice(0, -1))}>Newer</button>}
        {data?.nextCursor && <button className="ml-auto" onClick={() => setPages([...pages, data.nextCursor])}>Older</button>}
      </div>
      {selected && <Modal title="Retry delivery?" busy={request.isLoading} close={() => select(null)}>
        <p>The receiver may already have processed this event. Retrying can duplicate its effects.</p>
        <div className="mt-5 flex justify-end gap-4">
          <button disabled={request.isLoading} onClick={() => select(null)}>Cancel</button>
          <button className="primary" disabled={request.isLoading} onClick={confirm}>Confirm retry</button>
        </div>
      </Modal>}
    </section>
  );
}
