"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatCredits } from "@/lib/ui-labels";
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
              工作台
            </span>
          ) : null}
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <>
              <Link href="/jobs/new" className={`${navLink} px-2 py-1`}>
                新建任务
              </Link>
              <Link href="/jobs" className={`${navLink} px-2 py-1`}>
                任务
              </Link>
              <span className="mx-1 hidden tabular rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--fg)] shadow-soft sm:inline">
                {formatCredits(user.credits)}
              </span>
              <Button variant="ghost" onClick={logout} type="button">
                退出
              </Button>
            </>
          ) : user === null ? (
            <>
              <Link href="/login" className={`${navLink} px-2 py-1`}>
                登录
              </Link>
              <Link href="/signup">
                <Button type="button" className="ml-1">
                  {isMarketing ? "进入工作台" : "注册"}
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
            隐私政策
          </Link>
          <Link href="/terms" className="hover:text-[var(--fg)]">
            使用条款
          </Link>
          <Link href="/jobs" className="hover:text-[var(--fg)]">
            工作台
          </Link>
        </div>
        <p>
          素材日后可能发送至选定的视频服务商（具体名称尚未确定）。你需自行对上传的参考视频负责。
        </p>
        <p>
          Remake
          不承诺「复刻他人广告」一定合法，也不承诺转化率或销售结果。
        </p>
      </footer>
    </div>
  );
}
