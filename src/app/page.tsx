import Link from "next/link";
import { Button } from "@/components/ui";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--fg-muted)]">
          Closed beta
        </p>
        <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-[var(--fg)] sm:text-5xl">
          Remake
        </h1>
        <p className="max-w-lg text-base text-[var(--fg-muted)]">
          Self-serve remakes for overseas ecommerce sellers. Upload a reference
          video and product images, confirm a cost cap, download an MP4 when the
          job finishes.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/signup">
            <Button type="button">Create account</Button>
          </Link>
          <Link href="/login">
            <Button type="button" variant="secondary">
              Sign in
            </Button>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            title: "Upload",
            body: "Reference video plus at least one product image.",
          },
          {
            title: "Confirm cap",
            body: "See a stub cost estimate and set a spend cap before enqueue.",
          },
          {
            title: "Download",
            body: "Jobs run asynchronously. Poll status, then download the MP4.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="border-t border-[var(--border)] pt-4"
          >
            <h2 className="mb-1 text-sm font-semibold">{item.title}</h2>
            <p className="text-sm text-[var(--fg-muted)]">{item.body}</p>
          </div>
        ))}
      </section>

      <section className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)]/60 p-4 text-sm text-[var(--fg-muted)]">
        <p className="mb-2 font-medium text-[var(--fg)]">Trial wallet</p>
        <p>
          New accounts get 2 successful generations. No payment provider is
          integrated. Developers can grant credits via{" "}
          <code className="text-[var(--fg)]">POST /api/dev/grant-credits</code>.
        </p>
      </section>
    </div>
  );
}
