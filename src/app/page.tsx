import Link from "next/link";
import { ProductPreview } from "@/components/ProductPreview";
import { Button } from "@/components/ui";

const BENTO = [
  {
    title: "Output spec packs",
    body: "Export with Remake product defaults for Amazon main (16:9 · 30s), TikTok & Reels (9:16 · 15s), or site PDP (1:1 · 20s). Labeled for orientation — not live platform policy checks.",
    meta: "16:9 · 9:16 · 1:1",
    wide: true,
  },
  {
    title: "Brand overlays",
    body: "Optional logo, selling-point or price caption, and end CTA. Apply after generation and re-export the MP4 without resubmitting to the model provider.",
    meta: "Post-process only",
    wide: false,
  },
  {
    title: "Pre-run spend cap",
    body: "Review a stub cost estimate, set a hard spend cap, and confirm before enqueue. Jobs over the cap are not submitted. Cancel stops local polling only — the provider may still bill.",
    meta: "Hard cap · transparent credits",
    wide: false,
  },
  {
    title: "Self-serve web workflow",
    body: "No API keys for sellers. Sign in, upload assets, enqueue asynchronously, poll status, and download the remake MP4 from the workspace.",
    meta: "Async queue · MP4 download",
    wide: true,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-16 sm:space-y-20">
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
        <div className="animate-fade-up space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--fg-muted)]">
            Closed beta for sellers
          </p>
          <h1 className="font-display text-[2.65rem] font-semibold leading-[1.08] tracking-tight text-[var(--fg)] sm:text-5xl lg:text-[3.35rem]">
            Remake
          </h1>
          <p className="max-w-md text-base leading-relaxed text-[var(--fg-muted)] sm:text-lg">
            Turn a reference video and your product images into a remake MP4 —
            with output specs, an optional brand layer, and a spend cap you
            confirm before the job runs.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/signup">
              <Button type="button" className="px-5 py-2.5">
                Open workspace
              </Button>
            </Link>
            <Link href="/login">
              <Button type="button" variant="secondary" className="px-5 py-2.5">
                Sign in
              </Button>
            </Link>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[var(--fg-subtle)]">
            New accounts get 2 free trial successes. Extra credits can be
            granted in local/dev via the starter credit pack control — no
            payment provider is wired yet.
          </p>
        </div>

        <div className="animate-fade-up-delay-1 min-w-0">
          <ProductPreview />
        </div>
      </section>

      <section className="animate-fade-up-delay-2 space-y-5">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[var(--fg)]">
            First-launch capabilities
          </h2>
          <p className="mt-2 text-sm text-[var(--fg-muted)]">
            Built for the seller workflow Remake ships today — not a hype
            dashboard of unbuilt features.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {BENTO.map((card, index) => (
            <article
              key={card.title}
              className={`group relative overflow-hidden rounded-remake border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-soft transition hover:border-[var(--border-strong)] hover:shadow-panel ${
                card.wide ? "sm:col-span-2 lg:col-span-4" : "lg:col-span-2"
              } ${index === 1 ? "lg:col-span-2" : ""} ${
                index === 2 ? "lg:col-span-2" : ""
              }`}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent opacity-0 transition group-hover:opacity-100" />
              <p className="tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                {card.meta}
              </p>
              <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-[var(--fg)]">
                {card.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                {card.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="animate-fade-up-delay-3 grid gap-4 rounded-remake border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-soft sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--fg)]">
            Start in the workspace
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[var(--fg-muted)]">
            Create an account, upload a reference video and product images, pick
            a spec pack, confirm your spend cap, and download the remake when
            the async job succeeds.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup">
            <Button type="button">Create account</Button>
          </Link>
          <Link href="/jobs">
            <Button type="button" variant="secondary">
              Go to jobs
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
