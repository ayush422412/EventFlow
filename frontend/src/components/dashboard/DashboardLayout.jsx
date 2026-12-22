import { useState } from "react";
import { Activity, FolderKanban, LayoutDashboard, Menu, UserRound, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import LogoutButton from "../auth/LogoutButton";

const links = [
  ["overview", "Overview", LayoutDashboard],
  ["projects", "Projects", FolderKanban],
  ["account", "Account", UserRound],
];

export default function DashboardLayout({ user, children }) {
  const [open, setOpen] = useState(false);
  const { hash } = useLocation();

  return (
    <div className="min-h-screen text-slate-900 md:flex">
      <aside className="bg-slate-950 text-white md:w-60 md:shrink-0">
        <div className="flex h-18 items-center gap-3 px-5 text-xl font-bold">
          <Activity className="rounded-xl bg-indigo-600 p-2" size={38} />
          EventFlow
          <button className="ml-auto p-2 md:hidden" aria-label="Toggle navigation"
            aria-controls="workspace" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav id="workspace" aria-label="Workspace" className={open ? "p-4" : "hidden p-4 md:block"}>
          {links.map(([id, label, Icon]) => (
            <a key={id} href={`#${id}`} onClick={() => setOpen(false)}
              aria-current={(hash || "#overview") === "#" + id ? "location" : undefined}
              className="mb-1 flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-slate-800 aria-current:bg-indigo-600 aria-current:text-white">
              <Icon size={18} /> {label}
            </a>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-18 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-8">
          <span className="mr-auto font-semibold">Dashboard</span>
          <span className="grid size-9 place-items-center rounded-full bg-indigo-100 font-bold text-indigo-700">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <span className="hidden max-w-48 truncate text-sm sm:block">{user.name}</span>
          <LogoutButton />
        </header>
        <main className="mx-auto max-w-6xl space-y-7 p-5 sm:p-9">{children}</main>
      </div>
    </div>
  );
}
