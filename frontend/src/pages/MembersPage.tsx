import { FormEvent, useState } from "react";
import { Crown, Plus, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { api, message } from "../api";
import Layout from "../components/Layout";
import { ErrorBanner, Modal, Spinner } from "../components/ui";
import { Member, Role, Workspace } from "../types";

const roleIcon = { OWNER: Crown, ADMIN: ShieldCheck, MEMBER: UserRound };

export default function MembersPage() {
  const { workspaceId } = useParams();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ email: "", role: "MEMBER" as Role });
  const workspace = useQuery<Workspace>({ queryKey: ["workspace", workspaceId], queryFn: () => api.get(`/workspaces/${workspaceId}`).then((r) => r.data) });
  const members = useQuery<Member[]>({ queryKey: ["members", workspaceId], queryFn: () => api.get(`/workspaces/${workspaceId}/members`).then((r) => r.data) });
  const add = useMutation({
    mutationFn: () => api.post(`/workspaces/${workspaceId}/members`, form),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["members", workspaceId] }); setOpen(false); setForm({ email: "", role: "MEMBER" }); },
    onError: (err) => setError(message(err))
  });
  const update = useMutation({
    mutationFn: ({ id, role }: { id: number; role: Role }) => api.patch(`/workspaces/${workspaceId}/members/${id}`, { role }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members", workspaceId] })
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/workspaces/${workspaceId}/members/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["members", workspaceId] })
  });
  const canManage = workspace.data?.role !== "MEMBER";
  const isOwner = workspace.data?.role === "OWNER";
  function submit(event: FormEvent) { event.preventDefault(); setError(""); add.mutate(); }
  return (
    <Layout>
      <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="mb-2 text-sm font-semibold uppercase tracking-widest text-indigo-600">People & permissions</p><h1 className="display text-3xl font-extrabold md:text-4xl">Team members</h1><p className="mt-2 text-slate-500">Everyone with access to {workspace.data?.name}.</p></div>
        {canManage && <button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add member</button>}
      </header>
      {members.isLoading ? <Spinner /> : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1fr_180px_100px] border-b border-slate-100 bg-slate-50 px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-400 sm:grid"><span>Member</span><span>Role</span><span className="text-right">Action</span></div>
          {members.data?.map((member) => {
            const Icon = roleIcon[member.role];
            const editable = canManage && member.role !== "OWNER" && (isOwner || member.role === "MEMBER");
            return <div key={member.id} className="grid gap-4 border-b border-slate-100 px-5 py-4 last:border-0 sm:grid-cols-[1fr_180px_100px] sm:items-center">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">{member.user.full_name.split(" ").map((p) => p[0]).join("").slice(0,2)}</span><div><p className="text-sm font-bold">{member.user.full_name}</p><p className="text-xs text-slate-500">{member.user.email}</p></div></div>
              {editable ? <select className="field py-2" value={member.role} onChange={(e) => update.mutate({ id: member.id, role: e.target.value as Role })}><option value="MEMBER">Member</option>{isOwner && <option value="ADMIN">Admin</option>}</select> : <span className="flex items-center gap-2 text-sm font-semibold text-slate-600"><Icon className="h-4 w-4 text-indigo-500" />{member.role}</span>}
              <div className="text-right">{editable && <button onClick={() => confirm(`Remove ${member.user.full_name}?`) && remove.mutate(member.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Remove member"><Trash2 className="h-4 w-4" /></button>}</div>
            </div>;
          })}
        </div>
      )}
      {open && <Modal title="Add a team member" onClose={() => setOpen(false)}>
        {error && <ErrorBanner text={error} />}
        <form className="space-y-4" onSubmit={submit}>
          <p className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-800">The person must already have a TaskFlow account. Add them using that email address.</p>
          <label className="block text-sm font-semibold">Email<input className="field mt-2" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="teammate@company.com" /></label>
          <label className="block text-sm font-semibold">Role<select className="field mt-2" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}><option value="MEMBER">Member</option>{isOwner && <option value="ADMIN">Admin</option>}</select></label>
          <button className="btn-primary w-full" disabled={add.isPending}>Add member</button>
        </form>
      </Modal>}
    </Layout>
  );
}
