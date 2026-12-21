import { useEffect } from "react";
import { FolderKanban } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import DashboardLayout from "../components/dashboard/DashboardLayout";
import { clearUser } from "../features/auth/authSlice";
import { api } from "../services/api";

const projectApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getProjects: builder.query({
      query: () => "/projects",
      transformResponse: (response) => response.data,
      providesTags: ["Project"],
    }),
  }),
});

function Dashboard() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const { data: projects, error, refetch } = projectApi.useGetProjectsQuery();

  useEffect(() => {
    if (error?.status === 401) {
      dispatch(api.util.resetApiState());
      dispatch(clearUser());
    }
  }, [error, dispatch]);

  return (
    <DashboardLayout user={user}>
      <section id="overview">
        <h1 className="break-words text-3xl font-bold tracking-tight">Welcome, {user.name.split(" ")[0]}</h1>
        <p className="mt-2 text-slate-500">Your EventFlow workspace</p>
      </section>

      <section id="projects" className="rounded-2xl border border-slate-200 bg-white">
        <h2 className="flex items-center gap-3 border-b border-slate-100 p-5 text-lg font-semibold">
          <FolderKanban className="text-indigo-600" /> Projects
          {projects && <span className="rounded-full bg-indigo-50 px-3 text-sm text-indigo-700">{projects.length}</span>}
        </h2>
        {error ? (
          <p role="alert" className="p-6">
            Could not load projects. <button className="text-indigo-700 underline" onClick={() => refetch()}>Retry</button>
          </p>
        ) : !projects ? (
          <p role="status" className="p-6">Loading projects…</p>
        ) : projects.length === 0 ? (
          <p className="py-16 text-center text-slate-500">No projects yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {projects.map((project) => (
              <li key={project._id} className="break-words p-5">
                <h3 className="font-semibold">{project.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{project.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="account" className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-lg font-semibold">Account</h2>
        <p className="break-words">{user.name}</p>
        <p className="break-words text-sm text-slate-500">{user.email}</p>
      </section>
    </DashboardLayout>
  );
}

export default Dashboard;
