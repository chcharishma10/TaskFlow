import { FormEvent, useState } from "react";
import { ArrowRight, FolderKanban, Plus } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { api, message } from "../api";
import Layout from "../components/Layout";
import { Empty, ErrorBanner, Modal, Spinner } from "../components/ui";
import { Project, Workspace } from "../types";

export default function ProjectsPage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", color: "#6366f1" });
  const workspace = useQuery<Workspace>({ queryKey: ["workspace", workspaceId], queryFn: () => api.get(`/workspaces/${workspaceId}`).then((r) => r.data) });
  const projects = useQuery<Project[]>({ queryKey: ["projects", workspaceId], queryFn: () => api.get(`/workspaces/${workspaceId}/projects`).then((r) => r.data) });
  const create = useMutation({
    mutationFn: () => api.post(`/workspaces/${workspaceId}/projects`, form),
    onSuccess: ({ data }) => { queryClient.invalidateQueries({ queryKey: ["projects", workspaceId] }); setOpen(false); navigate(`/workspaces/${workspaceId}/projects/${data.id}`); },
    onError: (err) => setError(message(err))
  });
  const canManage = workspace.data?.role !== "MEMBER";
  function submit(event: FormEvent) { event.preventDefault(); create.mutate(); }
  return (
    <Layout>
      <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <button className="mb-2 text-sm font-semibold text-indigo-600" onClick={() => navigate("/workspaces")}>← All workspaces</button>
          <h1 className="display text-3xl font-extrabold text-slate-950 md:text-4xl">{workspace.data?.name || "Projects"}</h1>
          <p className="mt-2 text-slate-500">{workspace.data?.description}</p>
        </div>
        {canManage && <button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New project</button>}
      </header>
      {projects.isLoading ? <Spinner /> : projects.data?.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.data.map((project) => (
            <button key={project.id} onClick={() => navigate(`/workspaces/${workspaceId}/projects/${project.id}`)} className="card group overflow-hidden text-left transition hover:-translate-y-1">
              <div className="h-2" style={{ backgroundColor: project.color }} />
              <div className="p-6">
                <span className="mb-5 grid h-11 w-11 place-items-center rounded-xl text-white" style={{ backgroundColor: project.color }}><FolderKanban className="h-5 w-5" /></span>
                <h2 className="display text-xl font-bold">{project.name}</h2>
                <p className="mt-2 h-10 overflow-hidden text-sm text-slate-500">{project.description || "Plan, collaborate, and ship together."}</p>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                  <span className="font-semibold text-slate-500">{project.task_count} tasks</span>
                  <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : <Empty icon={<FolderKanban />} title="No projects yet" detail={canManage ? "Create a project and turn your next goal into an actionable plan." : "An owner or admin will add projects here."} action={canManage && <button className="btn-primary" onClick={() => setOpen(true)}>Create project</button>} />}
      {open && (
        <Modal title="Create a project" onClose={() => setOpen(false)}>
          {error && <ErrorBanner text={error} />}
          <form className="space-y-4" onSubmit={submit}>
            <label className="block text-sm font-semibold">Project name<input className="field mt-2" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mobile app launch" /></label>
            <label className="block text-sm font-semibold">Description<textarea className="field mt-2 min-h-24 resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <label className="flex items-center gap-3 text-sm font-semibold">Accent color<input type="color" className="h-10 w-14 rounded-lg border border-slate-200 bg-white p-1" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} /></label>
            <button className="btn-primary w-full" disabled={create.isPending}>Create project</button>
          </form>
        </Modal>
      )}
    </Layout>
  );
}
