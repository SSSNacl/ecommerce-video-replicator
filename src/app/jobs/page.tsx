"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Card, StatusBadge } from "@/components/ui";

type Job = {
  id: string;
  status: string;
  estimatedCostCents: number;
  createdAt: string;
};

export default function JobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[] | null>(null);

  useEffect(() => {
    fetch("/api/auth/me").then(async (r) => {
      if (!r.ok) {
        router.replace("/login");
        return;
      }
      const jr = await fetch("/api/jobs");
      const data = await jr.json();
      setJobs(data.jobs ?? []);
    });
  }, [router]);

  if (!jobs) {
    return <p className="text-sm text-[var(--fg-muted)]">Loading jobs…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Jobs</h1>
        <Link href="/jobs/new">
          <Button type="button">New job</Button>
        </Link>
      </div>

      {!jobs.length ? (
        <Card>
          <p className="text-sm text-[var(--fg-muted)]">
            No jobs yet. Start a remake when you have a reference video and
            product images.
          </p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link
                href={`/jobs/${job.id}`}
                className="block rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-4 hover:border-[var(--accent)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[var(--fg-muted)]">
                      {job.id}
                    </p>
                    <p className="mt-1 text-sm">
                      Est. ${(job.estimatedCostCents / 100).toFixed(2)} ·{" "}
                      {new Date(job.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <StatusBadge status={job.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
