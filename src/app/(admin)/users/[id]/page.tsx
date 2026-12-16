"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase";

type Detail = {
  profile: Record<string, string | number | boolean | null> | null;
  goals: Record<string, number> | null;
  totals: { drinks: number; meals: number; workouts: number; chat: number; support: number };
  last_7d: { water_ml: number; calories: number; workout_min: number };
};

const fmt = (n: number) => Number(n).toLocaleString("en-US");
const date = (v: unknown) => (v ? new Date(String(v)).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—");

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-xl font-bold">{value}</div>
    </div>
  );
}

export default function UserDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    supabase.rpc("admin_user_detail", { target: id }).then(({ data, error }) => (error ? setError(error.message) : setData(data as Detail)));
  }, [id]);

  // The bucket is private, so the photo needs a short-lived link.
  const avatarPath = data?.profile?.avatar_path;
  useEffect(() => {
    if (!avatarPath) return;
    supabase.storage.from("avatars").createSignedUrl(String(avatarPath), 3600).then(({ data }) => setPhoto(data?.signedUrl ?? null));
  }, [avatarPath]);

  if (error) return <p className="text-danger">{error}</p>;
  if (!data) return <p className="text-muted">Loading…</p>;
  const p = data.profile;
  if (!p) return <p className="text-muted">User not found.</p>;

  return (
    <div className="space-y-6">
      <Link href="/users" className="text-sm text-muted hover:underline">← Users</Link>
      <div className="flex items-center gap-4">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="h-16 w-16 rounded-full border border-line object-cover" />
        ) : null}
        <div>
        <h1 className="text-2xl font-bold">{String(p.name ?? "—")} {p.banned ? <span className="ml-2 rounded-full bg-danger/10 px-2 py-0.5 text-xs text-danger">banned</span> : null}</h1>
        <p className="text-sm text-muted">{String(p.email ?? "")} {p.phone ? `· ${p.phone}` : ""}</p>
        <p className="mt-1 text-xs text-muted">Viewing this page is recorded in the audit log.</p>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Box label="Joined" value={date(p.created_at)} />
        <Box label="Last seen" value={date(p.last_seen_at)} />
        <Box label="Onboarding" value={p.onboarding_done ? "Done" : "Pending"} />
        <Box label="Goal / level" value={`${p.goal ?? "—"} / ${p.level ?? "—"}`} />
        <Box label="Sex · age" value={`${p.sex ?? "—"} · ${p.age ?? "—"}`} />
        <Box label="Weight · height" value={`${p.weight_kg ?? "—"} kg · ${p.height_cm ?? "—"} cm`} />
        <Box label="Activity" value={String(p.activity ?? "—")} />
        <Box label="Support messages" value={fmt(data.totals.support)} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-3 font-semibold">Last 7 days</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Water</dt><dd className="font-semibold">{fmt(data.last_7d.water_ml)} ml</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Calories eaten</dt><dd className="font-semibold">{fmt(data.last_7d.calories)} kcal</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Workout time</dt><dd className="font-semibold">{fmt(data.last_7d.workout_min)} min</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-3 font-semibold">All time</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Drinks logged</dt><dd className="font-semibold">{fmt(data.totals.drinks)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Meals logged</dt><dd className="font-semibold">{fmt(data.totals.meals)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Workouts logged</dt><dd className="font-semibold">{fmt(data.totals.workouts)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">AI chat messages</dt><dd className="font-semibold">{fmt(data.totals.chat)}</dd></div>
          </dl>
        </div>
      </section>

      {data.goals ? (
        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-3 font-semibold">Daily goals</h2>
          <p className="text-sm">
            {fmt(data.goals.calories)} kcal · {fmt(data.goals.water_ml)} ml water · {fmt(data.goals.steps)} steps · {data.goals.workout_minutes} min training ·
            {" "}{data.goals.protein}P / {data.goals.carbs}C / {data.goals.fat}F
          </p>
        </section>
      ) : null}
    </div>
  );
}
