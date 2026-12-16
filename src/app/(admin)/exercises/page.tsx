"use client";

import { useEffect, useMemo, useState } from "react";

import { ImageUpload } from "@/components/ImageUpload";
import { Modal } from "@/components/Modal";
import { Pagination, usePaged } from "@/components/Pagination";
import { supabase } from "@/lib/supabase";

type PlanMove = {
  move_id: string; seconds: number; rest: number;
  /** Strength workouts: sets x reps ("sec" = timed hold) and the part of the muscle trained. */
  sets?: number; reps_min?: number; reps_max?: number; unit?: "reps" | "sec"; focus?: string;
};
type MoveOpt = { id: string; name: string; category: string };
type Exercise = {
  id: string; name: string; category: string; muscle: string | null; level: string; duration_min: number; kcal: number;
  description: string; image: string | null; active: boolean; sort: number; moves: PlanMove[] | null;
};

const CATEGORIES = ["cardio", "gym", "yoga", "stretch", "full-body"];
const MUSCLES = ["legs", "back", "chest", "shoulders", "arms", "core"];
const LEVELS = ["beginner", "intermediate", "advanced"];
// Photos bundled inside the app. Or paste any https image URL.
const BUNDLED_IMAGES = [
  "ex-jump-rope", "ex-plank", "ex-athlete", "ex-curl", "ex-bench", "ex-pushup", "ex-stretch-arm",
  "cat-cardio", "cat-yoga", "cat-gym", "cat-stretch", "fav-cycling", "fav-walking",
];

const CATEGORY_IMAGE: Record<string, string> = { yoga: "cat-yoga", gym: "cat-gym", cardio: "cat-cardio", stretch: "cat-stretch", "full-body": "ex-jump-rope" };

/** The photo the app shows: an uploaded URL, a bundled one (copied to public/app-images), or the category's. */
function ExercisePhoto({ image, category, className }: { image: string | null; category: string; className: string }) {
  const own = image?.trim() ?? "";
  const src = /^https:\/\//.test(own) ? own : `/app-images/${BUNDLED_IMAGES.includes(own) ? own : CATEGORY_IMAGE[category]}.png`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" className={`rounded-lg border border-line bg-background object-cover ${className}`} />;
}

const EMPTY = {
  id: "", name: "", category: "cardio", muscle: "", level: "beginner", duration_min: 10, kcal: 100, description: "", image: "",
  active: true, sort: 0, moves: [] as PlanMove[],
};
type Form = typeof EMPTY;

const num = (v: unknown, min: number, fallback: number) => Math.max(min, Math.round(Number(v)) || fallback);
/** Keeps only what the app understands; strength fields are saved only when the move has sets. */
const cleanMove = (m: PlanMove): PlanMove => {
  const base = { move_id: m.move_id, seconds: num(m.seconds, 1, 1), rest: num(m.rest, 0, 0) };
  if (!m.sets) return base;
  const reps_min = num(m.reps_min, 1, 8);
  return { ...base, sets: num(m.sets, 1, 3), reps_min, reps_max: Math.max(reps_min, num(m.reps_max, 1, 12)), unit: m.unit === "sec" ? "sec" : "reps", focus: (m.focus ?? "").trim() };
};
const NEW_STRENGTH = { sets: 3, reps_min: 8, reps_max: 12, unit: "reps" as const, rest: 90 };
const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const input = "w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest";

/** Searchable picker over active moves. */
function MovePicker({ moves, onPick }: { moves: MoveOpt[]; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return moves.filter((m) => !t || m.name.toLowerCase().includes(t) || m.category.includes(t)).slice(0, 30);
  }, [moves, q]);
  return (
    <div className="relative">
      <input
        className={input} placeholder="+ Add a move (type to search)" value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open ? (
        <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-line bg-surface shadow-lg">
          {list.map((m) => (
            <li key={m.id}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(m.id); setQ(""); setOpen(false); }}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-background">
                <span>{m.name}</span><span className="text-xs text-muted">{m.category}</span>
              </button>
            </li>
          ))}
          {list.length === 0 ? <li className="px-3 py-2 text-sm text-muted">No active moves match.</li> : null}
        </ul>
      ) : null}
    </div>
  );
}

export default function ExercisesPage() {
  const [rows, setRows] = useState<Exercise[]>([]);
  const [moves, setMoves] = useState<MoveOpt[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [q, setQ] = useState("");

  useEffect(() => {
    supabase.from("moves").select("id, name, category").eq("active", true).order("name").limit(2000)
      .then(({ data }) => setMoves((data ?? []) as MoveOpt[]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    supabase.from("exercises").select("*").order("sort").order("name").limit(500).then(({ data, error }) => {
      if (cancelled) return;
      setLoading(false);
      if (error) setError(error.message); else setRows((data ?? []) as Exercise[]);
    });
    return () => { cancelled = true; };
  }, [reload]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const moveName = (id: string) => moves.find((m) => m.id === id)?.name ?? `${id} (inactive/unknown)`;
  const setMove = (i: number, patch: Partial<PlanMove>) => set("moves", form.moves.map((m, n) => (n === i ? { ...m, ...patch } : m)));
  const shift = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= form.moves.length) return;
    const next = [...form.moves];
    [next[i], next[j]] = [next[j], next[i]];
    set("moves", next);
  };

  const add = () => { setEditing(null); setForm(EMPTY); setFormError(null); setOpen(true); };
  const edit = (e: Exercise) => {
    setEditing(e.id);
    setForm({ ...e, muscle: e.muscle ?? "", image: e.image ?? "", moves: e.moves ?? [] });
    setFormError(null);
    setOpen(true);
  };
  const close = () => { setOpen(false); setEditing(null); setForm(EMPTY); setFormError(null); };

  const save = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    const payload = {
      name: form.name.trim(), category: form.category, muscle: form.muscle || null, level: form.level,
      duration_min: Number(form.duration_min), kcal: Number(form.kcal), description: form.description.trim(),
      image: form.image.trim() || null, active: form.active, sort: Number(form.sort),
      moves: form.moves.map(cleanMove),
    };
    const res = editing
      ? await supabase.from("exercises").update(payload).eq("id", editing)
      : await supabase.from("exercises").insert({ id: form.id || slug(form.name), ...payload });
    setBusy(false);
    if (res.error) return setFormError(res.error.message);
    setError(null); close(); setReload((n) => n + 1);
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
  const paged = usePaged(shown, 10, q);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Exercises</h1>
          <p className="text-sm text-muted">Workout plans built from moves. Changes reach the app the next time a user opens it. Hidden exercises disappear from the app.</p>
        </div>
        <button onClick={add} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface">Add exercise</button>
      </div>
      {error ? <p className="text-danger">{error}</p> : null}

      {open ? (
        <Modal wide title={editing ? `Edit exercise: ${editing}` : "Add exercise"} onClose={close}>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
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

            <div className="space-y-2 sm:col-span-2">
              <div className="text-xs text-muted">Moves in this plan ({form.moves.length})</div>
              {form.moves.map((m, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-background p-2">
                  <span className="w-6 text-center text-xs text-muted">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{moveName(m.move_id)}</span>
                  <select aria-label="Type" className={`${input} w-auto`} value={m.sets ? "sets" : "time"}
                    onChange={(e) => setMove(i, e.target.value === "sets" ? NEW_STRENGTH : { sets: undefined, rest: 15 })}>
                    <option value="sets">Sets × reps</option><option value="time">Timed</option>
                  </select>
                  {m.sets ? (
                    <>
                      <label className="flex items-center gap-1 text-xs text-muted">sets
                        <input className={`${input} w-16`} type="number" min={1} max={10} value={m.sets} onChange={(e) => setMove(i, { sets: Number(e.target.value) || 1 })} /></label>
                      <label className="flex items-center gap-1 text-xs text-muted">from
                        <input className={`${input} w-16`} type="number" min={1} max={300} value={m.reps_min ?? 8} onChange={(e) => setMove(i, { reps_min: Number(e.target.value) })} /></label>
                      <label className="flex items-center gap-1 text-xs text-muted">to
                        <input className={`${input} w-16`} type="number" min={1} max={300} value={m.reps_max ?? 12} onChange={(e) => setMove(i, { reps_max: Number(e.target.value) })} /></label>
                      <select aria-label="Unit" className={`${input} w-auto`} value={m.unit ?? "reps"} onChange={(e) => setMove(i, { unit: e.target.value as "reps" | "sec" })}>
                        <option value="reps">reps</option><option value="sec">seconds</option>
                      </select>
                      <input aria-label="Target part" className={`${input} w-40`} maxLength={60} placeholder="Target, e.g. Front thigh" value={m.focus ?? ""} onChange={(e) => setMove(i, { focus: e.target.value })} />
                    </>
                  ) : (
                    <label className="flex items-center gap-1 text-xs text-muted">sec
                      <input className={`${input} w-20`} type="number" min={1} max={600} value={m.seconds} onChange={(e) => setMove(i, { seconds: Number(e.target.value) })} /></label>
                  )}
                  <label className="flex items-center gap-1 text-xs text-muted">rest
                    <input className={`${input} w-20`} type="number" min={0} max={600} value={m.rest} onChange={(e) => setMove(i, { rest: Number(e.target.value) })} /></label>
                  <button type="button" disabled={i === 0} onClick={() => shift(i, -1)} aria-label="Move up" className="px-1.5 disabled:opacity-30">↑</button>
                  <button type="button" disabled={i === form.moves.length - 1} onClick={() => shift(i, 1)} aria-label="Move down" className="px-1.5 disabled:opacity-30">↓</button>
                  <button type="button" onClick={() => set("moves", form.moves.filter((_, n) => n !== i))} aria-label="Remove" className="px-1.5 text-danger">✕</button>
                </div>
              ))}
              {form.moves.length === 0 ? <p className="text-xs text-muted">No moves yet. Search below to add the first one.</p> : null}
              <MovePicker moves={moves} onPick={(id) => set("moves", [...form.moves, { move_id: id, seconds: 45, rest: 15, ...(form.category === "gym" ? NEW_STRENGTH : {}) }])} />
            </div>

            <div className="space-y-1 text-xs text-muted sm:col-span-2">
              Photo (bundled key or https URL; empty = category photo)
              <div className="flex gap-2">
                <select className={input} value={BUNDLED_IMAGES.includes(form.image) ? form.image : ""} onChange={(e) => set("image", e.target.value)}>
                  <option value="">Custom / none</option>{BUNDLED_IMAGES.map((c) => <option key={c}>{c}</option>)}
                </select>
                <input className={input} placeholder="https://… or key" value={form.image} onChange={(e) => set("image", e.target.value)} />
              </div>
              <ExercisePhoto image={form.image} category={form.category} className="h-32 w-32" />
              <ImageUpload folder="exercises" onUploaded={(url) => set("image", url)} />
            </div>
            <textarea className={`${input} sm:col-span-2`} rows={2} maxLength={500} placeholder="Description" value={form.description} onChange={(e) => set("description", e.target.value)} />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> Visible in the app</label>
            {formError ? <p className="text-sm text-danger sm:col-span-2">{formError}</p> : null}
            <div className="flex gap-2 sm:col-span-2">
              <button disabled={busy} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Add exercise"}</button>
              <button type="button" onClick={close} className="rounded-full border border-line px-5 py-2 text-sm">Cancel</button>
            </div>
          </form>
        </Modal>
      ) : null}

      <div className="flex items-center justify-between">
        <h2 className="font-semibold">All exercises ({rows.length})</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-60 rounded-full border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-forest" />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{["Photo", "Name", "Category", "Level", "Moves", "Min", "kcal", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {paged.items.map((e) => (
              <tr key={e.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3"><ExercisePhoto image={e.image} category={e.category} className="h-12 w-12" /></td>
                <td className="px-4 py-3 font-medium">{e.name}<div className="font-mono text-xs font-normal text-muted">{e.id}</div></td>
                <td className="px-4 py-3">{e.category}{e.muscle ? ` · ${e.muscle}` : ""}</td>
                <td className="px-4 py-3 capitalize">{e.level}</td>
                <td className="px-4 py-3">{e.moves?.length ?? 0}</td>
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
            {loading ? <tr><td colSpan={9} className="px-4 py-10 text-center text-muted">Loading…</td></tr>
              : shown.length === 0 ? <tr><td colSpan={9} className="px-4 py-10 text-center text-muted">No exercises found.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <Pagination {...paged.props} />
    </div>
  );
}
