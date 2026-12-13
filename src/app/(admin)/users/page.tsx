"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";

type UserRow = {
  id: string; name: string | null; email: string | null; phone: string | null; goal: string | null;
  onboarding_done: boolean; banned: boolean; created_at: string; last_seen_at: string | null; total_count: number;
};

const PAGE = 25;
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—");

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{ key: string; rows: UserRow[]; error: string | null } | null>(null);

  const key = `${query}|${page}|${reload}`;
  const loading = result?.key !== key;
  const rows = result?.rows ?? [];
  const error = result?.error ?? null;

  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    supabase.rpc("admin_users_list", { search: query || null, page_size: PAGE, page_offset: page * PAGE }).then(({ data, error }) => {
      if (!cancelled) setResult({ key, rows: (data ?? []) as UserRow[], error: error?.message ?? null });
    });
    return () => { cancelled = true; };
  }, [key, query, page]);

  const total = rows[0]?.total_count ?? 0;
  const pages = Math.max(1, Math.ceil(Number(total) / PAGE));

  const toggleBan = async (u: UserRow) => {
    const verb = u.banned ? "Unban" : "Ban";
    if (!confirm(`${verb} ${u.email ?? u.name ?? "this user"}?`)) return;
    const { error } = await supabase.rpc("admin_set_banned", { target: u.id, value: !u.banned });
    if (error) alert(error.message);
    else setReload((n) => n + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Users <span className="text-base font-normal text-muted">({Number(total).toLocaleString("en-US")})</span></h1>
        <input
          value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or phone"
          className="w-72 rounded-full border border-line bg-surface px-4 py-2 text-sm outline-none focus:border-forest"
        />
      </div>

      {error ? <p className="text-danger">{error}</p> : null}

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              {["Name", "Email", "Phone", "Goal", "Onboarding", "Joined", "Last seen", ""].map((h) => (
                <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">
                  <Link href={`/users/${u.id}`} className="hover:underline">{u.name || "—"}</Link> {u.banned ? <span className="ml-1 rounded-full bg-danger/10 px-2 py-0.5 text-xs text-danger">banned</span> : null}
                </td>
                <td className="px-4 py-3">{u.email ?? "—"}</td>
                <td className="px-4 py-3">{u.phone ?? "—"}</td>
                <td className="px-4 py-3 capitalize">{u.goal ?? "—"}</td>
                <td className="px-4 py-3">{u.onboarding_done ? "Done" : "Pending"}</td>
                <td className="whitespace-nowrap px-4 py-3">{date(u.created_at)}</td>
                <td className="whitespace-nowrap px-4 py-3">{date(u.last_seen_at)}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => void toggleBan(u)} className={`text-xs font-semibold hover:underline ${u.banned ? "text-forest" : "text-danger"}`}>
                    {u.banned ? "Unban" : "Ban"}
                  </button>
                </td>
              </tr>
            ))}
            {!loading && rows.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-10 text-center text-muted">No users found.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">Page {page + 1} of {pages}</span>
        <div className="flex gap-2">
          <button disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)} className="rounded-full border border-line bg-surface px-4 py-1.5 disabled:opacity-40">Previous</button>
          <button disabled={page + 1 >= pages || loading} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-line bg-surface px-4 py-1.5 disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}
