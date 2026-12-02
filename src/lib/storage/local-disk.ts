import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "../paths";
import type { ObjectStorage, StoredObject } from "./types";

export class LocalDiskStorage implements ObjectStorage {
  constructor(private readonly rootDir: string = DATA_DIR) {}

  private resolve(key: string): string {
    const normalized = key.replace(/^\/+/, "");
    const full = path.resolve(this.rootDir, normalized);
    if (!full.startsWith(path.resolve(this.rootDir))) {
      throw new Error("Invalid storage key");
    }
    return full;
  }

  async put(
    key: string,
    data: Buffer | Uint8Array,
    contentType?: string,
  ): Promise<StoredObject> {
    void contentType;
    const absolutePath = this.resolve(key);
    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
    await fs.writeFile(absolutePath, buf);
    return { key, absolutePath, sizeBytes: buf.byteLength };
  }

  getAbsolutePath(key: string): string {
    return this.resolve(key);
  }

  async exists(key: string): Promise<boolean> {
    try {
      await fs.access(this.resolve(key));
      return true;
    } catch {
      return false;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await fs.unlink(this.resolve(key));
    } catch {
      // ignore missing
    }
  }
}
