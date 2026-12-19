import { type ButtonHTMLAttributes, type InputHTMLAttributes } from "react";
import { statusLabel } from "@/lib/ui-labels";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}) {
  const base =
    "inline-flex items-center justify-center rounded-remake px-4 py-2 text-sm font-semibold tracking-tight transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)] disabled:cursor-not-allowed disabled:opacity-50";
  const styles = {
    primary:
      "bg-[var(--accent)] text-white shadow-soft hover:bg-[var(--accent-hover)]",
    secondary:
      "border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg)] shadow-soft hover:border-[var(--border-strong)] hover:bg-[var(--bg-soft)]",
    danger: "bg-[var(--danger)] text-white hover:brightness-95",
    ghost:
      "bg-transparent text-[var(--fg-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--fg)]",
  }[variant];
  return <button className={`${base} ${styles} ${className}`} {...props} />;
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-remake border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--fg)] shadow-soft outline-none transition placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-ring)] ${className}`}
      {...props}
    />
  );
}

export function Label({
  children,
  htmlFor,
}: {
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-xs font-semibold tracking-wide text-[var(--fg-muted)]"
    >
      {children}
    </label>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-remake border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-soft ${className}`}
    >
      {children}
    </div>
  );
}

export function Notice({
  children,
  tone = "muted",
}: {
  children: React.ReactNode;
  tone?: "muted" | "warn" | "ok" | "danger";
}) {
  const color = {
    muted:
      "border-[var(--border)] bg-[var(--bg-soft)] text-[var(--fg-muted)]",
    warn: "border-[var(--warn)]/25 bg-[var(--warn-soft)] text-[var(--warn)]",
    ok: "border-[var(--ok)]/25 bg-[var(--ok-soft)] text-[var(--ok)]",
    danger:
      "border-[var(--danger)]/25 bg-[var(--danger-soft)] text-[var(--danger)]",
  }[tone];
  return (
    <div className={`rounded-remake border px-3.5 py-2.5 text-sm leading-relaxed ${color}`}>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    queued: "bg-[var(--bg-muted)] text-[var(--fg-muted)]",
    submitted: "bg-[var(--accent-soft)] text-[var(--accent)]",
    processing: "bg-[var(--accent-soft)] text-[var(--accent)]",
    succeeded: "bg-[var(--ok-soft)] text-[var(--ok)]",
    failed: "bg-[var(--danger-soft)] text-[var(--danger)]",
    unknown: "bg-[var(--warn-soft)] text-[var(--warn)]",
    cancelled: "bg-[var(--bg-muted)] text-[var(--fg-muted)]",
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] font-semibold tracking-wide ${map[status] ?? "text-[var(--fg-muted)]"}`}
    >
      {statusLabel(status)}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-[1.75rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--fg-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatChip({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-remake border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5 shadow-soft">
      <p className="text-[11px] font-semibold tracking-wide text-[var(--fg-muted)]">
        {label}
      </p>
      <p className="mt-1 tabular text-sm font-semibold text-[var(--fg)]">
        {value}
      </p>
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-start gap-3 py-10 text-left sm:items-center sm:text-center">
      <h2 className="text-base font-semibold text-[var(--fg)]">{title}</h2>
      <p className="max-w-md text-sm leading-relaxed text-[var(--fg-muted)]">
        {body}
      </p>
      {action}
    </Card>
  );
}

export function LoadingLine({ label = "加载中…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-[var(--fg-muted)]">
      <span className="h-2 w-2 animate-soft-pulse rounded-full bg-[var(--accent)]" />
      {label}
    </div>
  );
}
