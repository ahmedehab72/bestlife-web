"use client";

import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";

type Overview = {
  total_users: number; onboarded_users: number; signups_today: number; signups_7d: number; signups_30d: number;
  active_24h: number; active_7d: number; banned_users: number;
  drinks_logged: number; meals_logged: number; workouts_logged: number; chat_messages: number;
};
type Day = { day: string; signups: number };
type Top = { exercise_id: string; sessions: number };

const pretty = (id: string) => id.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const fmt = (n: number) => n.toLocaleString("en-US");

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-3xl font-bold">{fmt(value)}</div>
      {hint ? <div className="mt-1 text-xs text-muted">{hint}</div> : null}
    </div>
  );
}

export default function Overview() {
  const [data, setData] = useState<Overview | null>(null);
  const [days, setDays] = useState<Day[]>([]);
  const [top, setTop] = useState<Top[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [o, d, t] = await Promise.all([
        supabase.rpc("admin_overview"),
        supabase.rpc("admin_signups_by_day", { days: 30 }),
        supabase.rpc("admin_top_exercises", { max_rows: 8 }),
      ]);
      const err = o.error ?? d.error ?? t.error;
      if (err) return setError(err.message);
      setData(o.data as Overview);
      setDays((d.data ?? []) as Day[]);
      setTop((t.data ?? []) as Top[]);
    })();
  }, []);

  if (error) return <p className="text-danger">Couldn&apos;t load data: {error}</p>;
  if (!data) return <p className="text-muted">Loading…</p>;

  const max = Math.max(1, ...days.map((d) => d.signups));
  const topMax = Math.max(1, ...top.map((t) => Number(t.sessions)));
  const completion = data.total_users ? Math.round((data.onboarded_users / data.total_users) * 100) : 0;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Overview</h1>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total users" value={data.total_users} />
        <Stat label="Signups today" value={data.signups_today} />
        <Stat label="Signups (7 days)" value={data.signups_7d} />
        <Stat label="Signups (30 days)" value={data.signups_30d} />
        <Stat label="Active (24h)" value={data.active_24h} />
        <Stat label="Active (7 days)" value={data.active_7d} />
        <Stat label="Finished onboarding" value={data.onboarded_users} hint={`${completion}% of users`} />
        <Stat label="Banned" value={data.banned_users} />
      </section>

      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="mb-4 font-semibold">Signups, last 30 days</h2>
        <div className="flex h-40 items-end gap-1">
          {days.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end" title={`${d.day}: ${d.signups}`}>
              <div className="w-full rounded-t bg-pink" style={{ height: `${Math.max(2, (Number(d.signups) / max) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted">
          <span>{days[0]?.day}</span>
          <span>{days[days.length - 1]?.day}</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-4 font-semibold">Usage</h2>
          <dl className="space-y-3 text-sm">
            {[
              ["Drinks logged", data.drinks_logged],
              ["Meals logged", data.meals_logged],
              ["Workouts logged", data.workouts_logged],
              ["AI chat messages", data.chat_messages],
            ].map(([label, v]) => (
              <div key={label as string} className="flex justify-between border-b border-line pb-2 last:border-0">
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold">{fmt(v as number)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-4 font-semibold">Top exercises</h2>
          {top.length === 0 ? (
            <p className="text-sm text-muted">No workouts logged yet.</p>
          ) : (
            <ul className="space-y-3">
              {top.map((t) => (
                <li key={t.exercise_id} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{pretty(t.exercise_id)}</span>
                    <span className="font-semibold">{fmt(Number(t.sessions))}</span>
                  </div>
                  <div className="h-2 rounded-full bg-line">
                    <div className="h-2 rounded-full bg-forest" style={{ width: `${(Number(t.sessions) / topMax) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
