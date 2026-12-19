/** Seller-facing status labels. Job status codes stay English in the API/DB. */
export const STATUS_LABELS: Record<string, string> = {
  queued: "排队中",
  submitted: "已提交",
  processing: "处理中",
  succeeded: "已完成",
  failed: "失败",
  unknown: "状态未知",
  cancelled: "已取消",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function formatCredits(n: number): string {
  return `${n} 积分`;
}

export function formatMoneyCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
