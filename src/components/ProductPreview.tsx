/** Static product UI mock used on the landing hero — visual only, not interactive. */

const STEPS = [
  { id: "01", label: "Assets", detail: "Reference MP4 + product images" },
  { id: "02", label: "Spec pack", detail: "TikTok / Reels · 9:16 · ≤15s" },
  { id: "03", label: "Spend cap", detail: "$2.00 confirmed before enqueue" },
  { id: "04", label: "Export", detail: "MP4 ready · overlays optional" },
];

export function ProductPreview() {
  return (
    <div
      className="relative mx-auto w-full max-w-[34rem] animate-preview-scan"
      aria-hidden="true"
    >
      <div className="absolute -inset-4 rounded-[1.35rem] bg-gradient-to-br from-indigo-500/10 via-sky-400/5 to-transparent blur-2xl" />
      <div className="relative overflow-hidden rounded-[1.15rem] border border-[var(--border)] bg-[var(--bg-elevated)] shadow-lift">
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-soft)] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <p className="text-[11px] font-semibold tracking-wide text-[var(--fg-muted)]">
            Remake workspace
          </p>
          <span className="tabular rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
            2 credits
          </span>
        </div>

        <div className="grid gap-0 sm:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-3 border-b border-[var(--border)] p-4 sm:border-b-0 sm:border-r">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                New remake
              </p>
              <span className="rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                Draft
              </span>
            </div>

            <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg)] px-3 py-4">
              <p className="text-xs font-semibold text-[var(--fg)]">
                Reference video
              </p>
              <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                competitor_ad_ref.mp4 · 18.4 MB
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--bg-muted)]">
                <div className="h-full w-[92%] rounded-full bg-[var(--accent)]" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {["front.jpg", "detail.jpg", "pack.jpg"].map((name) => (
                <div
                  key={name}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg-soft)] p-2"
                >
                  <div className="mb-1.5 aspect-square rounded bg-gradient-to-br from-slate-200 to-slate-100" />
                  <p className="truncate text-[10px] text-[var(--fg-muted)]">
                    {name}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)]/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--fg)]">
                  TikTok / Reels
                </p>
                <span className="tabular text-[11px] font-semibold text-[var(--accent)]">
                  9:16
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                1080×1920 · ≤15s · Remake product default
              </p>
            </div>
          </div>

          <div className="space-y-3 p-4">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--fg-muted)]">
                Cost check
              </p>
              <div className="mt-2 flex items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] text-[var(--fg-muted)]">Estimate</p>
                  <p className="tabular text-lg font-semibold text-[var(--fg)]">
                    $1.40
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[var(--fg-muted)]">Spend cap</p>
                  <p className="tabular text-lg font-semibold text-[var(--fg)]">
                    $2.00
                  </p>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[var(--ok)]">
                Under cap · ready to enqueue
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-slate-900">
              <div className="relative aspect-[9/14] max-h-44 bg-gradient-to-b from-slate-800 to-slate-950">
                <div className="absolute inset-x-3 top-3 flex items-start justify-between">
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-white/80">
                    Logo
                  </span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-white/80">
                    Preview
                  </span>
                </div>
                <div className="absolute inset-x-4 bottom-10 rounded bg-black/45 px-2 py-1 text-center text-[10px] font-medium text-white">
                  Free shipping · $29
                </div>
                <div className="absolute inset-x-6 bottom-3 rounded-md bg-indigo-500 px-2 py-1 text-center text-[10px] font-semibold text-white">
                  Shop now
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--fg)] px-3 py-2.5 text-white">
              <span className="text-xs font-semibold">Confirm & enqueue</span>
              <span className="tabular text-[11px] text-white/70">async</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-[var(--border)] bg-[var(--border)] sm:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step.id} className="bg-[var(--bg-elevated)] px-3 py-2.5">
              <p className="tabular text-[10px] font-semibold text-[var(--accent)]">
                {step.id}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[var(--fg)]">
                {step.label}
              </p>
              <p className="mt-0.5 text-[10px] leading-snug text-[var(--fg-muted)]">
                {step.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
