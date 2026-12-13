"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, session, isAdmin, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session && isAdmin) router.replace("/");
  }, [loading, session, isAdmin, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = await signIn(email, password);
    if (err) setError(err);
    setBusy(false);
  };

  const denied = !loading && session && !isAdmin;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-surface p-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">BestLife <span className="text-pink">Admin</span></h1>
          <p className="text-sm text-muted">Sign in with your admin account.</p>
        </div>
        <label className="block space-y-1 text-sm font-medium">
          Email
          <input
            type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-forest"
          />
        </label>
        <label className="block space-y-1 text-sm font-medium">
          Password
          <input
            type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-line bg-background px-3 py-2 outline-none focus:border-forest"
          />
        </label>
        {!supabaseConfigured ? (
          <p className="text-sm text-danger">Server not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_KEY, then redeploy.</p>
        ) : null}
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        {denied ? <p className="text-sm text-danger">This account is not an admin.</p> : null}
        <button
          disabled={busy}
          className="w-full rounded-full bg-forest py-3 font-semibold text-surface transition hover:bg-forest-soft disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
