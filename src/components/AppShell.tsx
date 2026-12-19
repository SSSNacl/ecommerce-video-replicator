"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "./ui";

type User = { id: string; email: string; credits: number };

const MARKETING_PATHS = new Set(["/", "/privacy", "/terms"]);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const isMarketing = MARKETING_PATHS.has(pathname);
  const isAuth = pathname === "/login" || pathname === "/signup";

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

  const navLink =
    "text-sm font-medium text-[var(--fg-muted)] transition hover:text-[var(--fg)]";

  return (
    <div
      className={`mx-auto flex min-h-screen flex-col px-4 pb-12 pt-5 sm:px-6 ${
        isMarketing
          ? "max-w-marketing"
          : isAuth
            ? "max-w-lg"
            : "max-w-workspace"
      }`}
    >
      <header
        className={`mb-8 flex items-center justify-between gap-4 ${
          isMarketing ? "mb-10 sm:mb-12" : ""
        }`}
      >
        <Link href="/" className="group flex items-baseline gap-2">
          <span className="font-display text-xl font-semibold tracking-tight text-[var(--fg)] sm:text-[1.35rem]">
            Remake
          </span>
          {!isMarketing ? (
            <span className="hidden text-xs font-medium text-[var(--fg-subtle)] sm:inline">
              workspace
            </span>
          ) : null}
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              <Link href="/jobs/new" className={`${navLink} px-2 py-1`}>
                New job
              </Link>
              <Link href="/jobs" className={`${navLink} px-2 py-1`}>
                Jobs
              </Link>
              <span className="mx-1 hidden tabular rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--fg)] shadow-soft sm:inline">
                {user.credits} credit{user.credits === 1 ? "" : "s"}
              </span>
              <Button variant="ghost" onClick={logout} type="button">
                Sign out
              </Button>
            </>
          ) : user === null ? (
            <>
              <Link href="/login" className={`${navLink} px-2 py-1`}>
                Sign in
              </Link>
              <Link href="/signup">
                <Button type="button" className="ml-1">
                  {isMarketing ? "Open workspace" : "Sign up"}
                </Button>
              </Link>
            </>
          ) : (
            <span className="h-8 w-16 animate-soft-pulse rounded-md bg-[var(--bg-muted)]" />
          )}
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-14 space-y-3 border-t border-[var(--border)] pt-6 text-xs leading-relaxed text-[var(--fg-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/privacy" className="hover:text-[var(--fg)]">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-[var(--fg)]">
            Terms
          </Link>
          <Link href="/jobs" className="hover:text-[var(--fg)]">
            Workspace
          </Link>
        </div>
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
