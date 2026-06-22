import { FormEvent, useState } from "react";
import { ArrowRight, CheckCircle2, KanbanSquare } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api, message, saveSession } from "../api";
import { ErrorBanner } from "../components/ui";

export default function AuthPage({ register = false }: { register?: boolean }) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: register ? "" : "owner@taskflow.dev",
    password: register ? "" : "DemoPass123!"
  });
  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post(`/auth/${register ? "register" : "login"}`, form);
      saveSession(data);
      navigate("/workspaces");
    } catch (err) {
      setError(message(err));
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-slate-950 p-14 text-white lg:flex lg:flex-col">
        <div className="absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-indigo-600/30 blur-3xl" />
        <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500 font-bold">T</span>
          <span className="display text-xl font-extrabold">TaskFlow</span>
        </div>
        <div className="relative my-auto max-w-lg">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[.22em] text-indigo-300">Clarity for every team</p>
          <h1 className="display text-5xl font-extrabold leading-tight">Move ideas from “someday” to shipped.</h1>
          <p className="mt-6 text-lg leading-8 text-slate-300">One calm workspace for projects, priorities, deadlines, and the people making it happen.</p>
          <div className="mt-10 space-y-4 text-sm text-slate-300">
            {["Visual Kanban planning", "Role-based collaboration", "Progress analytics that make sense"].map((text) => (
              <div key={text} className="flex items-center gap-3"><CheckCircle2 className="h-5 w-5 text-emerald-400" />{text}</div>
            ))}
          </div>
        </div>
        <p className="relative text-sm text-slate-500">Built for focused teams, not busywork.</p>
      </section>
      <section className="flex items-center justify-center bg-white p-6">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 font-bold text-white">T</span>
            <span className="display text-xl font-extrabold">TaskFlow</span>
          </div>
          <div className="mb-8">
            <span className="mb-5 inline-grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><KanbanSquare /></span>
            <h2 className="display text-3xl font-extrabold text-slate-950">{register ? "Create your account" : "Welcome back"}</h2>
            <p className="mt-2 text-slate-500">{register ? "Start organizing meaningful work in minutes." : "Pick up exactly where your team left off."}</p>
          </div>
          {error && <ErrorBanner text={error} />}
          <form className="space-y-4" onSubmit={submit}>
            {register && (
              <label className="block text-sm font-semibold text-slate-700">Full name
                <input className="field mt-2" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Alex Morgan" />
              </label>
            )}
            <label className="block text-sm font-semibold text-slate-700">Email address
              <input className="field mt-2" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">Password
              <input className="field mt-2" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </label>
            <button className="btn-primary mt-2 w-full py-3" disabled={loading}>
              {loading ? "Please wait…" : register ? "Create account" : "Sign in"} <ArrowRight className="h-4 w-4" />
            </button>
          </form>
          {!register && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">Demo credentials are pre-filled after running the seed command.</p>}
          <p className="mt-7 text-center text-sm text-slate-500">
            {register ? "Already have an account? " : "New to TaskFlow? "}
            <Link className="font-semibold text-indigo-600 hover:text-indigo-700" to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
