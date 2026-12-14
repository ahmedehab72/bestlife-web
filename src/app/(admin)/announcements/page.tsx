"use client";

import { useEffect, useState } from "react";

import { Modal } from "@/components/Modal";
import { Pagination, usePaged } from "@/components/Pagination";
import { supabase } from "@/lib/supabase";

type Item = { id: string; title: string; body: string; active: boolean; created_at: string };

const input = "w-full rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest";

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(500)
      .then(({ data, error }) => {
        if (cancelled) return;
        setLoading(false);
        if (error) setError(error.message);
        else setItems((data ?? []) as Item[]);
      });
    return () => { cancelled = true; };
  }, [reload]);

  const paged = usePaged(items);

  const add = () => { setEditing(null); setTitle(""); setBody(""); setFormError(null); setOpen(true); };
  const edit = (i: Item) => { setEditing(i.id); setTitle(i.title); setBody(i.body); setFormError(null); setOpen(true); };
  const close = () => { setOpen(false); setEditing(null); setTitle(""); setBody(""); setFormError(null); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    let res;
    if (editing) {
      res = await supabase.from("announcements").update({ title: title.trim(), body: body.trim() }).eq("id", editing);
    } else {
      const { data: u } = await supabase.auth.getUser();
      res = await supabase.from("announcements").insert({ title: title.trim(), body: body.trim(), created_by: u.user?.id });
    }
    setBusy(false);
    if (res.error) return setFormError(res.error.message);
    setError(null); close(); setReload((n) => n + 1);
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Announcements</h1>
          <p className="text-sm text-muted">Shown to every user in the app under Notifications.</p>
        </div>
        <button onClick={add} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface">New announcement</button>
      </div>
      {error ? <p className="text-danger">{error}</p> : null}

      {open ? (
        <Modal title={editing ? "Edit announcement" : "New announcement"} onClose={close}>
          <form onSubmit={save} className="space-y-3">
            <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} placeholder="Title" className={input} />
            <textarea value={body} onChange={(e) => setBody(e.target.value)} required maxLength={1000} rows={4} placeholder="Message" className={input} />
            {formError ? <p className="text-sm text-danger">{formError}</p> : null}
            <div className="flex gap-2">
              <button disabled={busy} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-surface disabled:opacity-50">
                {busy ? "Saving…" : editing ? "Save changes" : "Publish"}
              </button>
              <button type="button" onClick={close} className="rounded-full border border-line px-5 py-2 text-sm">Cancel</button>
            </div>
          </form>
        </Modal>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{["Title", "Message", "Posted", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {paged.items.map((i) => (
              <tr key={i.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{i.title}</td>
                <td className="max-w-md px-4 py-3 text-muted"><div className="line-clamp-2">{i.body}</div></td>
                <td className="whitespace-nowrap px-4 py-3">{new Date(i.created_at).toLocaleString("en-GB")}</td>
                <td className="px-4 py-3">{i.active ? "Visible" : <span className="text-muted">Hidden</span>}</td>
                <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right text-xs font-semibold">
                  <button onClick={() => edit(i)} className="hover:underline">Edit</button>
                  <button onClick={() => void toggle(i)} className="hover:underline">{i.active ? "Hide" : "Show"}</button>
                  <button onClick={() => void remove(i)} className="text-danger hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {loading ? <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">Loading…</td></tr>
              : items.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">No announcements yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <Pagination {...paged.props} />
    </div>
  );
}
