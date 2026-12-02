export type StoredObject = {
  key: string;
  absolutePath: string;
  sizeBytes: number;
};

/**
 * Swappable storage interface. LocalDiskStorage is the default for local/dev.
 * Replace with S3/GCS later without changing job or API layers.
 */
export interface ObjectStorage {
  put(
    key: string,
    data: Buffer | Uint8Array,
    contentType?: string,
  ): Promise<StoredObject>;
  getAbsolutePath(key: string): string;
  exists(key: string): Promise<boolean>;
  delete(key: string): Promise<void>;
}
