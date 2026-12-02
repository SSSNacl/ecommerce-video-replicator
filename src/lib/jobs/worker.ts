import { logger } from "../logger";
import { listActiveJobIds, tickJob } from "./service";

type GlobalWorker = typeof globalThis & {
  __remakeWorkerInterval?: ReturnType<typeof setInterval> | null;
  __remakeWorkerTicking?: boolean;
};

function workerState() {
  const g = globalThis as GlobalWorker;
  if (g.__remakeWorkerInterval === undefined) g.__remakeWorkerInterval = null;
  if (g.__remakeWorkerTicking === undefined) g.__remakeWorkerTicking = false;
  return g;
}

async function tickAll() {
  const state = workerState();
  if (state.__remakeWorkerTicking) return;
  state.__remakeWorkerTicking = true;
  try {
    const ids = listActiveJobIds();
    for (const id of ids) {
      try {
        await tickJob(id);
      } catch (err) {
        logger.error("worker tick failed", {
          jobId: id,
          error: err instanceof Error ? err.message : "unknown",
        });
      }
    }
  } finally {
    state.__remakeWorkerTicking = false;
  }
}

export function startJobWorker(intervalMs = 800) {
  const state = workerState();
  if (state.__remakeWorkerInterval) return;
  logger.info("job worker started", { intervalMs });
  void tickAll();
  state.__remakeWorkerInterval = setInterval(() => {
    void tickAll();
  }, intervalMs);
  // Allow process to exit in tests if needed
  if (
    state.__remakeWorkerInterval &&
    typeof state.__remakeWorkerInterval === "object" &&
    "unref" in state.__remakeWorkerInterval
  ) {
    state.__remakeWorkerInterval.unref();
  }
}

export function stopJobWorker() {
  const state = workerState();
  if (state.__remakeWorkerInterval) {
    clearInterval(state.__remakeWorkerInterval);
    state.__remakeWorkerInterval = null;
  }
}

export async function kickWorkerOnce() {
  await tickAll();
}
