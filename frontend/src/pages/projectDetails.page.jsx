import { useState } from "react";
import { KeyRound, Activity } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { projectApi } from "../services/project.api";
import Modal from "../components/dashboard/modal.component";
import ProjectForm from "../components/dashboard/projectForm.component";
import { Metrics } from "./operations";

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState(null);
  const valid = /^[a-f0-9]{24}$/i.test(id);
  const { currentData: project, error, refetch } = projectApi.useGetProjectQuery(id, { skip: !valid });
  const [remove, deletion] = projectApi.useDeleteProjectMutation();

  function close() {
    deletion.reset();
    setMode(null);
  }

  async function confirmDelete() {
    const result = await remove(id);
    if (result.error) return;
    toast.success("Project deleted");
    navigate("/dashboard", { replace: true });
  }

  return (
    <>
      <Link className="text-sm font-semibold text-indigo-700" to="/dashboard">← All projects</Link>
      {!valid || error?.status === 404 ? (
        <p role="alert">Project not found.</p>
      ) : error ? (
        <p role="alert">Could not load project. <button className="underline" onClick={() => refetch()}>Retry</button></p>
      ) : !project ? (
        <p role="status">Loading project…</p>
      ) : (
        <section className="panel mt-6 space-y-6 wrap-anywhere">
          <h1 className="text-3xl font-bold">{project.name}</h1>
          <p className="whitespace-pre-wrap text-slate-600">{project.description || "No description"}</p>
          <dl className="flex flex-wrap gap-6 text-sm">
            <div><dt className="text-slate-500">Created</dt><dd>{new Date(project.createdAt).toLocaleString()}</dd></div>
            <div><dt className="text-slate-500">Last updated</dt><dd>{new Date(project.updatedAt).toLocaleString()}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <Link to="monitoring" className="primary"><Activity size={16} /> Monitoring</Link>
            <Link to="api-keys" className="primary"><KeyRound size={16} /> API Keys</Link>
            <button className="primary" onClick={() => setMode("edit")}>Edit project</button>
            <button className="rounded-lg px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => setMode("delete")}>Delete project</button>
          </div>
          <Link className="btn" to="apis">Manage APIs</Link> <Link className="btn" to="webhooks">Manage webhooks</Link>
          <Metrics/>
          {mode === "edit" && <ProjectForm project={project} close={close} />}
          {mode === "delete" && (
            <Modal title="Delete project?" close={close} busy={deletion.isLoading}>
              <p>This permanently deletes <strong>{project.name}</strong>. You cannot undo this.</p>
              {deletion.error && <p role="alert" className="mt-3 text-red-700">{deletion.error.data?.message || "Could not delete project."}</p>}
              <div className="mt-6 flex flex-wrap justify-end gap-4">
                <button disabled={deletion.isLoading} onClick={close}>Cancel</button>
                <button disabled={deletion.isLoading} className="rounded-lg bg-red-700 px-4 py-2 text-white" onClick={confirmDelete}>
                  {deletion.isLoading ? "Deleting…" : "Delete project"}
                </button>
              </div>
            </Modal>
          )}
        </section>
      )}
    </>
  );
}
