"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Button,
  EmptyState,
  LoadingLine,
  PageHeader,
  StatusBadge,
} from "@/components/ui";

type Job = {
  id: string;
  status: string;
  estimatedCostCents: number;
  createdAt: string;
  specPackId?: string;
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
    return <LoadingLine label="Loading jobs…" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs"
        description="Track remake status, spend caps, and downloads."
        actions={
          <Link href="/jobs/new">
            <Button type="button">New job</Button>
          </Link>
        }
      />

      {!jobs.length ? (
        <EmptyState
          title="No jobs yet"
          body="Start a remake when you have a reference video and at least one product image."
          action={
            <Link href="/jobs/new">
              <Button type="button">Create first job</Button>
            </Link>
          }
        />
      ) : (
        <ul className="overflow-hidden rounded-remake border border-[var(--border)] bg-[var(--bg-elevated)] shadow-soft">
          {jobs.map((job, index) => (
            <li
              key={job.id}
              className={
                index > 0 ? "border-t border-[var(--border)]" : undefined
              }
            >
              <Link
                href={`/jobs/${job.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[var(--bg-soft)] sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs text-[var(--fg-muted)]">
                    {job.id}
                  </p>
                  <p className="mt-1 text-sm text-[var(--fg)]">
                    <span className="tabular font-semibold">
                      ${(job.estimatedCostCents / 100).toFixed(2)}
                    </span>
                    <span className="text-[var(--fg-muted)]">
                      {" "}
                      est. · {new Date(job.createdAt).toLocaleString()}
                    </span>
                  </p>
                </div>
                <StatusBadge status={job.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
