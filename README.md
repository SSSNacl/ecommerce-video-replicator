# Remake (ecommerce-video-replicator)

Self-serve web app for overseas ecommerce sellers: upload a **reference video** and **product images**, confirm a **spend cap**, then download a remake **MP4** when the async job finishes.

This repo is a production-shaped but minimal scaffold. The real video model API is **not locked yet**. Local development uses a **mock video adapter** only — no third-party model API keys required.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- SQLite (`better-sqlite3`) for users, sessions, assets, jobs
- Local disk object storage under `data/` (swappable interface)
- In-process job worker + `MockVideoProvider`

## Quick start (local)

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:4321](http://127.0.0.1:4321).

No `.env` secrets are required for the happy path.

### Closed-beta flow

1. **Sign up** with email + password (no email provider in local/dev).
2. New accounts get **2 trial credits** (one credit per successful generation).
3. **New job**: upload reference video + ≥1 product image.
4. Pick an **output spec pack** (aspect / duration cap) and optionally configure **brand overlays** (logo, caption, end CTA).
5. Review the **stub cost estimate**, set a **spend cap**, confirm, enqueue.
6. Watch job status until **succeeded**, then **Download MP4**. Overlays can also be toggled on the job page after success (re-export only — no provider resubmit).

### First-launch packaging

Two packaging layers run **after** the mock remake (ffmpeg on the local MP4):

1. **Output spec packs** (`src/lib/spec-packs.ts`) — product defaults such as Amazon main (16:9 · 30s), TikTok/Reels (9:16 · 15s), and site PDP (1:1 · 20s). Stored on the job; downloadable MP4 is cropped/scaled (and trimmed to the duration cap when the source is longer). These are Remake defaults, not live platform policy checks.
2. **Brand overlays** (`src/lib/brand-overlays.ts` + `src/lib/postprocess.ts`) — optional logo, selling-point/price caption, and end CTA burned onto the result. Light post-processing only — not a keyframe template editor.

Requires `ffmpeg` / `ffprobe` on the PATH (available on most local/dev hosts).

When credits hit 0, further runs are blocked. Grant more locally via the **Grant 2 credits (dev)** button on the new-job page, or:

```bash
curl -X POST http://127.0.0.1:4321/api/dev/grant-credits \
  -H 'Content-Type: application/json' \
  -b 'remake_session=YOUR_SESSION_COOKIE' \
  -d '{"amount":2}'
```

## What the mock adapter does

`MockVideoProvider` (`src/lib/video/mock-provider.ts`):

- Accepts a submit call and returns a `provider_task_id`
- After a short delay, copies `data/fixtures/placeholder.mp4` to the job output path
- Makes **no** HTTP calls to Kling, DashScope, Runway, or any other model API
- Supports dev knobs: `MOCK_PROVIDER_DELAY_MS`, `MOCK_PROVIDER_FORCE_UNKNOWN=1`, `MOCK_PROVIDER_FORCE_FAIL=1`

## Where to plug in the official video API

1. Implement the `VideoProvider` interface in `src/lib/video/types.ts`.
2. Add a new file, e.g. `src/lib/video/official-provider.ts`.
3. Wire it in `src/lib/video/provider.ts` (replace `new MockVideoProvider()`).
4. Keep API keys in **server env only**. Never send them to the browser, client bundles, or logs (`src/lib/logger.ts` redacts secret-like fields).

Storage is similarly swappable via `src/lib/storage/types.ts` (`LocalDiskStorage` today).

## Job rules (enforced server-side)

| Rule | Behavior |
|------|----------|
| Idempotent `job_id` | Same id returns the existing job; no second row |
| Existing `provider_task_id` | Poll/query only — never auto-resubmit |
| Unknown / ambiguous provider result | Mark `unknown`, **no** auto-retry |
| Cancel | Stops **local** polling only; copy states the provider may still bill |
| Spend cap | Estimate over cap → job is **not** submitted |
| Secrets | Not exposed to the frontend |

Run tests:

```bash
npm test
```

## Privacy / product copy

- Assets may later be sent to a chosen provider (name unknown until locked).
- The user is responsible for the reference video they upload.
- The product does not promise that remaking others’ ads is legal.
- The product does not promise conversion or sales results.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Dev server on `127.0.0.1:4321` |
| `npm test` | Job-rule unit tests (Vitest) |
| `npm run build` / `npm start` | Production build & serve |

## Out of scope (intentionally)

- Real payment providers (Paddle/Stripe)
- Multi-provider switching, Shopify, batch/CSV, full brand kits / Clipcat-style editors, desktop app
- Human-in-the-loop director confirmation gates
- Real model provider clients or API keys in the repo
