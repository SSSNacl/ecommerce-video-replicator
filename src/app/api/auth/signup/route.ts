import { NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE,
  createSession,
  createUser,
  findUserByEmail,
  hashPassword,
  publicUser,
} from "@/lib/auth";

const bodySchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "无效的 JSON。" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "请使用有效邮箱，且密码至少 8 位。" },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;
  if (findUserByEmail(email)) {
    return NextResponse.json(
      { error: "该邮箱已注册。" },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(password);
  const user = createUser(email, passwordHash);
  const token = createSession(user.id);

  const res = NextResponse.json({ user: publicUser(user) }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 14,
  });
  return res;
}
