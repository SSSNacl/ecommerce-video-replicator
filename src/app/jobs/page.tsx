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
import { formatMoneyCents } from "@/lib/ui-labels";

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
    return <LoadingLine label="正在加载任务…" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="任务"
        description="查看复刻状态、花费上限与下载进度。"
        actions={
          <Link href="/jobs/new">
            <Button type="button">新建任务</Button>
          </Link>
        }
      />

      {!jobs.length ? (
        <EmptyState
          title="还没有任务"
          body="准备好参考视频和至少一张商品图后，即可开始复刻。"
          action={
            <Link href="/jobs/new">
              <Button type="button">创建第一个任务</Button>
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
                      {formatMoneyCents(job.estimatedCostCents)}
                    </span>
                    <span className="text-[var(--fg-muted)]">
                      {" "}
                      预估 ·{" "}
                      {new Date(job.createdAt).toLocaleString("zh-CN")}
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
