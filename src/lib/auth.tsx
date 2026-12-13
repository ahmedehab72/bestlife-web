"use client";

import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { supabase, supabaseConfigured } from "./supabase";

type AuthState = {
  loading: boolean;
  session: Session | null;
  /** True only if the signed-in user has a row in `admins`. */
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const check = useCallback(async (s: Session | null) => {
    setSession(s);
    if (!s) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    const { data } = await supabase.from("admins").select("user_id").eq("user_id", s.user.id).maybeSingle();
    setIsAdmin(!!data);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => void check(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      // Hop out of the callback before calling Supabase again.
      setTimeout(() => void check(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [check]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? (error.message.toLowerCase().includes("invalid") ? "Wrong email or password." : error.message) : null;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(() => ({ loading, session, isAdmin, signIn, signOut }), [loading, session, isAdmin, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
