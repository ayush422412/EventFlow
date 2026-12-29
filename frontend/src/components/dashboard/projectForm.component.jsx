import { toast } from "react-hot-toast";
import { projectApi } from "../../services/project.api";
import Modal from "./modal.component";

export default function ProjectForm({ close, project }) {
  const [create, creation] = projectApi.useCreateProjectMutation();
  const [update, editing] = projectApi.useUpdateProjectMutation();
  const { isLoading, error } = project ? editing : creation;

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const environment = fields.get("environment");
    const status = fields.get("status");
    const name = fields.get("name").trim();
    const description = fields.get("description").trim();
    if (!name) return toast.error("Enter a project name");
    const result = project
      ? await update({ id: project._id, name, description, environment, status })
      : await create({ name, description, environment, status });
    if (result.error) return;
    toast.success(project ? "Project updated" : "Project created");
    close();
  }

  return (
    <Modal title={project ? "Edit project" : "New project"} close={close} busy={isLoading}>
      <form onSubmit={submit} className="space-y-5">
        <label className="block text-sm font-medium">Project name
          <input className="field" name="name" defaultValue={project?.name} required maxLength={100} placeholder="Order notifications" />
        </label>
        <label className="block text-sm font-medium">Description (optional)
          <textarea className="field" name="description" defaultValue={project?.description} rows={4} maxLength={500} />
        </label>
        <div className="duo">
          <label>Environment<select className="field" name="environment" defaultValue={project?.environment}>
            <option>Production</option><option>Staging</option><option>Development</option>
          </select></label>
          <label>Project label<select className="field" name="status" defaultValue={project?.status}>
            <option>Active</option><option>Draft</option><option>Archived</option>
          </select></label>
        </div>
        {project&&<p className="muted">Changing environment disables keys scoped to other environments. Labels do not pause delivery.</p>}
        {error && <p role="alert" className="text-red-700">{error.data?.message || "Could not save project."}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" disabled={isLoading} onClick={close} className="px-3">Cancel</button>
          <button className="primary" disabled={isLoading}>{isLoading ? "Saving…" : project ? "Save changes" : "Create project"}</button>
        </div>
      </form>
    </Modal>
  );
}
