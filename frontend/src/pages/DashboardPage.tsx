import { AlertTriangle, CheckCircle2, Clock3, ListTodo, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api";
import Layout from "../components/Layout";
import { Spinner } from "../components/ui";
import { Analytics, Workspace } from "../types";

const colors: Record<string, string> = { TODO: "#94a3b8", IN_PROGRESS: "#3b82f6", REVIEW: "#f59e0b", DONE: "#10b981" };

export default function DashboardPage() {
  const { workspaceId } = useParams();
  const workspace = useQuery<Workspace>({ queryKey: ["workspace", workspaceId], queryFn: () => api.get(`/workspaces/${workspaceId}`).then((r) => r.data) });
  const query = useQuery<Analytics>({ queryKey: ["analytics", workspaceId], queryFn: () => api.get(`/workspaces/${workspaceId}/analytics`).then((r) => r.data) });
  if (query.isLoading) return <Layout><Spinner label="Crunching the numbers" /></Layout>;
  const data = query.data!;
  const statusData = Object.entries(data.by_status).map(([name, value]) => ({ name: name.replace("_", " "), value }));
  const metrics = [
    { label: "Total tasks", value: data.total, icon: ListTodo, color: "bg-indigo-50 text-indigo-600" },
    { label: "Completed", value: data.completed, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-600" },
    { label: "Overdue", value: data.overdue, icon: AlertTriangle, color: "bg-rose-50 text-rose-600" },
    { label: "Completion", value: `${data.completion_rate}%`, icon: TrendingUp, color: "bg-amber-50 text-amber-600" }
  ];
  return (
    <Layout>
      <header className="mb-8">
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-indigo-600">Workspace pulse</p>
        <h1 className="display text-3xl font-extrabold md:text-4xl">{workspace.data?.name} dashboard</h1>
        <p className="mt-2 text-slate-500">A clear view of momentum, bottlenecks, and team workload.</p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, color }) => <div key={label} className="card p-5"><div className={`mb-4 grid h-10 w-10 place-items-center rounded-xl ${color}`}><Icon className="h-5 w-5" /></div><p className="text-sm font-medium text-slate-500">{label}</p><p className="display mt-1 text-3xl font-extrabold text-slate-950">{value}</p></div>)}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-5">
        <section className="card p-6 xl:col-span-3">
          <h2 className="display text-lg font-bold">Team workload</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">Open tasks currently assigned to each teammate.</p>
          {data.workload.length ? <div className="h-72"><ResponsiveContainer><BarChart data={data.workload} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" /><XAxis type="number" allowDecimals={false} /><YAxis dataKey="name" type="category" width={105} tick={{ fontSize: 12 }} /><Tooltip cursor={{ fill: "#f8fafc" }} /><Bar dataKey="tasks" fill="#6366f1" radius={[0,8,8,0]} barSize={24} /></BarChart></ResponsiveContainer></div> : <div className="grid h-72 place-items-center text-sm text-slate-400"><span className="flex items-center gap-2"><Clock3 className="h-4 w-4" /> No open assigned tasks</span></div>}
        </section>
        <section className="card p-6 xl:col-span-2">
          <h2 className="display text-lg font-bold">Task distribution</h2>
          <p className="mt-1 text-sm text-slate-500">Work across the delivery pipeline.</p>
          <div className="h-64"><ResponsiveContainer><PieChart><Pie data={statusData} dataKey="value" innerRadius={55} outerRadius={84} paddingAngle={4}>{statusData.map((item) => <Cell key={item.name} fill={colors[item.name.replace(" ", "_")]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
          <div className="grid grid-cols-2 gap-2">{statusData.map((item) => <div key={item.name} className="flex items-center gap-2 text-xs font-semibold text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colors[item.name.replace(" ", "_")] }} />{item.name}: {item.value}</div>)}</div>
        </section>
      </div>
    </Layout>
  );
}
