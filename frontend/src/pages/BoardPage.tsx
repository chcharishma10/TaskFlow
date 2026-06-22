import { DndContext, DragEndEvent, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { FormEvent, useMemo, useState } from "react";
import { Calendar, Check, ChevronLeft, CircleAlert, MessageSquare, Plus, Search, SlidersHorizontal, Trash2, UserRound } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { api, message } from "../api";
import Layout from "../components/Layout";
import { ErrorBanner, Modal, Spinner } from "../components/ui";
import { Comment, Member, Priority, Project, Status, Task } from "../types";

const columns: Array<{ id: Status; label: string; dot: string }> = [
  { id: "TODO", label: "To do", dot: "bg-slate-400" },
  { id: "IN_PROGRESS", label: "In progress", dot: "bg-blue-500" },
  { id: "REVIEW", label: "Review", dot: "bg-amber-500" },
  { id: "DONE", label: "Done", dot: "bg-emerald-500" }
];
const priorityStyle: Record<Priority, string> = {
  LOW: "bg-slate-100 text-slate-600",
  MEDIUM: "bg-blue-50 text-blue-700",
  HIGH: "bg-amber-50 text-amber-700",
  URGENT: "bg-rose-50 text-rose-700"
};

function TaskCard({ task, onClick }: { task: Task; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: String(task.id), data: { task } });
  const overdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== "DONE";
  return (
    <article
      ref={setNodeRef}
      style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined }}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={`cursor-grab rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md ${isDragging ? "z-50 opacity-60 shadow-xl" : ""}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ${priorityStyle[task.priority]}`}>{task.priority}</span>
        {overdue && <CircleAlert className="h-4 w-4 text-rose-500" />}
      </div>
      <h3 className="text-sm font-bold leading-5 text-slate-800">{task.title}</h3>
      {task.description && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{task.description}</p>}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        {task.due_date ? (
          <span className={`flex items-center gap-1 text-[11px] font-semibold ${overdue ? "text-rose-600" : "text-slate-500"}`}>
            <Calendar className="h-3.5 w-3.5" /> {new Date(task.due_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </span>
        ) : <span />}
        {task.assignee ? (
          <span title={task.assignee.full_name} className="grid h-7 w-7 place-items-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
            {task.assignee.full_name.split(" ").map((part) => part[0]).join("").slice(0, 2)}
          </span>
        ) : <UserRound className="h-4 w-4 text-slate-300" />}
      </div>
    </article>
  );
}

function Column({ column, tasks, onTask, onAdd }: { column: typeof columns[number]; tasks: Task[]; onTask: (task: Task) => void; onAdd: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  return (
    <section ref={setNodeRef} className={`min-h-[68vh] w-[285px] shrink-0 rounded-2xl p-3 transition ${isOver ? "bg-indigo-100/70" : "bg-slate-100/70"}`}>
      <div className="mb-3 flex items-center justify-between px-1 py-1">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
          <h2 className="text-sm font-bold text-slate-700">{column.label}</h2>
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-500">{tasks.length}</span>
        </div>
        <button onClick={onAdd} className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-indigo-600"><Plus className="h-4 w-4" /></button>
      </div>
      <div className="space-y-3">
        {tasks.map((task) => <TaskCard key={task.id} task={task} onClick={() => onTask(task)} />)}
        {!tasks.length && <button onClick={onAdd} className="w-full rounded-xl border border-dashed border-slate-300 p-5 text-xs font-semibold text-slate-400 hover:border-indigo-300 hover:text-indigo-600">Drop a task here or add one</button>}
      </div>
    </section>
  );
}

export default function BoardPage() {
  const { workspaceId, projectId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const [taskModal, setTaskModal] = useState<Task | null | "new">(null);
  const [newStatus, setNewStatus] = useState<Status>("TODO");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const projects = useQuery<Project[]>({ queryKey: ["projects", workspaceId], queryFn: () => api.get(`/workspaces/${workspaceId}/projects`).then((r) => r.data) });
  const members = useQuery<Member[]>({ queryKey: ["members", workspaceId], queryFn: () => api.get(`/workspaces/${workspaceId}/members`).then((r) => r.data) });
  const tasks = useQuery<Task[]>({ queryKey: ["tasks", projectId], queryFn: () => api.get(`/projects/${projectId}/tasks`).then((r) => r.data) });
  const project = projects.data?.find((item) => item.id === Number(projectId));
  const filtered = useMemo(() => (tasks.data || []).filter((task) => {
    const text = `${task.title} ${task.description || ""}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (!priority || task.priority === priority);
  }), [tasks.data, search, priority]);
  const move = useMutation({
    mutationFn: ({ id, status }: { id: number; status: Status }) => api.patch(`/tasks/${id}`, { status }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ["tasks", projectId] });
      const previous = queryClient.getQueryData<Task[]>(["tasks", projectId]);
      queryClient.setQueryData<Task[]>(["tasks", projectId], (old = []) => old.map((task) => task.id === id ? { ...task, status } : task));
      return { previous };
    },
    onError: (_, __, context) => queryClient.setQueryData(["tasks", projectId], context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["tasks", projectId] })
  });
  function dragEnd(event: DragEndEvent) {
    const task = event.active.data.current?.task as Task;
    const status = event.over?.id as Status;
    if (task && columns.some((column) => column.id === status) && task.status !== status) move.mutate({ id: task.id, status });
  }
  function add(status: Status) { setNewStatus(status); setTaskModal("new"); }
  if (tasks.isLoading) return <Layout><Spinner label="Loading your board" /></Layout>;
  return (
    <Layout>
      <header className="mb-6">
        <button className="mb-3 flex items-center gap-1 text-sm font-semibold text-indigo-600" onClick={() => navigate(`/workspaces/${workspaceId}`)}><ChevronLeft className="h-4 w-4" /> Projects</button>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div><h1 className="display text-3xl font-extrabold text-slate-950">{project?.name || "Project board"}</h1><p className="mt-1 text-sm text-slate-500">{project?.description}</p></div>
          <button className="btn-primary" onClick={() => add("TODO")}><Plus className="h-4 w-4" /> Add task</button>
        </div>
      </header>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative max-w-md flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input className="field pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks…" /></label>
        <label className="relative"><SlidersHorizontal className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><select className="field min-w-40 pl-9" value={priority} onChange={(e) => setPriority(e.target.value)}><option value="">All priorities</option>{["LOW","MEDIUM","HIGH","URGENT"].map((p) => <option key={p}>{p}</option>)}</select></label>
      </div>
      <DndContext sensors={sensors} onDragEnd={dragEnd}>
        <div className="scrollbar-none flex gap-4 overflow-x-auto pb-5">
          {columns.map((column) => <Column key={column.id} column={column} tasks={filtered.filter((task) => task.status === column.id)} onTask={setTaskModal} onAdd={() => add(column.id)} />)}
        </div>
      </DndContext>
      {taskModal && <TaskModal task={taskModal === "new" ? undefined : taskModal} status={newStatus} projectId={Number(projectId)} members={members.data || []} onClose={() => setTaskModal(null)} />}
    </Layout>
  );
}

function TaskModal({ task, status, projectId, members, onClose }: { task?: Task; status: Status; projectId: number; members: Member[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    status: task?.status || status,
    priority: task?.priority || "MEDIUM",
    assignee_id: task?.assignee?.id ? String(task.assignee.id) : "",
    due_date: task?.due_date ? task.due_date.slice(0, 10) : ""
  });
  const comments = useQuery<Comment[]>({
    queryKey: ["comments", task?.id],
    queryFn: () => api.get(`/tasks/${task?.id}/comments`).then((r) => r.data),
    enabled: Boolean(task)
  });
  const save = useMutation({
    mutationFn: () => {
      const payload = { ...form, assignee_id: form.assignee_id ? Number(form.assignee_id) : null, due_date: form.due_date ? new Date(`${form.due_date}T12:00:00`).toISOString() : null };
      return task ? api.patch(`/tasks/${task.id}`, payload) : api.post(`/projects/${projectId}/tasks`, payload);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["tasks", String(projectId)] }); queryClient.invalidateQueries({ queryKey: ["tasks", projectId] }); onClose(); },
    onError: (err) => setError(message(err))
  });
  const remove = useMutation({
    mutationFn: () => api.delete(`/tasks/${task?.id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["tasks"] }); onClose(); },
    onError: (err) => setError(message(err))
  });
  const addComment = useMutation({
    mutationFn: () => api.post(`/tasks/${task?.id}/comments`, { body: comment }),
    onSuccess: () => { setComment(""); queryClient.invalidateQueries({ queryKey: ["comments", task?.id] }); }
  });
  function submit(event: FormEvent) { event.preventDefault(); save.mutate(); }
  return (
    <Modal title={task ? "Task details" : "Create a task"} onClose={onClose} wide>
      {error && <ErrorBanner text={error} />}
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold">Title<input autoFocus className="field mt-2" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="block text-sm font-semibold">Description<textarea className="field mt-2 min-h-28 resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Add context, outcomes, or acceptance criteria…" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Status<select className="field mt-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Status })}>{columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          <label className="block text-sm font-semibold">Priority<select className="field mt-2" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>{["LOW","MEDIUM","HIGH","URGENT"].map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="block text-sm font-semibold">Assignee<select className="field mt-2" value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}><option value="">Unassigned</option>{members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.full_name}</option>)}</select></label>
          <label className="block text-sm font-semibold">Due date<input type="date" className="field mt-2" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></label>
        </div>
        <div className="flex items-center justify-between pt-2">
          {task ? <button type="button" className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600" onClick={() => confirm("Delete this task?") && remove.mutate()}><Trash2 className="h-4 w-4" /> Delete</button> : <span />}
          <button className="btn-primary" disabled={save.isPending}><Check className="h-4 w-4" /> {task ? "Save changes" : "Create task"}</button>
        </div>
      </form>
      {task && (
        <section className="mt-7 border-t border-slate-200 pt-6">
          <h3 className="display mb-4 flex items-center gap-2 font-bold"><MessageSquare className="h-4 w-4 text-indigo-600" /> Comments</h3>
          <div className="mb-4 space-y-3">
            {comments.data?.map((item) => <div key={item.id} className="rounded-xl bg-slate-50 p-3"><div className="flex justify-between text-xs"><strong>{item.author.full_name}</strong><span className="text-slate-400">{new Date(item.created_at).toLocaleString()}</span></div><p className="mt-1 text-sm text-slate-600">{item.body}</p></div>)}
            {!comments.data?.length && <p className="text-sm text-slate-400">No comments yet. Start the conversation.</p>}
          </div>
          <div className="flex gap-2"><input className="field" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a comment…" /><button type="button" className="btn-secondary" disabled={!comment.trim() || addComment.isPending} onClick={() => addComment.mutate()}>Post</button></div>
        </section>
      )}
    </Modal>
  );
}
