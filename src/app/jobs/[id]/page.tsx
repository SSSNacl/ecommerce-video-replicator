"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Input,
  Label,
  LoadingLine,
  Notice,
  StatChip,
  StatusBadge,
} from "@/components/ui";
import { formatMoneyCents } from "@/lib/ui-labels";

type BrandOverlays = {
  logoAssetId: string | null;
  captionText: string;
  ctaText: string;
  showLogo: boolean;
  showCaption: boolean;
  showCta: boolean;
};

type Job = {
  id: string;
  status: string;
  spendCapCents: number;
  estimatedCostCents: number;
  actualCostCents: number | null;
  errorMessage: string | null;
  providerAccepted: boolean;
  createdAt: string;
  updatedAt: string;
  specPackId: string;
  specPack: {
    id: string;
    label: string;
    aspectLabel: string;
    width: number;
    height: number;
    maxDurationSeconds: number;
    disclaimer: string;
  } | null;
  brandOverlays: BrandOverlays;
};

type Asset = { id: string; filename: string };

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [showLogo, setShowLogo] = useState(false);
  const [showCaption, setShowCaption] = useState(false);
  const [showCta, setShowCta] = useState(false);
  const [captionText, setCaptionText] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [logo, setLogo] = useState<Asset | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/jobs/${params.id}`);
    if (res.status === 401) {
      router.replace("/login");
      return;
    }
    if (!res.ok) {
      setError("未找到该任务。");
      return;
    }
    const data = await res.json();
    const next = data.job as Job;
    setJob(next);
    setShowLogo(next.brandOverlays?.showLogo ?? false);
    setShowCaption(next.brandOverlays?.showCaption ?? false);
    setShowCta(next.brandOverlays?.showCta ?? false);
    setCaptionText(next.brandOverlays?.captionText ?? "");
    setCtaText(next.brandOverlays?.ctaText ?? "");
    if (next.brandOverlays?.logoAssetId) {
      setLogo({
        id: next.brandOverlays.logoAssetId,
        filename: "已保存的 Logo",
      });
    }
  }, [params.id, router]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!job) return;
    const terminal = ["succeeded", "failed", "unknown", "cancelled"];
    if (terminal.includes(job.status)) return;
    const t = setInterval(() => {
      void load();
    }, 1000);
    return () => clearInterval(t);
  }, [job, load]);

  async function cancel() {
    setNotice(null);
    const res = await fetch(`/api/jobs/${params.id}/cancel`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "取消失败。");
      return;
    }
    setJob(data.job);
    setNotice(
      data.notice ??
        "取消仅停止本地轮询。服务商仍可能计费。",
    );
  }

  async function uploadLogo(file: File) {
    setBusy(`正在上传 ${file.name}…`);
    setError(null);
    try {
      const form = new FormData();
      form.set("kind", "brand_logo");
      form.set("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "上传失败。");
        return;
      }
      setLogo(data.asset);
      setShowLogo(true);
    } catch {
      setError("上传网络错误。");
    } finally {
      setBusy(null);
    }
  }

  async function applyOverlays() {
    if (!job) return;
    setBusy("正在应用叠加层…");
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/jobs/${job.id}/overlays`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logoAssetId: logo?.id ?? null,
          captionText,
          ctaText,
          showLogo,
          showCaption,
          showCta,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "无法应用叠加层。");
        return;
      }
      setJob(data.job);
      setNotice("叠加层已更新。请重新下载 MP4 以获取新文件。");
    } catch {
      setError("网络错误。");
    } finally {
      setBusy(null);
    }
  }

  if (error && !job) {
    return <Notice tone="danger">{error}</Notice>;
  }

  if (!job) {
    return <LoadingLine label="正在加载任务…" />;
  }

  const downloadReady = job.status === "succeeded";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-[var(--fg-muted)]">
            <Link href="/jobs" className="hover:text-[var(--fg)]">
              任务
            </Link>{" "}
            / 复刻
          </p>
          <h1 className="mt-1 truncate font-mono text-base font-semibold tracking-tight sm:text-lg">
            {job.id}
          </h1>
        </div>
        <StatusBadge status={job.status} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatChip
          label="预估费用"
          value={formatMoneyCents(job.estimatedCostCents)}
        />
        <StatChip
          label="花费上限"
          value={formatMoneyCents(job.spendCapCents)}
        />
        <StatChip
          label="实际费用（桩）"
          value={
            job.actualCostCents != null
              ? formatMoneyCents(job.actualCostCents)
              : "—"
          }
        />
        <StatChip
          label="MP4 下载"
          value={downloadReady ? "可下载" : "等待中"}
        />
      </div>

      <Card className="space-y-3 text-sm">
        {job.specPack ? (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-[var(--fg-muted)]">
                输出规格包
              </p>
              <p className="mt-1 font-semibold text-[var(--fg)]">
                {job.specPack.label}
              </p>
              <p className="mt-1 tabular text-[var(--fg-muted)]">
                {job.specPack.aspectLabel} · {job.specPack.width}×
                {job.specPack.height} · ≤{job.specPack.maxDurationSeconds}s
              </p>
            </div>
            <span className="rounded-md border border-[var(--border)] bg-[var(--bg-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--fg-muted)]">
              Remake 产品默认
            </span>
          </div>
        ) : (
          <p className="text-[var(--fg-muted)]">规格包：{job.specPackId}</p>
        )}
        {job.specPack ? (
          <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
            {job.specPack.disclaimer}
          </p>
        ) : null}
        <div className="grid gap-2 border-t border-[var(--border)] pt-3 text-[var(--fg-muted)] sm:grid-cols-2">
          <p>
            服务商已接受：{" "}
            <span className="font-medium text-[var(--fg)]">
              {job.providerAccepted ? "是" : "尚未"}
            </span>
          </p>
          <p>
            更新于{" "}
            <span className="tabular font-medium text-[var(--fg)]">
              {new Date(job.updatedAt).toLocaleString("zh-CN")}
            </span>
          </p>
        </div>
        {job.errorMessage ? (
          <Notice tone={job.status === "cancelled" ? "warn" : "danger"}>
            {job.errorMessage}
          </Notice>
        ) : null}
      </Card>

      {notice ? <Notice tone="warn">{notice}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {busy ? <Notice tone="muted">{busy}</Notice> : null}

      <div className="flex flex-wrap gap-3">
        {downloadReady ? (
          <a href={`/api/jobs/${job.id}/download`}>
            <Button type="button">下载 MP4</Button>
          </a>
        ) : null}
        {["queued", "submitted", "processing"].includes(job.status) ? (
          <Button type="button" variant="secondary" onClick={cancel}>
            取消本地轮询
          </Button>
        ) : null}
        <Link href="/jobs/new">
          <Button type="button" variant="ghost">
            新建任务
          </Button>
        </Link>
      </div>

      {job.status === "succeeded" ? (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">品牌叠加</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">
                在复刻结果上开关轻量叠加并重新导出。不会再次提交给视频服务商。
              </p>
            </div>
            <span className="rounded-md border border-[var(--ok)]/20 bg-[var(--ok-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--ok)]">
              可重导出
            </span>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-[var(--accent)]"
              checked={showLogo}
              onChange={(e) => setShowLogo(e.target.checked)}
            />
            <span>显示 Logo</span>
          </label>
          <div>
            <Label htmlFor="logo">Logo 图片</Label>
            <Input
              id="logo"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadLogo(f);
              }}
            />
            {logo ? (
              <p className="mt-1 text-sm text-[var(--ok)]">
                Logo 已就绪（{logo.filename}）
              </p>
            ) : null}
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-[var(--accent)]"
              checked={showCaption}
              onChange={(e) => setShowCaption(e.target.checked)}
            />
            <span>显示卖点 / 价格字幕</span>
          </label>
          <div>
            <Label htmlFor="caption">字幕文案</Label>
            <Input
              id="caption"
              value={captionText}
              maxLength={120}
              onChange={(e) => setCaptionText(e.target.value)}
            />
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-[var(--accent)]"
              checked={showCta}
              onChange={(e) => setShowCta(e.target.checked)}
            />
            <span>显示片尾 CTA</span>
          </label>
          <div>
            <Label htmlFor="cta">CTA 文案</Label>
            <Input
              id="cta"
              value={ctaText}
              maxLength={80}
              onChange={(e) => setCtaText(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={Boolean(busy)}
            onClick={() => void applyOverlays()}
          >
            应用叠加并重新导出
          </Button>
        </Card>
      ) : null}

      {job.status === "unknown" ? (
        <Notice tone="warn">
          状态未知。Remake 不会对模糊的服务商结果自动重试。
        </Notice>
      ) : null}
    </div>
  );
}
