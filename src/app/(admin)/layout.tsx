"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";

import { useAuth } from "@/lib/auth";

const NAV = [
  { href: "/", label: "Overview" },
  { href: "/users", label: "Users" },
  { href: "/moves", label: "Moves" },
  { href: "/exercises", label: "Exercises" },
  { href: "/meal-plans", label: "Meal plans" },
  { href: "/foods", label: "Foods" },
  { href: "/drinks", label: "Drinks" },
  { href: "/support", label: "Support" },
  { href: "/announcements", label: "Announcements" },
  { href: "/audit", label: "Audit log" },
];

function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {NAV.map((n) => {
        const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
        return (
          <Link
            key={n.href} href={n.href}
            className={`rounded-xl px-3 py-2 text-sm font-medium transition ${active ? "bg-forest-soft text-pink" : "hover:bg-forest-soft"}`}
          >
            {n.label}
          </Link>
        );
      })}
    </>
  );
}

/** Everything under (admin) needs a signed-in admin. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { loading, session, isAdmin, signOut } = useAuth();

  useEffect(() => {
    if (!loading && (!session || !isAdmin)) router.replace("/login");
  }, [loading, session, isAdmin, router]);

  if (loading || !session || !isAdmin) {
    return <div className="flex min-h-screen items-center justify-center text-muted">Loading…</div>;
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 shrink-0 flex-col gap-1 bg-forest p-4 text-surface">
        <div className="mb-6 px-3 text-lg font-bold">BestLife <span className="text-pink">Admin</span></div>
        <Suspense fallback={null}>
          <NavLinks />
        </Suspense>
        <div className="mt-auto space-y-2 px-3 pt-6 text-xs text-surface/70">
          <div className="truncate">{session.user.email}</div>
          <button onClick={() => void signOut()} className="font-semibold text-pink hover:underline">Sign out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}
