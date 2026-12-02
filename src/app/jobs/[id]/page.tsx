"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, Notice, StatusBadge } from "@/components/ui";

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
};

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    setJob(data.job);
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

  if (error) {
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

      {job.status === "unknown" ? (
        <Notice tone="warn">
          Status is unknown. Remake does not auto-retry ambiguous provider
          results.
        </Notice>
      ) : null}
    </div>
  );
}
