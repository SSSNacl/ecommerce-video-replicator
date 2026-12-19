"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Card, Input, Label, Notice } from "@/components/ui";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "注册失败。");
        return;
      }
      router.push("/jobs/new");
    } catch {
      setError("网络错误。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          创建账号
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">
          封闭测试使用邮箱 + 密码。新账号赠送 2
          次试用积分。本地开发不验证邮箱。
        </p>
      </div>
      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <Label htmlFor="email">邮箱</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="password">密码</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "创建中…" : "创建账号"}
        </Button>
      </form>
      <p className="text-sm text-[var(--fg-muted)]">
        已有账号？{" "}
        <Link href="/login" className="font-medium text-[var(--accent)]">
          登录
        </Link>
      </p>
    </Card>
  );
}
