"use client";

import { useEffect, useState } from "react";

import { ImageUpload } from "@/components/ImageUpload";
import { Modal } from "@/components/Modal";
import { Pagination, usePaged } from "@/components/Pagination";
import { supabase } from "@/lib/supabase";

type Drink = {
  id: string; name: string; category: string; hydration: number; caffeine_per_100ml: number; kcal_per_100ml: number;
  sugar_g_per_100ml: number; icon: string; image: string | null; description: string; benefits: string[] | null;
  tip: string; active: boolean; sort: number;
};

const CATEGORIES = ["water", "hot", "cold", "dairy", "juice", "energy", "other"];
const ICONS = ["Droplet", "Coffee", "CupSoda", "GlassWater", "Milk", "Sparkles", "Blend", "Zap", "Leaf", "Citrus", "Flame", "Snowflake"];

const EMPTY = {
  id: "", name: "", category: "water", hydrationPct: 100, caffeine: 0, kcal: 0, sugar: 0, icon: "Droplet", image: "",
  description: "", benefits: "", tip: "", active: true, sort: 0,
};
type Form = typeof EMPTY;

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const input = "w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest";

const inRange = (v: number, min: number, max: number) => Number.isFinite(v) && v >= min && v <= max;

/** Mirrors the drink_types table constraints so errors show before a round trip. */
function validate(f: Form, creating: boolean): string | null {
  const name = f.name.trim();
  if (name.length < 1 || name.length > 80) return "Name must be 1 to 80 characters.";
  if (creating && !/^[a-z0-9-]{2,60}$/.test(f.id || slug(f.name))) return "ID must be 2 to 60 characters: lowercase letters, numbers and dashes.";
  if (!CATEGORIES.includes(f.category)) return "Pick a valid category.";
  if (!inRange(Number(f.hydrationPct), 0, 100)) return "Hydration must be between 0 and 100 %.";
  if (!inRange(Number(f.caffeine), 0, 500)) return "Caffeine must be between 0 and 500 mg per 100 ml.";
  if (!inRange(Number(f.kcal), 0, 900)) return "Calories must be between 0 and 900 per 100 ml.";
  if (!inRange(Number(f.sugar), 0, 100)) return "Sugar must be between 0 and 100 g per 100 ml.";
  if (!ICONS.includes(f.icon)) return "Pick an icon from the list.";
  const image = f.image.trim();
  if (image.length > 500) return "Image URL must be at most 500 characters.";
  if (image && !/^https:\/\//i.test(image)) return "Image must be an https:// URL.";
  if (f.description.trim().length > 500) return "Description must be at most 500 characters.";
  if (f.tip.trim().length > 300) return "Tip must be at most 300 characters.";
  if (!Number.isInteger(Number(f.sort))) return "Sort order must be a whole number.";
  return null;
}

export default function DrinksPage() {
  const [rows, setRows] = useState<Drink[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");

  useEffect(() => {
    let cancelled = false;
    supabase.from("drink_types").select("*").order("sort").order("name").limit(500).then(({ data, error }) => {
      if (cancelled) return;
      setLoading(false);
      if (error) setError(error.message); else setRows((data ?? []) as Drink[]);
    });
    return () => { cancelled = true; };
  }, [reload]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const add = () => { setEditing(null); setForm(EMPTY); setFormError(null); setOpen(true); };
  const edit = (d: Drink) => {
    setEditing(d.id);
    setForm({
      id: d.id, name: d.name, category: d.category, hydrationPct: Math.round(Number(d.hydration) * 100),
      caffeine: Number(d.caffeine_per_100ml), kcal: Number(d.kcal_per_100ml), sugar: Number(d.sugar_g_per_100ml),
      icon: d.icon, image: d.image ?? "", description: d.description, benefits: (d.benefits ?? []).join("\n"),
      tip: d.tip, active: d.active, sort: d.sort,
    });
    setFormError(null);
    setOpen(true);
  };
  const close = () => { setOpen(false); setEditing(null); setForm(EMPTY); setFormError(null); };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const problem = validate(form, !editing);
    if (problem) return setFormError(problem);
    setBusy(true);
    const payload = {
      name: form.name.trim(), category: form.category, hydration: Math.round(Number(form.hydrationPct)) / 100,
      caffeine_per_100ml: Number(form.caffeine), kcal_per_100ml: Number(form.kcal), sugar_g_per_100ml: Number(form.sugar),
      icon: form.icon, image: form.image.trim() || null, description: form.description.trim(),
      benefits: form.benefits.split("\n").map((b) => b.trim()).filter(Boolean), tip: form.tip.trim(),
      active: form.active, sort: Number(form.sort),
    };
    const res = editing
      ? await supabase.from("drink_types").update(payload).eq("id", editing)
      : await supabase.from("drink_types").insert({ id: form.id || slug(form.name), ...payload });
    setBusy(false);
    if (res.error) return setFormError(res.error.message);
    setError(null); close(); setReload((n) => n + 1);
  };

  const toggle = async (d: Drink) => {
    const { error } = await supabase.from("drink_types").update({ active: !d.active }).eq("id", d.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };
  const remove = async (d: Drink) => {
    if (!confirm(`Delete "${d.name}"? Users' past drink logs keep working. Hide it instead if unsure.`)) return;
    const { error } = await supabase.from("drink_types").delete().eq("id", d.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };

  const term = q.trim().toLowerCase();
  const shown = rows.filter((r) => (!cat || r.category === cat) && (!term || r.name.toLowerCase().includes(term) || r.id.includes(term)));
  const paged = usePaged(shown, 10, `${q}|${cat}`);
  const preview = form.image.trim();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Drinks</h1>
          <p className="text-sm text-muted">Water and drinks catalogue. Values are per 100 ml. Changes reach the app the next time a user opens it. Hidden drinks disappear from the app.</p>
        </div>
        <button onClick={add} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface">Add drink</button>
      </div>
      {error ? <p className="text-danger">{error}</p> : null}

      {open ? (
        <Modal wide title={editing ? `Edit drink: ${editing}` : "Add drink"} onClose={close}>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <input className={`${input} sm:col-span-2`} required placeholder="Name" maxLength={80} value={form.name} onChange={(e) => set("name", e.target.value)} />
            {!editing ? <input className={input} placeholder={`ID (auto: ${slug(form.name) || "…"})`} value={form.id} onChange={(e) => set("id", slug(e.target.value))} /> : null}
            <label className="space-y-1 text-xs text-muted">Category
              <select className={input} value={form.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="space-y-1 text-xs text-muted">Hydration (%)
              <input className={input} type="number" min={0} max={100} step={1} required value={form.hydrationPct} onChange={(e) => set("hydrationPct", Number(e.target.value))} /></label>
            <label className="space-y-1 text-xs text-muted">Caffeine (mg per 100 ml)
              <input className={input} type="number" min={0} max={500} step={0.1} required value={form.caffeine} onChange={(e) => set("caffeine", Number(e.target.value))} /></label>
            <label className="space-y-1 text-xs text-muted">Calories (kcal per 100 ml)
              <input className={input} type="number" min={0} max={900} step={0.1} required value={form.kcal} onChange={(e) => set("kcal", Number(e.target.value))} /></label>
            <label className="space-y-1 text-xs text-muted">Sugar (g per 100 ml)
              <input className={input} type="number" min={0} max={100} step={0.1} required value={form.sugar} onChange={(e) => set("sugar", Number(e.target.value))} /></label>
            <label className="space-y-1 text-xs text-muted">Icon
              <select className={input} value={form.icon} onChange={(e) => set("icon", e.target.value)}>{ICONS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="space-y-1 text-xs text-muted">Sort order<input className={input} type="number" step={1} value={form.sort} onChange={(e) => set("sort", Number(e.target.value))} /></label>

            <div className="space-y-1 text-xs text-muted sm:col-span-2">
              Image (optional https URL; empty = the icon is shown)
              <input className={input} placeholder="https://…" maxLength={500} value={form.image} onChange={(e) => set("image", e.target.value)} />
              <ImageUpload folder="drinks" onUploaded={(url) => set("image", url)} />
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Preview" className="mt-2 h-20 w-20 rounded-xl border border-line object-cover" />
              ) : null}
            </div>
            <textarea className={`${input} sm:col-span-2`} rows={2} maxLength={500} placeholder="Description" value={form.description} onChange={(e) => set("description", e.target.value)} />
            <textarea className={`${input} sm:col-span-2`} rows={3} placeholder="Benefits (one per line)" value={form.benefits} onChange={(e) => set("benefits", e.target.value)} />
            <input className={`${input} sm:col-span-2`} maxLength={300} placeholder="Tip" value={form.tip} onChange={(e) => set("tip", e.target.value)} />
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the app</label>
            {formError ? <p className="text-sm text-danger sm:col-span-2">{formError}</p> : null}
            <div className="flex gap-2 sm:col-span-2">
              <button disabled={busy} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Add drink"}</button>
              <button type="button" onClick={close} className="rounded-full border border-line px-5 py-2 text-sm">Cancel</button>
            </div>
          </form>
        </Modal>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">All drinks ({rows.length})</h2>
        <div className="flex gap-2">
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-full border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-forest">
            <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-60 rounded-full border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-forest" />
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{["Name", "Category", "Hydration", "Caffeine", "kcal", "Sugar", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {paged.items.map((d) => (
              <tr key={d.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">
                  <div className="flex items-center gap-3">
                    {d.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={d.image} alt="" className="h-9 w-9 rounded-lg border border-line object-cover" />
                    ) : null}
                    <div>{d.name}<div className="font-mono text-xs font-normal text-muted">{d.id} · {d.icon}</div></div>
                  </div>
                </td>
                <td className="px-4 py-3">{d.category}</td>
                <td className="px-4 py-3">{Math.round(Number(d.hydration) * 100)}%</td>
                <td className="px-4 py-3">{Number(d.caffeine_per_100ml)} mg</td>
                <td className="px-4 py-3">{Number(d.kcal_per_100ml)}</td>
                <td className="px-4 py-3">{Number(d.sugar_g_per_100ml)} g</td>
                <td className="px-4 py-3">{d.active ? "Visible" : <span className="text-muted">Hidden</span>}</td>
                <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right text-xs font-semibold">
                  <button onClick={() => edit(d)} className="hover:underline">Edit</button>
                  <button onClick={() => void toggle(d)} className="hover:underline">{d.active ? "Hide" : "Show"}</button>
                  <button onClick={() => void remove(d)} className="text-danger hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {loading ? <tr><td colSpan={8} className="px-4 py-10 text-center text-muted">Loading…</td></tr>
              : shown.length === 0 ? <tr><td colSpan={8} className="px-4 py-10 text-center text-muted">No drinks found.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <Pagination {...paged.props} />
    </div>
  );
}
