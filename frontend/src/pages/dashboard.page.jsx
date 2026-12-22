import { useState } from "react";
import { useSelector } from "react-redux";
import { FolderKanban, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import ProjectForm from "../components/dashboard/projectForm.component";
import { projectApi } from "../services/project.api";

export default function Dashboard({ all = false }) {
  const user = useSelector((state) => state.auth.user);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const { data: projects = [], error, isLoading, refetch } = projectApi.useGetProjectsQuery();
  const filtered = projects.filter((project) =>
    project.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <>
      <section id="overview" className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="min-w-0 wrap-anywhere text-3xl font-bold tracking-tight">{all ? "All projects" : "Welcome, " + user.name.split(" ")[0]}</h1>
        <button className="primary" onClick={() => setCreating(true)}><Plus size={18} />New project</button>
      </section>
      <section id="projects" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{all || search ? "Projects" : "Recent projects"} <span className="text-slate-500">({projects.length})</span></h2>
          <label className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 focus-within:ring-2 focus-within:ring-indigo-500 sm:w-64">
            <Search size={17} className="text-slate-400" />
            <input type="search" aria-label="Search projects" placeholder="Search projects" className="min-w-0 flex-1 outline-none"
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
        </div>
        {error ? (
          <p role="alert">Could not load projects. <button className="underline" onClick={() => refetch()}>Retry</button></p>
        ) : isLoading ? (
          <p role="status">Loading projects…</p>
        ) : !filtered.length ? (
          <p className="panel py-14 text-center text-slate-500">{projects.length ? "No matching projects." : "Create your first project to get started."}</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {(all || search ? filtered : filtered.slice(0, 6)).map((project) => (
              <Link to={"/dashboard/projects/" + project._id} key={project._id} className="panel transition hover:border-indigo-400 hover:shadow-sm min-w-0 wrap-anywhere">
                <FolderKanban className="mb-4 text-indigo-600" />
                <h3 className="font-bold">{project.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-slate-500">{project.description || "No description"}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
      {!all && <Link className="inline-block font-semibold text-indigo-700" to="/dashboard/projects">View all projects →</Link>}
      {creating && <ProjectForm close={() => { setCreating(false); setSearch(""); }} />}
    </>
  );
}
