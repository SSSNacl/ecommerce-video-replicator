import { randomUUID } from "node:crypto";
import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import { DATA_DIR, FIXTURES_DIR } from "../paths";
import { logger } from "../logger";
import type {
  ProviderStatusResult,
  ProviderSubmitInput,
  VideoProvider,
} from "./types";

type MockTask = {
  createdAt: number;
  succeedAt: number;
  outputPath: string;
  forceUnknown?: boolean;
  forceFail?: boolean;
};

type GlobalMock = typeof globalThis & {
  __remakeMockTasks?: Map<string, MockTask>;
};

function taskStore(): Map<string, MockTask> {
  const g = globalThis as GlobalMock;
  if (!g.__remakeMockTasks) {
    g.__remakeMockTasks = new Map();
  }
  return g.__remakeMockTasks;
}

/** Persist mock tasks so polling survives Next.js module re-eval. */
function tasksFile(): string {
  return path.join(DATA_DIR, "mock-provider-tasks.json");
}

function loadPersisted(): void {
  const store = taskStore();
  try {
    const raw = fs.readFileSync(tasksFile(), "utf8");
    const obj = JSON.parse(raw) as Record<string, MockTask>;
    for (const [id, task] of Object.entries(obj)) {
      if (!store.has(id)) store.set(id, task);
    }
  } catch {
    // first run or empty
  }
}

function persist(): void {
  const obj: Record<string, MockTask> = {};
  for (const [id, task] of taskStore()) {
    obj[id] = task;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(tasksFile(), JSON.stringify(obj));
}

/**
 * In-process mock adapter. Copies a short placeholder MP4 after a delay.
 * No third-party HTTP calls, no API keys.
 *
 * Env knobs (dev/test only):
 * - MOCK_PROVIDER_DELAY_MS (default 1500)
 * - MOCK_PROVIDER_FORCE_UNKNOWN=1
 * - MOCK_PROVIDER_FORCE_FAIL=1
 */
export class MockVideoProvider implements VideoProvider {
  readonly name = "mock";
  private readonly delayMs: number;

  constructor(options?: { delayMs?: number }) {
    this.delayMs =
      options?.delayMs ??
      Number.parseInt(process.env.MOCK_PROVIDER_DELAY_MS ?? "1500", 10);
    loadPersisted();
  }

  async submit(
    input: ProviderSubmitInput,
  ): Promise<{ providerTaskId: string }> {
    const providerTaskId = `mock_${randomUUID()}`;
    const forceUnknown = process.env.MOCK_PROVIDER_FORCE_UNKNOWN === "1";
    const forceFail = process.env.MOCK_PROVIDER_FORCE_FAIL === "1";

    logger.info("mock provider submit", {
      jobId: input.jobId,
      providerTaskId,
      reference: path.basename(input.referenceVideoPath),
      images: input.productImagePaths.length,
    });

    taskStore().set(providerTaskId, {
      createdAt: Date.now(),
      succeedAt: Date.now() + this.delayMs,
      outputPath: input.outputPath,
      forceUnknown,
      forceFail,
    });
    persist();

    return { providerTaskId };
  }

  async getStatus(providerTaskId: string): Promise<ProviderStatusResult> {
    loadPersisted();
    const task = taskStore().get(providerTaskId);
    if (!task) {
      return {
        status: "unknown",
        errorMessage: "Provider task not found (ambiguous).",
      };
    }

    if (task.forceUnknown) {
      return {
        status: "unknown",
        errorMessage: "Mock provider returned an ambiguous result.",
      };
    }

    if (Date.now() < task.succeedAt) {
      return { status: "processing" };
    }

    if (task.forceFail) {
      return { status: "failed", errorMessage: "Mock provider forced failure." };
    }

    await fsPromises.mkdir(path.dirname(task.outputPath), { recursive: true });
    const fixture = path.join(FIXTURES_DIR, "placeholder.mp4");
    await fsPromises.copyFile(fixture, task.outputPath);

    return { status: "succeeded", outputPath: task.outputPath };
  }

  /** Test helper */
  seedTask(providerTaskId: string, task: MockTask) {
    taskStore().set(providerTaskId, task);
    persist();
  }
}
