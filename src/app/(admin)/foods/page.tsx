"use client";

import { useEffect, useState } from "react";

import { Modal } from "@/components/Modal";
import { Pagination, usePaged } from "@/components/Pagination";
import { supabase } from "@/lib/supabase";

type Food = { id: string; name: string; serving: string; calories: number; protein: number; carbs: number; fat: number; active: boolean; sort: number };

const EMPTY = { id: "", name: "", serving: "1 serving", calories: 100, protein: 0, carbs: 0, fat: 0, active: true, sort: 0 };
type Form = typeof EMPTY;

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const input = "w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest";

export default function FoodsPage() {
  const [rows, setRows] = useState<Food[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [q, setQ] = useState("");

  useEffect(() => {
    let cancelled = false;
    supabase.from("foods").select("*").order("sort").order("name").limit(2000).then(({ data, error }) => {
      if (cancelled) return;
      setLoading(false);
      if (error) setError(error.message); else setRows((data ?? []) as Food[]);
    });
    return () => { cancelled = true; };
  }, [reload]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const add = () => { setEditing(null); setForm(EMPTY); setFormError(null); setOpen(true); };
  const edit = (f: Food) => { setEditing(f.id); setForm({ ...f }); setFormError(null); setOpen(true); };
  const close = () => { setOpen(false); setEditing(null); setForm(EMPTY); setFormError(null); };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    const payload = {
      name: form.name.trim(), serving: form.serving.trim(), calories: Number(form.calories),
      protein: Number(form.protein), carbs: Number(form.carbs), fat: Number(form.fat), active: form.active, sort: Number(form.sort),
    };
    const res = editing
      ? await supabase.from("foods").update(payload).eq("id", editing)
      : await supabase.from("foods").insert({ id: form.id || slug(form.name), ...payload });
    setBusy(false);
    if (res.error) return setFormError(res.error.message);
    setError(null); close(); setReload((n) => n + 1);
  };

  const toggle = async (f: Food) => {
    const { error } = await supabase.from("foods").update({ active: !f.active }).eq("id", f.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };
  const remove = async (f: Food) => {
    if (!confirm(`Delete "${f.name}"? Meal plans or logs that use it will show it as unknown. Hide it instead if unsure.`)) return;
    const { error } = await supabase.from("foods").delete().eq("id", f.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };

  const shown = rows.filter((r) => !q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const paged = usePaged(shown, 10, q);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Foods</h1>
          <p className="text-sm text-muted">Values are per serving. Changes reach the app the next time a user opens it.</p>
        </div>
        <button onClick={add} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface">Add food</button>
      </div>
      {error ? <p className="text-danger">{error}</p> : null}


      {open ? <Modal title={editing ? `Edit food: ${editing}` : "Add food"} onClose={close}>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-4">
          <input className={`${input} sm:col-span-2`} required placeholder="Name" maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />
          <input className={`${input} sm:col-span-2`} required placeholder="Serving (e.g. 1 cup, 100 g)" maxLength={60} value={form.serving} onChange={(e) => set("serving", e.target.value)} />
          {!editing ? <input className={`${input} sm:col-span-4`} placeholder={`ID (auto: ${slug(form.name) || "…"})`} value={form.id} onChange={(e) => set("id", slug(e.target.value))} /> : null}
          <label className="space-y-1 text-xs text-muted">Calories<input className={input} type="number" min={0} max={5000} required value={form.calories} onChange={(e) => set("calories", Number(e.target.value))} /></label>
          <label className="space-y-1 text-xs text-muted">Protein (g)<input className={input} type="number" min={0} step={0.1} value={form.protein} onChange={(e) => set("protein", Number(e.target.value))} /></label>
          <label className="space-y-1 text-xs text-muted">Carbs (g)<input className={input} type="number" min={0} step={0.1} value={form.carbs} onChange={(e) => set("carbs", Number(e.target.value))} /></label>
          <label className="space-y-1 text-xs text-muted">Fat (g)<input className={input} type="number" min={0} step={0.1} value={form.fat} onChange={(e) => set("fat", Number(e.target.value))} /></label>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the app</label>
          {formError ? <p className="text-sm text-danger sm:col-span-4">{formError}</p> : null}
          <div className="flex gap-2 sm:col-span-4">
            <button disabled={busy} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Add food"}</button>
            <button type="button" onClick={close} className="rounded-full border border-line px-5 py-2 text-sm">Cancel</button>
          </div>
        </form>
      </Modal> : null}

      <div className="flex items-center justify-between">
        <h2 className="font-semibold">All foods ({rows.length})</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-60 rounded-full border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-forest" />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{["Name", "Serving", "kcal", "P", "C", "F", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {paged.items.map((f) => (
              <tr key={f.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{f.name}<div className="font-mono text-xs font-normal text-muted">{f.id}</div></td>
                <td className="px-4 py-3">{f.serving}</td>
                <td className="px-4 py-3">{f.calories}</td>
                <td className="px-4 py-3">{f.protein}</td>
                <td className="px-4 py-3">{f.carbs}</td>
                <td className="px-4 py-3">{f.fat}</td>
                <td className="px-4 py-3">{f.active ? "Visible" : <span className="text-muted">Hidden</span>}</td>
                <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right text-xs font-semibold">
                  <button onClick={() => edit(f)} className="hover:underline">Edit</button>
                  <button onClick={() => void toggle(f)} className="hover:underline">{f.active ? "Hide" : "Show"}</button>
                  <button onClick={() => void remove(f)} className="text-danger hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {loading ? <tr><td colSpan={8} className="px-4 py-10 text-center text-muted">Loading…</td></tr> : shown.length === 0 ? <tr><td colSpan={8} className="px-4 py-10 text-center text-muted">No foods found.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <Pagination {...paged.props} />
    </div>
  );
}
