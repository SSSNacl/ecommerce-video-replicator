"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "./ui";

type User = { id: string; email: string; credits: number };

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then(async (r) => {
        if (!r.ok) return null;
        const data = await r.json();
        return data.user as User;
      })
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 pb-16 pt-6">
      <header className="mb-8 flex items-center justify-between gap-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Remake
        </Link>
        <nav className="flex items-center gap-3 text-sm text-[var(--fg-muted)]">
          {user ? (
            <>
              <Link href="/jobs/new" className="hover:text-[var(--fg)]">
                New job
              </Link>
              <Link href="/jobs" className="hover:text-[var(--fg)]">
                Jobs
              </Link>
              <span className="hidden sm:inline">
                {user.credits} credit{user.credits === 1 ? "" : "s"}
              </span>
              <Button variant="ghost" onClick={logout} type="button">
                Sign out
              </Button>
            </>
          ) : user === null ? (
            <>
              <Link href="/login" className="hover:text-[var(--fg)]">
                Sign in
              </Link>
              <Link href="/signup" className="hover:text-[var(--fg)]">
                Sign up
              </Link>
            </>
          ) : null}
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-12 space-y-2 border-t border-[var(--border)] pt-6 text-xs text-[var(--fg-muted)]">
        <p>
          Assets may later be sent to a chosen video provider (name not locked
          yet). You are responsible for the reference video you upload.
        </p>
        <p>
          Remake does not promise that remaking others&apos; ads is legal, and
          does not promise conversion or sales results.
        </p>
      </footer>
    </div>
  );
}
