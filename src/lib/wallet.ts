import { getDb } from "./db";

export const TRIAL_CREDITS = 2;

export function getCredits(userId: string): number {
  const row = getDb()
    .prepare(`SELECT credits FROM users WHERE id = ?`)
    .get(userId) as { credits: number } | undefined;
  return row?.credits ?? 0;
}

export function hasCredits(userId: string): boolean {
  return getCredits(userId) > 0;
}

/** Decrement after a successful generation. Returns false if already at 0. */
export function consumeCredit(userId: string): boolean {
  const result = getDb()
    .prepare(
      `UPDATE users SET credits = credits - 1
       WHERE id = ? AND credits > 0`,
    )
    .run(userId);
  return result.changes > 0;
}

/** Dev/admin stub grant — never call from production payment flows. */
export function grantCredits(userId: string, amount: number): number {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("amount must be a positive integer");
  }
  getDb()
    .prepare(`UPDATE users SET credits = credits + ? WHERE id = ?`)
    .run(amount, userId);
  return getCredits(userId);
}
