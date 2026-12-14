"use client";

import { useEffect, useState } from "react";

import { ImageUpload } from "@/components/ImageUpload";
import { Modal } from "@/components/Modal";
import { Pagination, usePaged } from "@/components/Pagination";
import { supabase } from "@/lib/supabase";

type Food = { id: string; name: string; serving: string; calories: number; protein: number; carbs: number; fat: number };

type Item = { foodId: string; servings: number };
type Plan = { id: string; name: string; type: string; goals: string[]; items: Item[]; image: string | null; active: boolean; sort: number };

const TYPES = ["breakfast", "lunch", "dinner", "snack"];
const GOALS = [
  { id: "lose", label: "Lose weight" },
  { id: "maintain", label: "Maintain" },
  { id: "gain", label: "Gain" },
];
// Photos bundled inside the app. Plans with a photo show as featured cards. Or paste an https URL.
const BUNDLED_IMAGES = ["meal-greek-salad", "meal-veg-salad", "fav-meal", "macro-protein", "macro-carbs", "macro-fat"];

const EMPTY = { id: "", name: "", type: "lunch", goals: ["maintain"] as string[], items: [] as Item[], image: "", active: true, sort: 0 };
type Form = typeof EMPTY;

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const input = "w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest";

function totals(items: Item[], foods: Food[]) {
  let kcal = 0, p = 0, c = 0, f = 0;
  for (const it of items) {
    const food = foods.find((x) => x.id === it.foodId);
    if (!food) continue;
    kcal += food.calories * it.servings; p += food.protein * it.servings; c += food.carbs * it.servings; f += food.fat * it.servings;
  }
  return { kcal: Math.round(kcal), p: Math.round(p), c: Math.round(c), f: Math.round(f) };
}

export default function MealPlansPage() {
  const [rows, setRows] = useState<Plan[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [foods, setFoods] = useState<Food[]>([]);

  useEffect(() => {
    supabase.from("foods").select("id, name, serving, calories, protein, carbs, fat").eq("active", true).order("name").limit(1000)
      .then(({ data }) => setFoods((data ?? []) as Food[]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    supabase.from("meal_plans").select("*").order("sort").order("name").limit(500).then(({ data, error }) => {
      if (cancelled) return;
      setLoading(false);
      if (error) setError(error.message); else setRows((data ?? []) as Plan[]);
    });
    return () => { cancelled = true; };
  }, [reload]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (i: number, patch: Partial<Item>) => set("items", form.items.map((it, n) => (n === i ? { ...it, ...patch } : it)));
  const toggleGoal = (g: string) => set("goals", form.goals.includes(g) ? form.goals.filter((x) => x !== g) : [...form.goals, g]);

  const add = () => { setEditing(null); setForm(EMPTY); setFormError(null); setOpen(true); };
  const edit = (pl: Plan) => {
    setEditing(pl.id);
    setForm({ ...pl, image: pl.image ?? "" });
    setFormError(null);
    setOpen(true);
  };
  const close = () => { setOpen(false); setEditing(null); setForm(EMPTY); setFormError(null); };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (form.items.length === 0) return setFormError("Add at least one food.");
    if (form.goals.length === 0) return setFormError("Pick at least one goal.");
    setBusy(true);
    const payload = {
      name: form.name.trim(), type: form.type, goals: form.goals, items: form.items.map((i) => ({ foodId: i.foodId, servings: Number(i.servings) })),
      image: form.image.trim() || null, active: form.active, sort: Number(form.sort),
    };
    const res = editing
      ? await supabase.from("meal_plans").update(payload).eq("id", editing)
      : await supabase.from("meal_plans").insert({ id: form.id || slug(form.name), ...payload });
    setBusy(false);
    if (res.error) return setFormError(res.error.message);
    setError(null); close(); setReload((n) => n + 1);
  };

  const toggle = async (pl: Plan) => {
    const { error } = await supabase.from("meal_plans").update({ active: !pl.active }).eq("id", pl.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };
  const remove = async (pl: Plan) => {
    if (!confirm(`Delete "${pl.name}"?`)) return;
    const { error } = await supabase.from("meal_plans").delete().eq("id", pl.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };

  const t = totals(form.items, foods);
  const paged = usePaged(rows);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Meal plans</h1>
          <p className="text-sm text-muted">Foods come from the Foods page. Changes reach users the next time they open the app.</p>
        </div>
        <button onClick={add} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface">Add meal plan</button>
      </div>
      {error ? <p className="text-danger">{error}</p> : null}

      {open ? <Modal wide title={editing ? `Edit meal plan: ${editing}` : "Add meal plan"} onClose={close}>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <input className={`${input} sm:col-span-2`} required placeholder="Name" maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />
        {!editing ? <input className={input} placeholder={`ID (auto: ${slug(form.name) || "…"})`} value={form.id} onChange={(e) => set("id", slug(e.target.value))} /> : null}
        <select className={input} value={form.type} onChange={(e) => set("type", e.target.value)}>{TYPES.map((c) => <option key={c}>{c}</option>)}</select>

        <div className="flex flex-wrap items-center gap-4 text-sm sm:col-span-2">
          <span className="text-xs text-muted">Suits goals:</span>
          {GOALS.map((g) => (
            <label key={g.id} className="flex items-center gap-1.5"><input type="checkbox" checked={form.goals.includes(g.id)} onChange={() => toggleGoal(g.id)} />{g.label}</label>
          ))}
        </div>

        <div className="space-y-2 sm:col-span-2">
          <div className="text-xs text-muted">Foods</div>
          {form.items.map((it, i) => (
            <div key={i} className="flex gap-2">
              <select className={input} value={it.foodId} onChange={(e) => setItem(i, { foodId: e.target.value })}>
                {foods.map((f) => <option key={f.id} value={f.id}>{f.name} — {f.serving} ({f.calories} kcal)</option>)}
              </select>
              <input className={`${input} w-24`} type="number" min={0.5} max={20} step={0.5} value={it.servings} onChange={(e) => setItem(i, { servings: Number(e.target.value) })} />
              <button type="button" onClick={() => set("items", form.items.filter((_, n) => n !== i))} className="px-2 text-danger" aria-label="Remove">✕</button>
            </div>
          ))}
          <button type="button" onClick={() => foods[0] && set("items", [...form.items, { foodId: foods[0].id, servings: 1 }])} className="text-sm font-semibold hover:underline">+ Add food</button>
          <div className="text-sm text-muted">Total: <b className="text-forest">{t.kcal} kcal</b> · {t.p}P · {t.c}C · {t.f}F</div>
        </div>

        <div className="space-y-1 text-xs text-muted sm:col-span-2">
          Photo (bundled key or https URL; plans with a photo show as featured cards)
          <div className="flex gap-2">
            <select className={input} value={BUNDLED_IMAGES.includes(form.image) ? form.image : ""} onChange={(e) => set("image", e.target.value)}>
              <option value="">Custom / none</option>{BUNDLED_IMAGES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input className={input} placeholder="https://… or key" value={form.image} onChange={(e) => set("image", e.target.value)} />
          </div>
          <ImageUpload folder="meal-plans" onUploaded={(url) => set("image", url)} />
        </div>
        <label className="space-y-1 text-xs text-muted">Sort order<input className={input} type="number" value={form.sort} onChange={(e) => set("sort", Number(e.target.value))} /></label>
        <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the app</label>
        {formError ? <p className="text-sm text-danger sm:col-span-2">{formError}</p> : null}
        <div className="flex gap-2 sm:col-span-2">
          <button disabled={busy} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Add plan"}</button>
          <button type="button" onClick={close} className="rounded-full border border-line px-5 py-2 text-sm">Cancel</button>
        </div>
      </form>
      </Modal> : null}

      <h2 className="font-semibold">All plans ({rows.length})</h2>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{["Name", "Meal", "Goals", "kcal", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {paged.items.map((pl) => (
              <tr key={pl.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{pl.name}{pl.image ? <span className="ml-2 rounded-full bg-pink-soft px-2 py-0.5 text-xs font-normal">featured</span> : null}
                  <div className="font-mono text-xs font-normal text-muted">{pl.id}</div></td>
                <td className="px-4 py-3 capitalize">{pl.type}</td>
                <td className="px-4 py-3">{pl.goals.join(", ")}</td>
                <td className="px-4 py-3">{totals(pl.items, foods).kcal}</td>
                <td className="px-4 py-3">{pl.active ? "Visible" : <span className="text-muted">Hidden</span>}</td>
                <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right text-xs font-semibold">
                  <button onClick={() => edit(pl)} className="hover:underline">Edit</button>
                  <button onClick={() => void toggle(pl)} className="hover:underline">{pl.active ? "Hide" : "Show"}</button>
                  <button onClick={() => void remove(pl)} className="text-danger hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {loading ? <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">Loading…</td></tr> : rows.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No meal plans yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <Pagination {...paged.props} />
    </div>
  );
}
