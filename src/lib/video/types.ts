/**
 * Provider-agnostic video remake contract.
 *
 * When an official model API is locked, implement this interface in
 * `src/lib/video/official-provider.ts` (or similar) and wire it in
 * `src/lib/video/provider.ts`. Do not put provider secrets in the frontend.
 */

export type ProviderSubmitInput = {
  jobId: string;
  referenceVideoPath: string;
  productImagePaths: string[];
  /** Absolute path where the provider should write the finished MP4. */
  outputPath: string;
};

export type ProviderTaskStatus =
  | "queued"
  | "processing"
  | "succeeded"
  | "failed"
  | "unknown";

export type ProviderStatusResult = {
  status: ProviderTaskStatus;
  /** Absolute path to MP4 when succeeded. */
  outputPath?: string;
  errorMessage?: string;
};

export interface VideoProvider {
  readonly name: string;
  /**
   * Submit a remake task. Must return a stable provider_task_id.
   * Callers must not resubmit when a provider_task_id already exists.
   */
  submit(input: ProviderSubmitInput): Promise<{ providerTaskId: string }>;
  /**
   * Poll task state. Ambiguous/timeout results should return status "unknown".
   * Do not invent retries here — the job layer decides.
   */
  getStatus(providerTaskId: string): Promise<ProviderStatusResult>;
}
