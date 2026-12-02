import { LocalDiskStorage } from "./local-disk";
import type { ObjectStorage } from "./types";

let storage: ObjectStorage | null = null;

export function getStorage(): ObjectStorage {
  if (!storage) {
    storage = new LocalDiskStorage();
  }
  return storage;
}

export function setStorageForTests(next: ObjectStorage) {
  storage = next;
}

export type { ObjectStorage, StoredObject } from "./types";
