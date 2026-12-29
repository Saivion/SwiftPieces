import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Is this Worker able to serve the site? One small read from each storage binding, each with a time
 * limit, because storage that hangs is what took the site down on 2026-12-02, and a check that hangs
 * with it reports nothing. 200 when everything answered, 503 otherwise.
 *
 * `version` is the Worker version that answered: the release script (scripts/release/release.mjs) uses it to
 * be sure it is testing the new one. `affinity` says whether the zone keeps a visitor on one version
 * during a split (docs/releasing.md); the release only splits traffic when it does.
 */
export const dynamic = "force-dynamic";

const LIMIT_MS = 1500;

async function answers(read: () => Promise<unknown>): Promise<"ok" | "failed" | "timeout"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), LIMIT_MS);
  });
  try {
    return await Promise.race([Promise.resolve().then(read).then(() => "ok" as const, () => "failed" as const), limit]);
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: Request): Promise<Response> {
  const { env } = getCloudflareContext();
  const [cache, kv] = await Promise.all([answers(() => env.NEXT_INC_CACHE_R2_BUCKET!.head("health")), answers(() => env.VIEWS!.get("health"))]);
  const checks = { cache, kv };
  const ok = Object.values(checks).every((state) => state === "ok");
  return Response.json(
    { ok, version: env.CF_VERSION_METADATA?.id ?? "local", commit: process.env.RELEASE_COMMIT || null, affinity: req.headers.has("cloudflare-workers-version-key"), checks },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
