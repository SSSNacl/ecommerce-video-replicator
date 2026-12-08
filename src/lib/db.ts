import Database from "better-sqlite3";
import fs from "node:fs";
import { DATA_DIR, DB_PATH } from "./paths";

type GlobalDb = typeof globalThis & {
  __remakeDb?: Database.Database;
};

export type JobStatus =
  | "queued"
  | "submitted"
  | "processing"
  | "succeeded"
  | "failed"
  | "unknown"
  | "cancelled";

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  credits: number;
  created_at: string;
};

export type SessionRow = {
  id: string;
  user_id: string;
  token: string;
  expires_at: string;
  created_at: string;
};

export type AssetRow = {
  id: string;
  user_id: string;
  kind: "reference_video" | "product_image" | "output_video" | "brand_logo";
  storage_key: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

export type JobRow = {
  id: string;
  user_id: string;
  status: JobStatus;
  spend_cap_cents: number;
  estimated_cost_cents: number;
  actual_cost_cents: number | null;
  provider_task_id: string | null;
  reference_asset_id: string;
  product_asset_ids: string;
  output_asset_id: string | null;
  /** Provider/raw remake before pack crop + brand overlays. */
  provider_output_key: string | null;
  /** Spec pack id (see src/lib/spec-packs.ts). */
  spec_pack_id: string;
  /** JSON BrandOverlays blob. */
  brand_overlays_json: string;
  error_message: string | null;
  cancel_requested: number;
  created_at: string;
  updated_at: string;
};

function migrate(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      credits INTEGER NOT NULL DEFAULT 2,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      storage_key TEXT NOT NULL,
      filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      spend_cap_cents INTEGER NOT NULL,
      estimated_cost_cents INTEGER NOT NULL,
      actual_cost_cents INTEGER,
      provider_task_id TEXT,
      reference_asset_id TEXT NOT NULL,
      product_asset_ids TEXT NOT NULL,
      output_asset_id TEXT,
      provider_output_key TEXT,
      spec_pack_id TEXT NOT NULL DEFAULT 'tiktok_reels',
      brand_overlays_json TEXT NOT NULL DEFAULT '{}',
      error_message TEXT,
      cancel_requested INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
    CREATE INDEX IF NOT EXISTS idx_jobs_user ON jobs(user_id);
    CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
  `);

  ensureColumn(database, "jobs", "provider_output_key", "TEXT");
  ensureColumn(
    database,
    "jobs",
    "spec_pack_id",
    "TEXT NOT NULL DEFAULT 'tiktok_reels'",
  );
  ensureColumn(
    database,
    "jobs",
    "brand_overlays_json",
    "TEXT NOT NULL DEFAULT '{}'",
  );
}

function ensureColumn(
  database: Database.Database,
  table: string,
  column: string,
  definition: string,
) {
  const cols = database.prepare(`PRAGMA table_info(${table})`).all() as {
    name: string;
  }[];
  if (cols.some((c) => c.name === column)) return;
  database.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

export function getDb(): Database.Database {
  const g = globalThis as GlobalDb;
  if (g.__remakeDb) return g.__remakeDb;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const database = new Database(DB_PATH);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  migrate(database);
  g.__remakeDb = database;
  return database;
}

/** Test helper: reset in-memory or wipe tables. */
export function resetDbForTests(database: Database.Database) {
  database.exec(`
    DELETE FROM jobs;
    DELETE FROM assets;
    DELETE FROM sessions;
    DELETE FROM users;
  `);
}

export function closeDb() {
  const g = globalThis as GlobalDb;
  if (g.__remakeDb) {
    g.__remakeDb.close();
    g.__remakeDb = undefined;
  }
}
