import { type ButtonHTMLAttributes, type InputHTMLAttributes } from "react";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}) {
  const base =
    "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed";
  const styles = {
    primary: "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]",
    secondary:
      "bg-[var(--bg-muted)] text-[var(--fg)] border border-[var(--border)] hover:border-[var(--accent)]",
    danger: "bg-[var(--danger)] text-white",
    ghost: "bg-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]",
  }[variant];
  return <button className={`${base} ${styles} ${className}`} {...props} />;
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)] ${className}`}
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
      className="mb-1 block text-xs font-medium uppercase tracking-wide text-[var(--fg-muted)]"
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
      className={`rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-5 ${className}`}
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
    muted: "text-[var(--fg-muted)] border-[var(--border)]",
    warn: "text-[var(--warn)] border-[var(--warn)]/40",
    ok: "text-[var(--ok)] border-[var(--ok)]/40",
    danger: "text-[var(--danger)] border-[var(--danger)]/40",
  }[tone];
  return (
    <div className={`rounded-md border px-3 py-2 text-sm ${color}`}>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    queued: "text-[var(--fg-muted)]",
    submitted: "text-[var(--accent)]",
    processing: "text-[var(--accent)]",
    succeeded: "text-[var(--ok)]",
    failed: "text-[var(--danger)]",
    unknown: "text-[var(--warn)]",
    cancelled: "text-[var(--fg-muted)]",
  };
  return (
    <span
      className={`inline-flex rounded border border-[var(--border)] px-2 py-0.5 text-xs font-medium uppercase tracking-wide ${map[status] ?? ""}`}
    >
      {status}
    </span>
  );
}
