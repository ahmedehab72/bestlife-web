"use client";

import { useEffect, useState } from "react";

import { ImageUpload } from "@/components/ImageUpload";
import { Modal } from "@/components/Modal";
import { Pagination, usePaged } from "@/components/Pagination";
import { supabase } from "@/lib/supabase";

type Move = {
  id: string; name: string; category: string; muscle: string | null; level: string; equipment: string;
  primary_muscles: string[]; secondary_muscles: string[]; instructions: string[]; tips: string;
  gif_url: string | null; frames: string[]; active: boolean; sort: number;
};

const CATEGORIES = ["cardio", "gym", "yoga", "stretch", "full-body"];
const MUSCLES = ["legs", "back", "chest", "shoulders", "arms", "core"];
const LEVELS = ["beginner", "intermediate", "advanced"];
const IMG_TYPES = ["image/gif", "image/png", "image/jpeg", "image/webp"];

const EMPTY = {
  id: "", name: "", category: "gym", muscle: "", level: "beginner", equipment: "body only",
  primary: "", secondary: "", instructions: "", tips: "", gif_url: "", frame1: "", frame2: "", active: true, sort: 0,
};
type Form = typeof EMPTY;

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const input = "w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest";
const isHttps = (u: string) => /^https:\/\//i.test(u.trim());

function Preview({ src, label }: { src: string; label: string }) {
  if (!src.trim()) return null;
  if (!isHttps(src)) return <p className="text-xs text-danger">{label}: must be an https URL.</p>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src.trim()} alt={`${label} preview`} className="h-32 w-32 rounded-xl border border-line bg-background object-cover" />;
}

export default function MovesPage() {
  const [rows, setRows] = useState<Move[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [noGif, setNoGif] = useState(false);

  useEffect(() => {
    let cancelled = false;
    supabase.from("moves").select("*").order("category").order("sort").order("name").limit(3000).then(({ data, error }) => {
      if (cancelled) return;
      setLoading(false);
      if (error) setError(error.message); else setRows((data ?? []) as Move[]);
    });
    return () => { cancelled = true; };
  }, [reload]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const add = () => { setEditing(null); setForm(EMPTY); setFormError(null); setOpen(true); };
  const edit = (m: Move) => {
    setEditing(m.id);
    setForm({
      id: m.id, name: m.name, category: m.category, muscle: m.muscle ?? "", level: m.level, equipment: m.equipment,
      primary: m.primary_muscles.join(", "), secondary: m.secondary_muscles.join(", "), instructions: m.instructions.join("\n"),
      tips: m.tips, gif_url: m.gif_url ?? "", frame1: m.frames[0] ?? "", frame2: m.frames[1] ?? "", active: m.active, sort: m.sort,
    });
    setFormError(null);
    setOpen(true);
  };
  const close = () => { setOpen(false); setEditing(null); setForm(EMPTY); setFormError(null); };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const id = form.id || slug(form.name);
    if (!editing && !/^[a-z0-9-]{2,60}$/.test(id)) return setFormError("ID must be 2-60 chars: lowercase letters, digits, dashes.");
    for (const [label, u] of [["GIF", form.gif_url], ["Frame 1", form.frame1], ["Frame 2", form.frame2]] as const) {
      if (u.trim() && !isHttps(u)) return setFormError(`${label} must be an https URL.`);
    }
    setBusy(true);
    const payload = {
      name: form.name.trim(), category: form.category, muscle: form.muscle || null, level: form.level,
      equipment: form.equipment.trim() || "body only", primary_muscles: csv(form.primary), secondary_muscles: csv(form.secondary),
      instructions: lines(form.instructions), tips: form.tips.trim(), gif_url: form.gif_url.trim() || null,
      frames: [form.frame1, form.frame2].map((f) => f.trim()).filter(Boolean),
      active: form.active, sort: Number(form.sort),
    };
    const res = editing
      ? await supabase.from("moves").update(payload).eq("id", editing)
      : await supabase.from("moves").insert({ id, ...payload });
    setBusy(false);
    if (res.error) return setFormError(res.error.message);
    setError(null); close(); setReload((n) => n + 1);
  };

  const toggle = async (m: Move) => {
    const { error } = await supabase.from("moves").update({ active: !m.active }).eq("id", m.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };
  const remove = async (m: Move) => {
    if (!confirm(`Delete "${m.name}"? Plans that use it will skip it. Hide it instead if unsure.`)) return;
    const { error } = await supabase.from("moves").delete().eq("id", m.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };

  const t = q.trim().toLowerCase();
  const shown = rows.filter((r) => (cat === "all" || r.category === cat || r.muscle === cat) && (!noGif || !r.gif_url) && (!t || r.name.toLowerCase().includes(t) || r.id.includes(t) || r.equipment.toLowerCase().includes(t)));
  const paged = usePaged(shown, 10, `${q}|${cat}|${noGif}`);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Moves</h1>
          <p className="text-sm text-muted">Single exercises with animation, muscles and steps. Add them to workout plans on the Exercises page.</p>
        </div>
        <button onClick={add} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface">Add move</button>
      </div>
      {error ? <p className="text-danger">{error}</p> : null}

      {open ? (
        <Modal wide title={editing ? `Edit move: ${editing}` : "Add move"} onClose={close}>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <input className={`${input} sm:col-span-2`} required placeholder="Name" maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />
            {!editing ? <input className={`${input} sm:col-span-2`} placeholder={`ID (auto: ${slug(form.name) || "…"})`} value={form.id} onChange={(e) => set("id", slug(e.target.value))} /> : null}
            <select className={input} value={form.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            <select className={input} value={form.muscle} onChange={(e) => set("muscle", e.target.value)}>
              <option value="">No muscle group</option>{MUSCLES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select className={input} value={form.level} onChange={(e) => set("level", e.target.value)}>{LEVELS.map((c) => <option key={c}>{c}</option>)}</select>
            <input className={input} placeholder="Equipment (e.g. dumbbell)" maxLength={60} value={form.equipment} onChange={(e) => set("equipment", e.target.value)} />
            <label className="space-y-1 text-xs text-muted">Primary muscles (comma separated)<input className={input} placeholder="quadriceps, glutes" value={form.primary} onChange={(e) => set("primary", e.target.value)} /></label>
            <label className="space-y-1 text-xs text-muted">Secondary muscles (comma separated)<input className={input} placeholder="hamstrings, calves" value={form.secondary} onChange={(e) => set("secondary", e.target.value)} /></label>
            <label className="space-y-1 text-xs text-muted sm:col-span-2">Instructions (one step per line)
              <textarea className={input} rows={5} value={form.instructions} onChange={(e) => set("instructions", e.target.value)} /></label>
            <label className="space-y-1 text-xs text-muted sm:col-span-2">Tips
              <textarea className={input} rows={2} maxLength={600} value={form.tips} onChange={(e) => set("tips", e.target.value)} /></label>

            <div className="space-y-2 text-xs text-muted sm:col-span-2">
              Animated GIF (upload up to 8 MB, or paste an https URL)
              <input className={input} placeholder="https://…/move.gif" maxLength={500} value={form.gif_url} onChange={(e) => set("gif_url", e.target.value)} />
              <ImageUpload folder="moves" accept={IMG_TYPES} maxMb={8} label="Upload GIF / image" onUploaded={(u) => set("gif_url", u)} />
              <Preview src={form.gif_url} label="GIF" />
            </div>

            <div className="space-y-2 text-xs text-muted sm:col-span-2">
              Fallback frames (optional; the app flips between them when there is no GIF)
              <div className="grid gap-3 sm:grid-cols-2">
                {(["frame1", "frame2"] as const).map((k, n) => (
                  <div key={k} className="space-y-2">
                    <input className={input} placeholder={`Frame ${n + 1} https URL`} value={form[k]} onChange={(e) => set(k, e.target.value)} />
                    <ImageUpload folder="moves" accept={IMG_TYPES} maxMb={8} label={`Upload frame ${n + 1}`} onUploaded={(u) => set(k, u)} />
                    <Preview src={form[k]} label={`Frame ${n + 1}`} />
                  </div>
                ))}
              </div>
            </div>

            <label className="space-y-1 text-xs text-muted">Sort order<input className={input} type="number" value={form.sort} onChange={(e) => set("sort", Number(e.target.value))} /></label>
            <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the app</label>
            {formError ? <p className="text-sm text-danger sm:col-span-2">{formError}</p> : null}
            <div className="flex gap-2 sm:col-span-2">
              <button disabled={busy} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Add move"}</button>
              <button type="button" onClick={close} className="rounded-full border border-line px-5 py-2 text-sm">Cancel</button>
            </div>
          </form>
        </Modal>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">All moves ({shown.length}{shown.length !== rows.length ? ` of ${rows.length}` : ""})</h2>
        <div className="flex gap-2">
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-full border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-forest">
            <option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            <optgroup label="Gym muscle">{MUSCLES.map((c) => <option key={c}>{c}</option>)}</optgroup>
          </select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={noGif} onChange={(e) => setNoGif(e.target.checked)} /> Missing GIF</label>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-60 rounded-full border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-forest" />
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{["", "Name", "Category", "Level", "Equipment", "Status", ""].map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {paged.items.map((m) => {
              const thumb = m.gif_url || m.frames[0];
              return (
                <tr key={m.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    {thumb
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={thumb} alt="" loading="lazy" className="h-12 w-12 rounded-lg border border-line bg-background object-cover" />
                      : <div className="h-12 w-12 rounded-lg border border-dashed border-line" />}
                  </td>
                  <td className="px-4 py-3 font-medium">{m.name}<div className="font-mono text-xs font-normal text-muted">{m.id}</div></td>
                  <td className="px-4 py-3">{m.category}{m.muscle ? ` · ${m.muscle}` : ""}</td>
                  <td className="px-4 py-3 capitalize">{m.level}</td>
                  <td className="px-4 py-3">{m.equipment}</td>
                  <td className="px-4 py-3">{m.active ? "Visible" : <span className="text-muted">Hidden</span>}</td>
                  <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right text-xs font-semibold">
                    <button onClick={() => edit(m)} className="hover:underline">Edit</button>
                    <button onClick={() => void toggle(m)} className="hover:underline">{m.active ? "Hide" : "Show"}</button>
                    <button onClick={() => void remove(m)} className="text-danger hover:underline">Delete</button>
                  </td>
                </tr>
              );
            })}
            {loading ? <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">Loading…</td></tr>
              : shown.length === 0 ? <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No moves found.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <Pagination {...paged.props} />
    </div>
  );
}
