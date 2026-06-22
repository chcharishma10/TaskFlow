import { FormEvent, useState } from "react";
import { ArrowRight, Building2, Plus, Users } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api, message } from "../api";
import Layout from "../components/Layout";
import { Empty, ErrorBanner, Modal, Spinner } from "../components/ui";
import { Workspace } from "../types";

export default function WorkspacesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "" });
  const query = useQuery<Workspace[]>({ queryKey: ["workspaces"], queryFn: () => api.get("/workspaces").then((r) => r.data) });
  const create = useMutation({
    mutationFn: () => api.post("/workspaces", form),
    onSuccess: ({ data }) => { queryClient.invalidateQueries({ queryKey: ["workspaces"] }); setOpen(false); navigate(`/workspaces/${data.id}`); },
    onError: (err) => setError(message(err))
  });
  function submit(event: FormEvent) { event.preventDefault(); create.mutate(); }
  return (
    <Layout>
      <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-indigo-600">Your command center</p>
          <h1 className="display text-3xl font-extrabold text-slate-950 md:text-4xl">Workspaces</h1>
          <p className="mt-2 text-slate-500">Keep every team and initiative focused in its own space.</p>
        </div>
        <button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New workspace</button>
      </header>
      {query.isLoading ? <Spinner /> : query.data?.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {query.data.map((workspace) => (
            <button key={workspace.id} onClick={() => navigate(`/workspaces/${workspace.id}`)} className="card group p-6 text-left transition hover:-translate-y-1 hover:border-indigo-200">
              <div className="mb-6 flex items-start justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><Building2 /></span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{workspace.role}</span>
              </div>
              <h2 className="display text-xl font-bold text-slate-900">{workspace.name}</h2>
              <p className="mt-2 h-10 overflow-hidden text-sm leading-5 text-slate-500">{workspace.description || "A focused space for your team's best work."}</p>
              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="flex gap-4 text-xs font-medium text-slate-500">
                  <span>{workspace.project_count} projects</span>
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{workspace.member_count}</span>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
              </div>
            </button>
          ))}
        </div>
      ) : <Empty icon={<Building2 />} title="Create your first workspace" detail="Bring projects, teammates, and priorities together in one clear view." action={<button className="btn-primary" onClick={() => setOpen(true)}>Create workspace</button>} />}
      {open && (
        <Modal title="Create a workspace" onClose={() => setOpen(false)}>
          {error && <ErrorBanner text={error} />}
          <form className="space-y-4" onSubmit={submit}>
            <label className="block text-sm font-semibold">Workspace name<input required minLength={2} className="field mt-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product & Engineering" /></label>
            <label className="block text-sm font-semibold">Description<textarea className="field mt-2 min-h-24 resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What will this team accomplish?" /></label>
            <button className="btn-primary w-full" disabled={create.isPending}>Create workspace</button>
          </form>
        </Modal>
      )}
    </Layout>
  );
}
