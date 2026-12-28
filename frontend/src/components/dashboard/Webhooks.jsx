import { useState } from "react";
import { Plus, Webhook } from "lucide-react";
import { toast } from "react-hot-toast";
import { webhooks } from "../../services/webhooks.api";
import Modal from "./modal.component";

export default function Webhooks({ id }) {
  const { currentData: rows, isError, refetch } = webhooks.useListWebhooksQuery(id);
  const [change, result] = webhooks.useChangeWebhookMutation();
  const [dialog, setDialog] = useState(null);
  const [secret, setSecret] = useState("");
  const busy = result.isLoading;

  function close() {
    setDialog(null);
    setSecret("");
    result.reset();
  }

  async function save(action, row, body) {
    const response = await change({ id, action, endpointId: row?._id, body, reveal: setSecret });
    if (response.error) {
      if (action === "toggle") toast.error(response.error.error);
      return;
    }
    setDialog(null);
    if (action !== "add") toast.success(action === "delete" ? "Endpoint deleted" : "Endpoint updated");
  }

  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const subscribedEvents = fields.get("events").split(",").map(type => type.trim()).filter(Boolean);
    if (!subscribedEvents.length) return toast.error("Enter at least one event type.");
    save(dialog.action, dialog.row, {
      name: fields.get("name").trim(), url: fields.get("url").trim(), subscribedEvents,
    });
  }

  return (
    <section className="space-y-4 border-t border-slate-200 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Webhook size={21} /> Webhook endpoints</h2>
        <button className="primary" disabled={busy} onClick={() => setDialog({ action: "add" })}>
          <Plus size={16} /> Add endpoint
        </button>
      </div>
      <p className="text-sm text-slate-600">Each active endpoint receives only the event types it subscribes to. Multiple endpoints can subscribe to the same type.</p>
      {isError ? <p role="alert">Could not load endpoints. <button className="underline" onClick={() => refetch()}>Retry</button></p>
        : !rows ? <p role="status">Loading endpoints…</p>
        : !rows.length ? <p className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">No webhook URLs registered yet.</p>
        : rows.map(row => (
          <article key={row._id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
            <div className="min-w-0 flex-1 basis-60">
              <strong>{row.name}</strong>
              <span className={"ml-2 rounded-full px-2 py-1 text-xs " + (row.isActive ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600")}>
                {row.isActive ? "Active" : "Paused"}
              </span>
              <p className="mt-1 font-mono text-sm text-slate-600">{row.url}</p>
              {row.subscribedEvents?.length ? <div className="mt-2 flex flex-wrap gap-2">
                {row.subscribedEvents.map(type => <code key={type} className="rounded bg-indigo-50 px-2 py-1 text-xs text-indigo-800 wrap-anywhere">{type}</code>)}
              </div> : <p className="mt-2 text-sm text-amber-800">No deliveries. Edit this endpoint to subscribe to events.</p>}
            </div>
            <div className="flex gap-4 text-sm font-semibold text-indigo-700">
              <button disabled={busy} onClick={() => setDialog({ action: "edit", row })}>Edit</button>
              <button disabled={busy} onClick={() => save("toggle", row, { isActive: !row.isActive })}>{row.isActive ? "Pause" : "Resume"}</button>
              <button disabled={busy} className="text-red-700" onClick={() => setDialog({ action: "delete", row })}>Delete</button>
            </div>
          </article>
        ))}
      {dialog && <Modal title={{ add: "Add webhook endpoint", edit: "Edit webhook endpoint", delete: "Delete endpoint?" }[dialog.action]} close={close} busy={busy}>
        <form className="space-y-4" onSubmit={dialog.action === "delete" ? e => {
          e.preventDefault();
          save("delete", dialog.row);
        } : submit}>
          {dialog.action === "delete" ? <p className="wrap-anywhere">Permanently remove <strong>{dialog.row.name}</strong> and stop deliveries to {dialog.row.url}?</p> : <>
            <label className="block font-semibold">Endpoint name
              <input className="field" name="name" required maxLength={100} pattern=".*\S.*" placeholder="Order processing" defaultValue={dialog.row?.name} />
            </label>
            <label className="block font-semibold">Webhook URL
              <input className="field" name="url" type="url" required placeholder="https://example.com/api/webhooks" defaultValue={dialog.row?.url} />
            </label>
            <p className="text-sm text-slate-600">Use the public HTTPS URL of your app's POST handler.</p>
            <label className="block font-semibold">Event types
              <input className="field" name="events" required placeholder="order.created, payment.completed"
                defaultValue={dialog.row?.subscribedEvents?.join(", ") ?? ""} />
            </label>
            <p className="text-sm text-slate-600">Separate names with commas. Use the exact spelling and capitalization your app sends.</p>
          </>}
          {result.error && <p role="alert" className="text-red-700">{result.error.error}</p>}
          <div className="flex justify-end gap-4">
            <button type="button" disabled={busy} onClick={close}>Cancel</button>
            <button disabled={busy} className={dialog.action === "delete" ? "rounded-lg bg-red-700 px-4 py-2 text-white" : "primary"}>
              {busy ? "Saving…" : { add: "Add endpoint", edit: "Save changes", delete: "Delete endpoint" }[dialog.action]}
            </button>
          </div>
        </form>
      </Modal>}
      {secret && <Modal title="Endpoint created" close={close}>
        <p>Save this signing secret in your receiving server’s environment to verify webhooks. It is shown only once.</p>
        <textarea className="field font-mono" aria-label="Signing secret" readOnly value={secret} onFocus={e => e.target.select()} />
        <div className="mt-5 flex justify-end gap-4">
          <button onClick={async () => {
            try { await navigator.clipboard.writeText(secret); toast.success("Secret copied"); }
            catch { toast.error("Select the secret and copy it manually."); }
          }}>Copy secret</button>
          <button className="primary" onClick={close}>Done</button>
        </div>
      </Modal>}
    </section>
  );
}
