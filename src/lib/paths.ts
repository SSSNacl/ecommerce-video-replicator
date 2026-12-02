import path from "node:path";

export const DATA_DIR = process.env.REMAKE_DATA_DIR
  ? path.resolve(process.env.REMAKE_DATA_DIR)
  : path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
export const OUTPUTS_DIR = path.join(DATA_DIR, "outputs");
export const FIXTURES_DIR = path.join(process.cwd(), "data", "fixtures");
export const DB_PATH = path.join(DATA_DIR, "remake.sqlite");
