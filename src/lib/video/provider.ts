import { MockVideoProvider } from "./mock-provider";
import type { VideoProvider } from "./types";

/**
 * Single active VideoProvider.
 *
 * FUTURE: replace MockVideoProvider with one official API adapter, e.g.:
 *   import { OfficialVideoProvider } from "./official-provider";
 *   setProvider(new OfficialVideoProvider({ apiKey: process.env.VIDEO_API_KEY }));
 *
 * Keep secrets on the server only. Never expose them to the browser.
 */

type GlobalProvider = typeof globalThis & {
  __remakeVideoProvider?: VideoProvider;
};

export function getVideoProvider(): VideoProvider {
  const g = globalThis as GlobalProvider;
  if (!g.__remakeVideoProvider) {
    g.__remakeVideoProvider = new MockVideoProvider();
  }
  return g.__remakeVideoProvider;
}

export function setVideoProviderForTests(next: VideoProvider) {
  (globalThis as GlobalProvider).__remakeVideoProvider = next;
}

export type { VideoProvider } from "./types";
