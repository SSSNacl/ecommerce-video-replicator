export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getDb } = await import("./lib/db");
    getDb();
    const { startJobWorker } = await import("./lib/jobs/worker");
    startJobWorker(800);
  }
}
