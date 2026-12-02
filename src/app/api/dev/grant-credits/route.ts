import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, publicUser } from "@/lib/auth";
import { findUserById } from "@/lib/auth";
import { grantCredits } from "@/lib/wallet";

/**
 * Dev-only credit grant. Disabled when NODE_ENV=production
 * unless ALLOW_DEV_CREDIT_GRANT=1 (still not for public deploy).
 */
const schema = z.object({
  amount: z.number().int().min(1).max(100).default(2),
});

export async function POST(request: Request) {
  const allow =
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_DEV_CREDIT_GRANT === "1";
  if (!allow) {
    return NextResponse.json({ error: "Not available." }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let json: unknown = {};
  try {
    json = await request.json();
  } catch {
    json = {};
  }

  const parsed = schema.safeParse(json ?? {});
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid amount." }, { status: 400 });
  }

  grantCredits(user.id, parsed.data.amount);
  const refreshed = findUserById(user.id)!;
  return NextResponse.json({
    user: publicUser(refreshed),
    granted: parsed.data.amount,
  });
}
