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
import { formatCredits, formatMoneyCents } from "@/lib/ui-labels";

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
    setBusy(`正在上传 ${file.name}…`);
    setError(null);
    try {
      const form = new FormData();
      form.set("kind", kind);
      form.set("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "上传失败。");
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
      setError("上传网络错误。");
    } finally {
      setBusy(null);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!reference || !images.length) {
      setError("请上传参考视频，并至少添加一张商品图。");
      return;
    }
    if (!confirmed) {
      setError("提交前请确认花费上限。");
      return;
    }
    if (overCap) {
      setError("预估费用超过花费上限，任务不会提交。");
      return;
    }
    if (credits < 1) {
      setError("积分不足。请使用下方发放按钮（仅开发环境）。");
      return;
    }
    if (showLogo && !logo) {
      setError("请上传 Logo，或关闭 Logo 叠加。");
      return;
    }

    setBusy("正在提交任务…");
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
        setError(data.error ?? "提交失败。");
        return;
      }
      router.push(`/jobs/${data.job.id}`);
    } catch {
      setError("网络错误。");
    } finally {
      setBusy(null);
    }
  }

  async function grantCredits() {
    setBusy("正在发放积分…");
    try {
      const res = await fetch("/api/dev/grant-credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 2 }),
      });
      const data = await res.json();
      if (res.ok) setCredits(data.user.credits);
      else setError(data.error ?? "发放失败。");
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
        title="新建复刻任务"
        description="上传素材、选择规格包、确认花费上限后入队。无人工导演审核闸门。"
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatChip label="剩余积分" value={formatCredits(credits)} />
        <StatChip
          label="桩费用预估"
          value={
            estimateCents != null
              ? formatMoneyCents(estimateCents)
              : "请先添加商品图"
          }
        />
        <StatChip
          label="花费上限"
          value={
            Number.isFinite(spendCapCents)
              ? formatMoneyCents(spendCapCents)
              : "—"
          }
        />
      </div>

      <Notice tone={credits < 1 ? "warn" : "muted"}>
        每次成功生成消耗 1 积分。新账号赠送 2
        次试用。本地/开发环境可通过下方入门积分包发放——尚未接入真实支付。
      </Notice>

      <form onSubmit={onSubmit} className="space-y-5">
        <Card className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">1. 参考视频</h2>
            <span className="text-xs font-medium text-[var(--fg-subtle)]">
              必填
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
              已上传：{reference.filename}
            </p>
          ) : (
            <p className="text-sm text-[var(--fg-muted)]">
              选择要复刻的竞品或参考 MP4。
            </p>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">2. 商品图</h2>
            <span className="tabular text-xs font-medium text-[var(--fg-subtle)]">
              已添加 {images.length} 张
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
              至少添加一张商品图。
            </p>
          )}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">3. 输出规格包</h2>
          <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
            选择复刻后导出的画幅与时长上限。数值为 Remake
            产品默认，不是平台实时规则校验。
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
                  <span className="mt-1 block text-xs leading-relaxed text-[var(--fg-muted)]">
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
          <h2 className="text-base font-semibold">4. 品牌叠加（可选）</h2>
          <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
            对复刻结果做轻量后处理——Logo、卖点/价格字幕与片尾
            CTA。不是时间线模板编辑器。
          </p>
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
                if (f) void upload("brand_logo", f);
              }}
            />
            {logo ? (
              <p className="mt-1 text-sm text-[var(--ok)]">
                Logo：{logo.filename}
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
              placeholder="例如：包邮 · $29"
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
              placeholder="例如：立即购买"
              onChange={(e) => setCtaText(e.target.value)}
            />
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">5. 花费上限</h2>
          {estimateCents != null ? (
            <p className="text-sm">
              桩费用预估：{" "}
              <strong className="tabular">
                {formatMoneyCents(estimateCents)}
              </strong>
            </p>
          ) : (
            <p className="text-sm text-[var(--fg-muted)]">
              添加商品图后显示预估。
            </p>
          )}
          <div>
            <Label htmlFor="cap">花费上限（USD）</Label>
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
              预估已超过此上限。请提高上限，否则任务不会提交。
            </Notice>
          ) : null}
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-[var(--accent)]"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            <span>我确认此花费上限。超过上限的任务不得提交。</span>
          </label>
          <div>
            <Label htmlFor="jobId">任务 ID（幂等）</Label>
            <Input
              id="jobId"
              className="font-mono text-xs"
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
            />
            <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
              使用同一任务 ID 再次提交会返回已有任务——并不意味着相同新输入一定免费。
            </p>
          </div>
        </Card>

        {error ? <Notice tone="danger">{error}</Notice> : null}
        {busy ? <Notice tone="muted">{busy}</Notice> : null}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={Boolean(busy) || overCap}>
            确认并入队
          </Button>
          {credits < 1 ? (
            <Button type="button" variant="secondary" onClick={grantCredits}>
              发放入门包（2 积分，开发）
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
