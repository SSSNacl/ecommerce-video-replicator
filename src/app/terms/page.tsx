import Link from "next/link";
import { Card } from "@/components/ui";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--fg-muted)]">
          Legal
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          Terms
        </h1>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          Product expectations for the Remake closed beta.
        </p>
      </div>

      <Card className="space-y-4 text-sm leading-relaxed text-[var(--fg-muted)]">
        <p>
          Remake is a self-serve tool for remaking ecommerce videos from a
          reference clip and your product images. It does not promise that
          remaking others&apos; ads is legal, and it does not promise
          conversion, ranking, or sales results.
        </p>
        <p>
          Cost estimates shown in the product are stubs until a paid provider is
          connected. You must confirm a spend cap before a job is enqueued.
          Jobs whose estimate exceeds the cap are not submitted.
        </p>
        <p>
          Cancelling a job stops Remake&apos;s local polling only. If a provider
          has already accepted work, that provider may still bill. Resubmitting
          the same inputs is not guaranteed to be free — idempotent{" "}
          <code className="text-[var(--fg)]">job_id</code> reuse returns the
          existing job, but a new job id creates a new run.
        </p>
        <p>
          Output spec packs are Remake product defaults for common surfaces.
          They are not live checks against Amazon, TikTok, Reels, or storefront
          upload policies. Brand overlays are light post-processing on the
          remake result, not a full timeline editor.
        </p>
        <p>
          Trial credits (2 successful generations for new accounts) and any
          locally granted starter credits are for development and closed beta.
          No payment provider is integrated yet.
        </p>
      </Card>

      <p className="text-sm text-[var(--fg-muted)]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          Back to Remake
        </Link>
        {" · "}
        <Link href="/privacy" className="text-[var(--accent)] hover:underline">
          Privacy
        </Link>
      </p>
    </div>
  );
}
