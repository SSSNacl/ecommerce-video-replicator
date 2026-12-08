"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, Input, Label, Notice, StatusBadge } from "@/components/ui";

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
      setError("Job not found.");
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
        filename: "saved logo",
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
      setError(data.error ?? "Cancel failed.");
      return;
    }
    setJob(data.job);
    setNotice(
      data.notice ??
        "Cancel stops local polling only. The provider may still bill.",
    );
  }

  async function uploadLogo(file: File) {
    setBusy(`Uploading ${file.name}…`);
    setError(null);
    try {
      const form = new FormData();
      form.set("kind", "brand_logo");
      form.set("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      setLogo(data.asset);
      setShowLogo(true);
    } catch {
      setError("Upload network error.");
    } finally {
      setBusy(null);
    }
  }

  async function applyOverlays() {
    if (!job) return;
    setBusy("Applying overlays…");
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
        setError(data.error ?? "Could not apply overlays.");
        return;
      }
      setJob(data.job);
      setNotice("Overlays updated. Download the MP4 again to get the new file.");
    } catch {
      setError("Network error.");
    } finally {
      setBusy(null);
    }
  }

  if (error && !job) {
    return <Notice tone="danger">{error}</Notice>;
  }

  if (!job) {
    return <p className="text-sm text-[var(--fg-muted)]">Loading job…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--fg-muted)]">
            <Link href="/jobs" className="hover:text-[var(--fg)]">
              Jobs
            </Link>{" "}
            / remake
          </p>
          <h1 className="mt-1 font-mono text-lg">{job.id}</h1>
        </div>
        <StatusBadge status={job.status} />
      </div>

      <Card className="space-y-2 text-sm">
        <p>
          Estimated: ${(job.estimatedCostCents / 100).toFixed(2)} · Cap: $
          {(job.spendCapCents / 100).toFixed(2)}
        </p>
        {job.actualCostCents != null ? (
          <p>Actual (stub): ${(job.actualCostCents / 100).toFixed(2)}</p>
        ) : null}
        {job.specPack ? (
          <p>
            Spec pack: <strong>{job.specPack.label}</strong> (
            {job.specPack.aspectLabel} · {job.specPack.width}×
            {job.specPack.height} · ≤{job.specPack.maxDurationSeconds}s)
          </p>
        ) : (
          <p className="text-[var(--fg-muted)]">Spec pack: {job.specPackId}</p>
        )}
        {job.specPack ? (
          <p className="text-xs text-[var(--fg-muted)]">
            {job.specPack.disclaimer}
          </p>
        ) : null}
        <p className="text-[var(--fg-muted)]">
          Provider accepted: {job.providerAccepted ? "yes" : "not yet"}
        </p>
        <p className="text-[var(--fg-muted)]">
          Updated {new Date(job.updatedAt).toLocaleString()}
        </p>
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
        {job.status === "succeeded" ? (
          <a href={`/api/jobs/${job.id}/download`}>
            <Button type="button">Download MP4</Button>
          </a>
        ) : null}
        {["queued", "submitted", "processing"].includes(job.status) ? (
          <Button type="button" variant="secondary" onClick={cancel}>
            Cancel local polling
          </Button>
        ) : null}
        <Link href="/jobs/new">
          <Button type="button" variant="ghost">
            New job
          </Button>
        </Link>
      </div>

      {job.status === "succeeded" ? (
        <Card className="space-y-3">
          <h2 className="font-medium">Brand overlays</h2>
          <p className="text-sm text-[var(--fg-muted)]">
            Toggle light overlays on the remake result and re-export. Does not
            resubmit to the video provider.
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={showLogo}
              onChange={(e) => setShowLogo(e.target.checked)}
            />
            <span>Show logo</span>
          </label>
          <div>
            <Label htmlFor="logo">Logo image</Label>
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
                Logo ready ({logo.filename})
              </p>
            ) : null}
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={showCaption}
              onChange={(e) => setShowCaption(e.target.checked)}
            />
            <span>Show selling-point / price caption</span>
          </label>
          <div>
            <Label htmlFor="caption">Caption text</Label>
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
              className="mt-1"
              checked={showCta}
              onChange={(e) => setShowCta(e.target.checked)}
            />
            <span>Show end CTA</span>
          </label>
          <div>
            <Label htmlFor="cta">CTA text</Label>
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
            Apply overlays &amp; re-export
          </Button>
        </Card>
      ) : null}

      {job.status === "unknown" ? (
        <Notice tone="warn">
          Status is unknown. Remake does not auto-retry ambiguous provider
          results.
        </Notice>
      ) : null}
    </div>
  );
}
