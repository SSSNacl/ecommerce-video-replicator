import Link from "next/link";
import { Card } from "@/components/ui";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--fg-muted)]">
          Legal
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          Privacy
        </h1>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          How Remake handles account and asset data in this closed-beta
          scaffold.
        </p>
      </div>

      <Card className="space-y-4 text-sm leading-relaxed text-[var(--fg-muted)]">
        <p>
          Remake stores your email, password hash, session tokens, uploaded
          assets, and job metadata in the local SQLite database and on local
          disk under <code className="text-[var(--fg)]">data/</code> for
          development.
        </p>
        <p>
          Assets you upload (reference videos, product images, optional brand
          logos) may later be sent to a chosen video provider once an official
          model API is locked. Provider names and destinations are not fixed
          yet.
        </p>
        <p>
          No third-party analytics, advertising pixels, or payment processors
          are integrated in this scaffold. Session cookies are used only for
          authentication.
        </p>
        <p>
          You are responsible for the reference video and product materials you
          upload, including whether you have rights to use them.
        </p>
      </Card>

      <p className="text-sm text-[var(--fg-muted)]">
        <Link href="/" className="text-[var(--accent)] hover:underline">
          Back to Remake
        </Link>
        {" · "}
        <Link href="/terms" className="text-[var(--accent)] hover:underline">
          Terms
        </Link>
      </p>
    </div>
  );
}
