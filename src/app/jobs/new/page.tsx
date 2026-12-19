"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Button,
  Card,
  Input,
  Label,
  LoadingLine,
  Notice,
  PageHeader,
  StatChip,
} from "@/components/ui";

type Asset = { id: string; filename: string; kind: string };

type SpecPack = {
  id: string;
  label: string;
  description: string;
  aspectLabel: string;
  width: number;
  height: number;
  maxDurationSeconds: number;
  disclaimer: string;
};

export default function NewJobPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [credits, setCredits] = useState(0);
  const [reference, setReference] = useState<Asset | null>(null);
  const [images, setImages] = useState<Asset[]>([]);
  const [packs, setPacks] = useState<SpecPack[]>([]);
  const [specPackId, setSpecPackId] = useState("tiktok_reels");
  const [logo, setLogo] = useState<Asset | null>(null);
  const [showLogo, setShowLogo] = useState(false);
  const [showCaption, setShowCaption] = useState(false);
  const [showCta, setShowCta] = useState(false);
  const [captionText, setCaptionText] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [estimateCents, setEstimateCents] = useState<number | null>(null);
  const [spendCapDollars, setSpendCapDollars] = useState("2.00");
  const [confirmed, setConfirmed] = useState(false);
  const [jobId, setJobId] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => {
      if (!r.ok) {
        router.replace("/login");
        return;
      }
      const data = await r.json();
      setCredits(data.user.credits);
      setReady(true);
    });
    fetch("/api/spec-packs")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.packs)) setPacks(data.packs);
      })
      .catch(() => undefined);
  }, [router]);

  useEffect(() => {
    if (!images.length) {
      setEstimateCents(null);
      return;
    }
    fetch("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageCount: images.length }),
    })
      .then((r) => r.json())
      .then((data) => setEstimateCents(data.estimatedCostCents ?? null))
      .catch(() => setEstimateCents(null));
  }, [images.length]);

  const selectedPack = useMemo(
    () => packs.find((p) => p.id === specPackId) ?? null,
    [packs, specPackId],
  );

  const spendCapCents = useMemo(() => {
    const n = Number.parseFloat(spendCapDollars);
    if (!Number.isFinite(n) || n < 0) return NaN;
    return Math.round(n * 100);
  }, [spendCapDollars]);

  const overCap =
    estimateCents != null &&
    Number.isFinite(spendCapCents) &&
    estimateCents > spendCapCents;

  async function upload(
    kind: "reference_video" | "product_image" | "brand_logo",
    file: File,
  ) {
    setBusy(`Uploading ${file.name}…`);
    setError(null);
    try {
      const form = new FormData();
      form.set("kind", kind);
      form.set("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      if (kind === "reference_video") {
        setReference(data.asset);
      } else if (kind === "brand_logo") {
        setLogo(data.asset);
        setShowLogo(true);
      } else {
        setImages((prev) => [...prev, data.asset]);
      }
    } catch {
      setError("Upload network error.");
    } finally {
      setBusy(null);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!reference || !images.length) {
      setError("Upload a reference video and at least one product image.");
      return;
    }
    if (!confirmed) {
      setError("Confirm the spend cap before submitting.");
      return;
    }
    if (overCap) {
      setError("Estimated cost exceeds your spend cap. Job will not be submitted.");
      return;
    }
    if (credits < 1) {
      setError("No credits left. Use the grant button below (dev only).");
      return;
    }
    if (showLogo && !logo) {
      setError("Upload a logo image or turn off the logo overlay.");
      return;
    }

    setBusy("Submitting job…");
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId,
          referenceAssetId: reference.id,
          productAssetIds: images.map((i) => i.id),
          spendCapCents,
          confirmSpendCap: true,
          specPackId,
          brandOverlays: {
            logoAssetId: logo?.id ?? null,
            captionText,
            ctaText,
            showLogo,
            showCaption,
            showCta,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Submit failed.");
        return;
      }
      router.push(`/jobs/${data.job.id}`);
    } catch {
      setError("Network error.");
    } finally {
      setBusy(null);
    }
  }

  async function grantCredits() {
    setBusy("Granting credits…");
    try {
      const res = await fetch("/api/dev/grant-credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 2 }),
      });
      const data = await res.json();
      if (res.ok) setCredits(data.user.credits);
      else setError(data.error ?? "Grant failed.");
    } finally {
      setBusy(null);
    }
  }

  if (!ready) {
    return <LoadingLine />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="New remake job"
        description="Upload assets, pick a spec pack, confirm a spend cap, then enqueue. No director review gates."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatChip
          label="Credits remaining"
          value={`${credits} credit${credits === 1 ? "" : "s"}`}
        />
        <StatChip
          label="Stub estimate"
          value={
            estimateCents != null
              ? `$${(estimateCents / 100).toFixed(2)}`
              : "Add images"
          }
        />
        <StatChip
          label="Spend cap"
          value={
            Number.isFinite(spendCapCents)
              ? `$${(spendCapCents / 100).toFixed(2)}`
              : "—"
          }
        />
      </div>

      <Notice tone={credits < 1 ? "warn" : "muted"}>
        Each successful generation uses 1 credit. New accounts start with 2
        trial successes. Local/dev can grant a starter credit pack below — no
        payment provider is integrated.
      </Notice>

      <form onSubmit={onSubmit} className="space-y-5">
        <Card className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">1. Reference video</h2>
            <span className="text-xs font-medium text-[var(--fg-subtle)]">
              Required
            </span>
          </div>
          <Input
            type="file"
            accept="video/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload("reference_video", f);
            }}
          />
          {reference ? (
            <p className="text-sm text-[var(--ok)]">
              Uploaded: {reference.filename}
            </p>
          ) : (
            <p className="text-sm text-[var(--fg-muted)]">
              Choose the competitor or reference MP4 to remake from.
            </p>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">2. Product images</h2>
            <span className="tabular text-xs font-medium text-[var(--fg-subtle)]">
              {images.length} added
            </span>
          </div>
          <Input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload("product_image", f);
              e.target.value = "";
            }}
          />
          {images.length ? (
            <ul className="space-y-1 text-sm text-[var(--fg-muted)]">
              {images.map((img) => (
                <li key={img.id}>{img.filename}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--fg-muted)]">
              Add at least one product image.
            </p>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">3. Output spec pack</h2>
          <p className="text-sm text-[var(--fg-muted)]">
            Choose the export aspect and duration cap applied after remake.
            Values are Remake product defaults, not live platform rule checks.
          </p>
          <div className="grid gap-2">
            {packs.map((pack) => (
              <label
                key={pack.id}
                className={`flex cursor-pointer gap-3 rounded-remake border px-3.5 py-3 text-sm transition ${
                  specPackId === pack.id
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]/50 shadow-soft"
                    : "border-[var(--border)] hover:border-[var(--border-strong)]"
                }`}
              >
                <input
                  type="radio"
                  name="specPack"
                  className="mt-1 accent-[var(--accent)]"
                  checked={specPackId === pack.id}
                  onChange={() => setSpecPackId(pack.id)}
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-[var(--fg)]">
                      {pack.label}
                    </span>
                    <span className="tabular rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
                      {pack.aspectLabel} · {pack.width}×{pack.height} · ≤
                      {pack.maxDurationSeconds}s
                    </span>
                  </span>
                  <span className="mt-1 block text-xs text-[var(--fg-muted)]">
                    {pack.disclaimer}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {selectedPack ? (
            <Notice tone="muted">{selectedPack.description}</Notice>
          ) : null}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">4. Brand overlays (optional)</h2>
          <p className="text-sm text-[var(--fg-muted)]">
            Light post-processing on the remake result — logo, selling-point or
            price caption, and an end CTA. Not a template timeline editor.
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-[var(--accent)]"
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
                if (f) void upload("brand_logo", f);
              }}
            />
            {logo ? (
              <p className="mt-1 text-sm text-[var(--ok)]">
                Logo: {logo.filename}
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
            <span>Show selling-point / price caption</span>
          </label>
          <div>
            <Label htmlFor="caption">Caption text</Label>
            <Input
              id="caption"
              value={captionText}
              maxLength={120}
              placeholder="e.g. Free shipping · $29"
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
            <span>Show end CTA</span>
          </label>
          <div>
            <Label htmlFor="cta">CTA text</Label>
            <Input
              id="cta"
              value={ctaText}
              maxLength={80}
              placeholder="e.g. Shop now"
              onChange={(e) => setCtaText(e.target.value)}
            />
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">5. Cost cap</h2>
          {estimateCents != null ? (
            <p className="text-sm">
              Stub estimate:{" "}
              <strong className="tabular">
                ${(estimateCents / 100).toFixed(2)}
              </strong>
            </p>
          ) : (
            <p className="text-sm text-[var(--fg-muted)]">
              Estimate appears after you add images.
            </p>
          )}
          <div>
            <Label htmlFor="cap">Spend cap (USD)</Label>
            <Input
              id="cap"
              type="number"
              min="0"
              step="0.01"
              className="tabular max-w-[12rem]"
              value={spendCapDollars}
              onChange={(e) => {
                setSpendCapDollars(e.target.value);
                setConfirmed(false);
              }}
            />
          </div>
          {overCap ? (
            <Notice tone="danger">
              Estimate exceeds this cap. Raise the cap or the job will not be
              submitted.
            </Notice>
          ) : null}
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-[var(--accent)]"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            <span>
              I confirm this spend cap. Jobs over the cap must not be submitted.
            </span>
          </label>
          <div>
            <Label htmlFor="jobId">Job ID (idempotent)</Label>
            <Input
              id="jobId"
              className="font-mono text-xs"
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
            />
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Re-submitting the same job ID returns the existing job — it does
              not mean identical new inputs are free.
            </p>
          </div>
        </Card>

        {error ? <Notice tone="danger">{error}</Notice> : null}
        {busy ? <Notice tone="muted">{busy}</Notice> : null}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={Boolean(busy) || overCap}>
            Confirm &amp; enqueue
          </Button>
          {credits < 1 ? (
            <Button type="button" variant="secondary" onClick={grantCredits}>
              Grant starter pack (2 credits, dev)
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
