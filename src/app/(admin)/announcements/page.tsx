"use client";

import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";

type Item = { id: string; title: string; body: string; active: boolean; created_at: string };

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(100)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setError(error.message);
        else setItems((data ?? []) as Item[]);
      });
    return () => { cancelled = true; };
  }, [reload]);

  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("announcements").insert({ title: title.trim(), body: body.trim(), created_by: u.user?.id });
    setBusy(false);
    if (error) return setError(error.message);
    setError(null); setTitle(""); setBody(""); setReload((n) => n + 1);
  };

  const toggle = async (i: Item) => {
    const { error } = await supabase.from("announcements").update({ active: !i.active }).eq("id", i.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };

  const remove = async (i: Item) => {
    if (!confirm(`Delete "${i.title}"?`)) return;
    const { error } = await supabase.from("announcements").delete().eq("id", i.id);
    if (error) setError(error.message); else setReload((n) => n + 1);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Announcements</h1>
      <p className="text-sm text-muted">Shown to every user in the app under Notifications.</p>
      {error ? <p className="text-danger">{error}</p> : null}

      <form onSubmit={publish} className="max-w-xl space-y-3 rounded-2xl border border-line bg-surface p-5">
        <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} placeholder="Title"
          className="w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} required maxLength={1000} rows={3} placeholder="Message"
          className="w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest" />
        <button disabled={busy} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface disabled:opacity-50">
          {busy ? "Publishing…" : "Publish"}
        </button>
      </form>

      <ul className="max-w-xl space-y-3">
        {items.map((i) => (
          <li key={i.id} className="space-y-1 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="font-semibold">{i.title} {!i.active ? <span className="ml-1 text-xs font-normal text-muted">(hidden)</span> : null}</div>
              <div className="flex gap-3 text-xs font-semibold">
                <button onClick={() => void toggle(i)} className="hover:underline">{i.active ? "Hide" : "Show"}</button>
                <button onClick={() => void remove(i)} className="text-danger hover:underline">Delete</button>
              </div>
            </div>
            <p className="text-sm text-muted">{i.body}</p>
            <p className="text-xs text-muted">{new Date(i.created_at).toLocaleString("en-GB")}</p>
          </li>
        ))}
        {items.length === 0 ? <li className="text-sm text-muted">No announcements yet.</li> : null}
      </ul>
    </div>
  );
}
