import { BarChart3, Boxes, LogOut, Menu, Users, X } from "lucide-react";
import { ReactNode, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import { clearSession, getUser } from "../api";

export default function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { workspaceId } = useParams();
  const user = getUser();
  const base = workspaceId ? `/workspaces/${workspaceId}` : "/workspaces";
  const links = [
    { to: base, label: "Projects", icon: Boxes, end: true },
    ...(workspaceId
      ? [
          { to: `${base}/dashboard`, label: "Dashboard", icon: BarChart3 },
          { to: `${base}/members`, label: "Team", icon: Users }
        ]
      : [])
  ];
  const sidebar = (
    <aside className="flex h-full w-64 flex-col bg-slate-950 px-4 py-5 text-white">
      <div className="mb-9 flex items-center justify-between px-2">
        <button className="flex items-center gap-3" onClick={() => navigate("/workspaces")}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500 font-bold">T</span>
          <span className="display text-xl font-extrabold">TaskFlow</span>
        </button>
        <button className="lg:hidden" onClick={() => setOpen(false)}><X /></button>
      </div>
      <nav className="space-y-1">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? "bg-white/12 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Icon className="h-4 w-4" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto border-t border-white/10 pt-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-300 text-sm font-bold text-slate-900">
            {user?.full_name?.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user?.full_name}</p>
            <p className="truncate text-xs text-slate-400">{user?.email}</p>
          </div>
        </div>
        <button
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
          onClick={() => { clearSession(); navigate("/login"); }}
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </aside>
  );
  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <div className="fixed inset-y-0 left-0 hidden lg:block">{sidebar}</div>
      {open && <div className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"><div className="h-full">{sidebar}</div></div>}
      <main className="min-h-screen lg:pl-64">
        <header className="glass sticky top-0 z-30 flex h-16 items-center border-b border-slate-200/80 px-4 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2"><Menu /></button>
          <span className="display ml-3 font-bold">TaskFlow</span>
        </header>
        <div className="mx-auto max-w-[1500px] p-5 md:p-8">{children}</div>
      </main>
    </div>
  );
}
