import { useState } from "react";
import { Copy, ShieldAlert } from "lucide-react";
import { toast } from "react-hot-toast";
import Modal from "./modal.component";
import { apiKeyApi } from "../../services/apiKey.api";

export default function ApiKeyDialog({ project: initial, projects, switchProject, item, close: dismiss, rotate }) {
  const [target,setTarget]=useState(initial._id);
  const project=item ? initial : projects.find(p=>p._id===target);
  const [name, setName] = useState(item?.name || "");
  const [message, setMessage] = useState("");
  const [secret, reveal] = useState("");
  const [create, creation] = apiKeyApi.useCreateApiKeyMutation();
  const [revoke, revocation] = apiKeyApi.useRevokeApiKeyMutation();
  const busy = creation.isLoading || revocation.isLoading;

  function close() {
    dismiss();
    if (secret && target!==initial._id) switchProject(target);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !project) return;
    const id = project._id;
    if (item && !rotate) {
      const result = await revoke({ id, keyId: item.id });
      if (result.error) {
        toast.error("Could not revoke this key. Check its status and try again.");
      } else {
        toast.success("API key revoked");
      }
      close();
      return;
    }

    if (!name.trim()) return setMessage("Enter a name for this API key.");
    if (name.trim().length > 100) return setMessage("Use 100 characters or fewer.");
    const fields = new FormData(event.currentTarget);
    const expiry=fields.get("expiry");
    const eventTypes=fields.get("types").split(",").map(t=>t.trim()).filter(Boolean);
    const result = await create({ id, name: name.trim(), reveal, eventTypes,
      expiresAt:expiry?new Date(expiry).toISOString():undefined, rotateId:rotate?item.id:undefined });
    if (result.error) {
      setMessage("Could not retrieve a new key. Check the list before retrying and revoke any key you did not receive.");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(secret);
      toast.success("API key copied");
    } catch {
      toast.error("Select the key and copy it manually.");
    }
  }

  if (secret) {
    return (
      <Modal key="success" title="API key created" close={close}>
        <p className="wrap-anywhere text-sm text-slate-600">{name.trim()} &middot; {project?.name || target}</p>
        <p className="my-4 flex gap-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <ShieldAlert className="shrink-0" size={20} />
          This API key will only be shown once. Copy it and store it securely.
        </p>
        <code className="block select-all break-all rounded-lg bg-slate-950 p-4 text-sm leading-6 text-white">{secret}</code>
        <div className="mt-6 flex justify-end gap-5">
          <button onClick={close}>Close</button>
          <button className="primary" onClick={copy}><Copy size={16} /> Copy API key</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={rotate?"Regenerate key?":item ? "Revoke API key?" : "Create API Key"} close={close} busy={busy}>
      <form className="space-y-5 wrap-anywhere text-sm" onSubmit={submit}>
        {item ? <p>Project <strong>{initial.name}</strong></p> :
          <label className="block font-semibold">Project
            <select className="field" required disabled={busy} value={project?._id || ""}
              onChange={e=>{setTarget(e.target.value);setMessage("")}}>
              <option value="" disabled>Select a project</option>
              {projects.map(p=><option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          </label>}
        {item && !rotate ? (
          <p><strong>{item.name}</strong> (<code>{item.prefix}…</code>) will immediately stop authenticating requests.
            This cannot be undone.</p>
        ) : (
          <>{rotate&&<p className="danger">The current secret will immediately stop working. Review expiry and permissions.</p>}
          <p>Environment {project ? project.environment || "Production" : "-"}</p>
          <label className="block font-semibold">
            API key name
            <input className="field" value={name} placeholder="e.g. Production worker"
              autoComplete="off" aria-invalid={Boolean(message)}
              onChange={(event) => { setName(event.target.value); setMessage(""); }}
              disabled={busy} />
          </label>
          <label className="block">Allowed event types<input className="field" name="types" defaultValue={item?.eventTypes?.join(", ")} placeholder="All events, or enter comma-separated names"/></label>
          <label className="block">Expires at (local, blank for never)<input type="datetime-local" className="field" name="expiry"/></label></>
        )}
        {message && <p role="alert" className="text-red-700">{message}</p>}
        <div className="flex justify-end gap-5">
          <button type="button" disabled={busy} onClick={close}>Cancel</button>
          <button disabled={busy} className={item ? "primary bg-red-700! hover:bg-red-800!" : "primary"}>
            {rotate?"Regenerate":item ? (busy ? "Revoking…" : "Revoke API key") : (busy ? "Creating…" : "Create API Key")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
