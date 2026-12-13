"use client";

import { useEffect, useState } from "react";

import { ImageUpload } from "@/components/ImageUpload";
import { supabase } from "@/lib/supabase";

type Exercise = {
  id: string; name: string; category: string; muscle: string | null; level: string; duration_min: number; kcal: number;
  description: string; image: string | null; active: boolean; sort: number;
};

const CATEGORIES = ["cardio", "gym", "yoga", "stretch", "full-body"];
const MUSCLES = ["legs", "back", "chest"];
const LEVELS = ["beginner", "intermediate", "advanced"];
// Photos bundled inside the app. Or paste any https image URL.
const BUNDLED_IMAGES = [
  "ex-jump-rope", "ex-plank", "ex-athlete", "ex-curl", "ex-bench", "ex-pushup", "ex-stretch-arm",
  "cat-cardio", "cat-yoga", "cat-gym", "cat-stretch", "fav-cycling", "fav-walking",
];

const EMPTY = { id: "", name: "", category: "cardio", muscle: "", level: "beginner", duration_min: 10, kcal: 100, description: "", image: "", active: true, sort: 0 };
type Form = typeof EMPTY;

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const input = "w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest";

export default function ExercisesPage() {
  const [rows, setRows] = useState<Exercise[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [q, setQ] = useState("");

  useEffect(() => {
    let cancelled = false;
    supabase.from("exercises").select("*").order("sort").order("name").limit(500).then(({ data, error }) => {
      if (cancelled) return;
      if (error) setError(error.message); else setRows((data ?? []) as Exercise[]);
    });
    return () => { cancelled = true; };
  }, [reload]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const edit = (e: Exercise) => {
    setEditing(e.id);
    setForm({ ...e, muscle: e.muscle ?? "", image: e.image ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const reset = () => { setEditing(null); setForm(EMPTY); };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    const payload = {
      name: form.name.trim(), category: form.category, muscle: form.muscle || null, level: form.level,
      duration_min: Number(form.duration_min), kcal: Number(form.kcal), description: form.description.trim(),
      image: form.image.trim() || null, active: form.active, sort: Number(form.sort),
    };
    const res = editing
      ? await supabase.from("exercises").update(payload).eq("id", editing)
      : await supabase.from("exercises").insert({ id: form.id || slug(form.name), ...payload });
    setBusy(false);
    if (res.error) return setError(res.error.message);
    setError(null); reset(); setReload((n) => n + 1);
  };

  const toggle = async (e: Exercise) => {
    const { error } = await supabase.from("exercises").update({ active: !e.active }).eq("id", e.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };
  const remove = async (e: Exercise) => {
    if (!confirm(`Delete "${e.name}"? Users' past logs keep working. Hide it instead if unsure.`)) return;
    const { error } = await supabase.from("exercises").delete().eq("id", e.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };

  const shown = rows.filter((r) => !q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase()) || r.category.includes(q.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Exercises</h1>
      <p className="text-sm text-muted">Changes reach the app the next time a user opens it. Hidden exercises disappear from the app.</p>
      {error ? <p className="text-danger">{error}</p> : null}

      <form onSubmit={save} className="grid max-w-3xl gap-3 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{editing ? `Edit: ${editing}` : "Add exercise"}</h2>
        <input className={`${input} sm:col-span-2`} required placeholder="Name" maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />
        {!editing ? <input className={input} placeholder={`ID (auto: ${slug(form.name) || "…"})`} value={form.id} onChange={(e) => set("id", slug(e.target.value))} /> : null}
        <select className={input} value={form.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select className={input} value={form.muscle} onChange={(e) => set("muscle", e.target.value)}>
          <option value="">No muscle group</option>{MUSCLES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className={input} value={form.level} onChange={(e) => set("level", e.target.value)}>{LEVELS.map((c) => <option key={c}>{c}</option>)}</select>
        <label className="space-y-1 text-xs text-muted">Duration (min)<input className={input} type="number" min={1} max={240} required value={form.duration_min} onChange={(e) => set("duration_min", Number(e.target.value))} /></label>
        <label className="space-y-1 text-xs text-muted">Calories burned<input className={input} type="number" min={0} max={3000} required value={form.kcal} onChange={(e) => set("kcal", Number(e.target.value))} /></label>
        <label className="space-y-1 text-xs text-muted">Sort order<input className={input} type="number" value={form.sort} onChange={(e) => set("sort", Number(e.target.value))} /></label>
        <div className="space-y-1 text-xs text-muted sm:col-span-2">
          Photo (bundled key or https URL; empty = category photo)
          <div className="flex gap-2">
            <select className={input} value={BUNDLED_IMAGES.includes(form.image) ? form.image : ""} onChange={(e) => set("image", e.target.value)}>
              <option value="">Custom / none</option>{BUNDLED_IMAGES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input className={input} placeholder="https://… or key" value={form.image} onChange={(e) => set("image", e.target.value)} />
          </div>
          <ImageUpload folder="exercises" onUploaded={(url) => set("image", url)} />
        </div>
        <textarea className={`${input} sm:col-span-2`} rows={2} maxLength={500} placeholder="Description" value={form.description} onChange={(e) => set("description", e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the app</label>
        <div className="flex gap-2 sm:col-span-2">
          <button disabled={busy} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Add exercise"}</button>
          {editing ? <button type="button" onClick={reset} className="rounded-full border border-line px-5 py-2 text-sm">Cancel</button> : null}
        </div>
      </form>

      <div className="flex items-center justify-between">
        <h2 className="font-semibold">All exercises ({rows.length})</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-60 rounded-full border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-forest" />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{["Name", "Category", "Level", "Min", "kcal", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <tr key={e.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{e.name}<div className="font-mono text-xs font-normal text-muted">{e.id}</div></td>
                <td className="px-4 py-3">{e.category}{e.muscle ? ` · ${e.muscle}` : ""}</td>
                <td className="px-4 py-3 capitalize">{e.level}</td>
                <td className="px-4 py-3">{e.duration_min}</td>
                <td className="px-4 py-3">{e.kcal}</td>
                <td className="px-4 py-3">{e.active ? "Visible" : <span className="text-muted">Hidden</span>}</td>
                <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right text-xs font-semibold">
                  <button onClick={() => edit(e)} className="hover:underline">Edit</button>
                  <button onClick={() => void toggle(e)} className="hover:underline">{e.active ? "Hide" : "Show"}</button>
                  <button onClick={() => void remove(e)} className="text-danger hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {shown.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No exercises found.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
