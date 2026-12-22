import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Ban, Ellipsis, KeyRound, Plus, RefreshCw } from "lucide-react";
import { apiKeyApi } from "../services/apiKey.api";
import { projectApi } from "../services/project.api";
import ApiKeyDialog from "../components/dashboard/apiKeyDialog.component";
import Modal from "../components/dashboard/modal.component";

const date = (value) => value ? new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" }) : "Never";

function Status({ revoked }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
      revoked ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"
    }`}>
      <span className="size-1.5 rounded-full bg-current" />
      {revoked ? "Revoked" : "Active"}
    </span>
  );
}

function KeyList({ items, project, open }) {
  if (!items.length) return (
    <div className="px-5 py-14 text-center">
      <KeyRound className="mx-auto mb-4 rounded-2xl bg-indigo-50 p-3 text-indigo-600" size={52} />
      <h2 className="font-bold">No API keys yet</h2>
      <p className="mt-2 text-sm text-slate-600">Create your first key to connect a service to this project.</p>
    </div>
  );

  const columns = "xl:grid-cols-[1.6fr_1fr_1fr_1fr_6rem_2.5rem]";
  return (
    <>
      <div className={`hidden gap-4 bg-slate-50 px-6 py-3 text-xs font-semibold text-slate-500 xl:grid ${columns}`}>
        <span>Name and prefix</span><span>Project</span><span>Created</span><span>Last used</span><span>Status</span>
      </div>
      <ul className="divide-y divide-slate-100 text-sm">
        {items.map((item) => (
          <li key={item.id} className={`grid grid-cols-2 items-center gap-4 px-5 py-5 wrap-anywhere hover:bg-slate-50 sm:px-6 ${columns}`}>
            <div className="col-span-2 col-start-1 row-start-1 pr-12 xl:col-span-1 xl:pr-0">
              <h2 className="font-semibold">{item.name}</h2>
              <code className="text-xs text-slate-500">{item.prefix}…</code>
            </div>
            <div className="text-slate-600"><span className="block text-xs xl:hidden">Project</span>{project.name}</div>
            <div className="text-slate-600"><span className="block text-xs xl:hidden">Created</span>{date(item.createdAt)}</div>
            <div className="text-slate-600"><span className="block text-xs xl:hidden">Last used</span>{date(item.lastUsedAt)}</div>
            <div><Status revoked={item.revokedAt} /></div>
            <button className="col-start-2 row-start-1 justify-self-end rounded-lg p-2 text-slate-600 hover:bg-slate-200 xl:col-start-6"
              aria-label={"Actions for " + item.name} aria-haspopup="dialog" onClick={() => open({ mode: "details", id: item.id })}>
              <Ellipsis size={20} />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function KeyDetails({ item, project, close, revoke }) {
  const fields = [
    ["Project", project.name], ["Key prefix", item.prefix + "…"],
    ["Created", item.createdAt], ["Last used", item.lastUsedAt], ["Revoked", item.revokedAt],
  ];
  return (
    <Modal title="API key details" close={close}>
      <div className="flex items-center justify-between gap-3 wrap-anywhere">
        <strong>{item.name}</strong><Status revoked={item.revokedAt} />
      </div>
      <dl className="my-5 space-y-3 border-y border-slate-100 py-5 text-sm">
        {fields.map(([label, value], index) => (
          <div className="flex justify-between gap-4" key={label}>
            <dt className="shrink-0 text-slate-500">{label}</dt>
            <dd className="text-right wrap-anywhere">{index < 2 ? value : value ? new Date(value).toLocaleString() : "Never"}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap justify-end gap-5 text-sm">
        <button onClick={close}>Close</button>
        {!item.revokedAt && <button className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-700" onClick={revoke}>
          <Ban size={16} /> Revoke API key
        </button>}
      </div>
    </Modal>
  );
}

export default function ApiKeys() {
  const { id } = useParams();
  return <ProjectKeys key={id} id={id} />;
}

function ProjectKeys({ id }) {
  const [dialog, open] = useState(null);
  const valid = /^[a-f0-9]{24}$/i.test(id);
  const info = projectApi.useGetProjectQuery(id, { skip: !valid });
  const project = info.currentData;
  const keys = apiKeyApi.useGetApiKeysQuery(id, { skip: !project });
  const item = keys.currentData?.find((entry) => entry.id === dialog?.id);
  const close = () => open(null);
  const missing = !valid || info.error?.status === 404;

  return (
    <>
      <Link className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 wrap-anywhere"
        to={project ? "/dashboard/projects/" + id : "/dashboard/projects"}>
        <ArrowLeft size={16} className="shrink-0" />{project?.name || "All projects"}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">API Keys</h1>
          <p className="mt-2 text-sm text-slate-600">Use API keys to authenticate server requests to EventFlow for this project.</p>
        </div>
        <button className="primary" disabled={!project || info.isError} onClick={() => open({ mode: "create" })}>
          <Plus size={18} /> Create API Key
        </button>
      </div>
      <section aria-label="Project API keys" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {missing ? <p role="alert" className="p-6">Project not found.</p>
          : info.isError || keys.isError ? (
            <div role="alert" className="flex flex-wrap items-center gap-4 p-6 text-sm">
              Could not load {info.isError ? "the project" : "API keys"}.
              <button className="flex items-center gap-2 font-semibold text-indigo-700" onClick={() => info.isError ? info.refetch() : keys.refetch()}>
                <RefreshCw size={15} /> Retry
              </button>
            </div>
          ) : !keys.currentData ? (
            <div role="status" className="space-y-5 p-6 motion-safe:animate-pulse">
              <span className="sr-only">Loading API keys</span>
              {[1, 2, 3].map((n) => <div key={n} className="h-12 rounded-lg bg-slate-100" />)}
            </div>
          ) : <KeyList items={keys.currentData} project={project} open={open} />}
      </section>
      {dialog?.mode === "details" && item && (
        <KeyDetails item={item} project={project} close={close} revoke={() => open({ mode: "revoke", id: item.id })} />
      )}
      {(dialog?.mode === "create" || (dialog?.mode === "revoke" && item && !item.revokedAt)) && (
        <ApiKeyDialog project={project} item={item} close={close} />
      )}
    </>
  );
}
