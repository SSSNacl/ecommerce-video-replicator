import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { randomBytes, randomUUID } from "node:crypto";
import { getDb, type UserRow } from "./db";

export const SESSION_COOKIE = "remake_session";
const SESSION_DAYS = 14;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function createUser(email: string, passwordHash: string): UserRow {
  const db = getDb();
  const id = randomUUID();
  const created_at = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, email, password_hash, credits, created_at)
     VALUES (?, ?, ?, 2, ?)`,
  ).run(id, email.toLowerCase().trim(), passwordHash, created_at);
  return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id) as UserRow;
}

export function findUserByEmail(email: string): UserRow | undefined {
  return getDb()
    .prepare(`SELECT * FROM users WHERE email = ?`)
    .get(email.toLowerCase().trim()) as UserRow | undefined;
}

export function findUserById(id: string): UserRow | undefined {
  return getDb()
    .prepare(`SELECT * FROM users WHERE id = ?`)
    .get(id) as UserRow | undefined;
}

export function createSession(userId: string): string {
  const db = getDb();
  const id = randomUUID();
  const token = randomBytes(32).toString("hex");
  const created_at = new Date().toISOString();
  const expires = new Date();
  expires.setDate(expires.getDate() + SESSION_DAYS);
  db.prepare(
    `INSERT INTO sessions (id, user_id, token, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(id, userId, token, expires.toISOString(), created_at);
  return token;
}

export function deleteSession(token: string) {
  getDb().prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
}

export function getUserBySessionToken(token: string): UserRow | undefined {
  const row = getDb()
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`,
    )
    .get(token, new Date().toISOString()) as UserRow | undefined;
  return row;
}

export async function getCurrentUser(): Promise<UserRow | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getUserBySessionToken(token) ?? null;
}

export function publicUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    credits: user.credits,
    createdAt: user.created_at,
  };
}
