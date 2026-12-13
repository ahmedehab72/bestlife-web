"use client";

import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";

type Entry = { id: number; action: string; target_user: string | null; admin_id: string; created_at: string };

export default function AuditPage() {
  const [rows, setRows] = useState<Entry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("audit_log").select("id, action, target_user, admin_id, created_at").order("created_at", { ascending: false }).limit(200)
      .then(({ data, error }) => (error ? setError(error.message) : setRows((data ?? []) as Entry[])));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Audit log</h1>
      <p className="text-sm text-muted">Every admin action (ban, unban…) is recorded here. Last 200 entries.</p>
      {error ? <p className="text-danger">{error}</p> : null}
      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>{["When", "Action", "Target user", "Admin"].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="whitespace-nowrap px-4 py-3">{new Date(r.created_at).toLocaleString("en-GB")}</td>
                <td className="px-4 py-3 font-medium">{r.action.replace("_", " ")}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.target_user ?? "—"}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.admin_id}</td>
              </tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={4} className="px-4 py-10 text-center text-muted">Nothing yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
