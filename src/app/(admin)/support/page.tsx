"use client";

import { useEffect, useState } from "react";

import { Pagination } from "@/components/Pagination";
import { supabase } from "@/lib/supabase";

type Msg = {
  id: string; user_id: string; name: string | null; email: string | null; subject: string; message: string;
  status: string; reply: string | null; created_at: string;
};

const SIZE = 10;

export default function SupportPage() {
  const [filter, setFilter] = useState<"open" | "resolved" | "all">("open");
  const [rows, setRows] = useState<Msg[]>([]);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [page, setPage] = useState(0);
  const [loaded, setLoaded] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase.rpc("admin_support_list", { status_filter: filter, page_size: SIZE + 1, page_offset: page * SIZE }).then(({ data, error }) => {
      if (cancelled) return;
      setLoaded(`${filter}|${page}|${reload}`);
      if (error) setError(error.message);
      else { setError(null); setRows((data ?? []) as Msg[]); }
    });
    return () => { cancelled = true; };
  }, [filter, page, reload]);

  const reply = async (m: Msg) => {
    const text = (replies[m.id] ?? "").trim();
    if (!text) return;
    const { error } = await supabase.rpc("admin_reply_support", { message_id: m.id, reply_text: text });
    if (error) return setError(error.message);
    setReplies((r) => ({ ...r, [m.id]: "" }));
    setReload((n) => n + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Support</h1>
        <div className="flex gap-2 text-sm">
          {(["open", "resolved", "all"] as const).map((f) => (
            <button key={f} onClick={() => { setFilter(f); setPage(0); }}
              className={`rounded-full px-4 py-1.5 capitalize ${filter === f ? "bg-forest text-surface" : "border border-line bg-surface"}`}>{f}</button>
          ))}
        </div>
      </div>
      {error ? <p className="text-danger">{error}</p> : null}

      <ul className="max-w-2xl space-y-4">
        {rows.slice(0, SIZE).map((m) => (
          <li key={m.id} className="space-y-2 rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{m.subject}</div>
                <div className="text-xs text-muted">{m.name || "—"} · {m.email ?? "—"} · {new Date(m.created_at).toLocaleString("en-GB")}</div>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs ${m.status === "open" ? "bg-pink-soft" : "bg-line"}`}>{m.status}</span>
            </div>
            <p className="whitespace-pre-wrap text-sm">{m.message}</p>
            {m.reply ? <p className="rounded-xl bg-pink-soft p-3 text-sm"><b>Reply:</b> {m.reply}</p> : null}
            <div className="flex gap-2">
              <input value={replies[m.id] ?? ""} onChange={(e) => setReplies((r) => ({ ...r, [m.id]: e.target.value }))}
                placeholder={m.reply ? "Update reply" : "Write a reply"} maxLength={1000}
                className="flex-1 rounded-xl border border-line bg-background px-3 py-2 text-sm outline-none focus:border-forest" />
              <button onClick={() => void reply(m)} className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-surface">Send</button>
            </div>
          </li>
        ))}
        {loaded !== `${filter}|${page}|${reload}` && rows.length === 0 ? <li className="text-sm text-muted">Loading…</li> : rows.length === 0 ? <li className="text-sm text-muted">Nothing here.</li> : null}
      </ul>
      <Pagination page={page} count={Math.min(rows.length, SIZE)} hasMore={rows.length > SIZE} loading={loaded !== `${filter}|${page}|${reload}`} onPage={setPage} />
    </div>
  );
}
