/**
 * Server errors to Sentry, without Sentry's SDK: it adds megabytes to the Worker, and an error report is one
 * small POST, so this makes that POST itself (Sentry's envelope format). instrumentation.ts calls it for every error Next.js reports.
 *
 * Each report names the release (the commit that was built) and the Worker version, so Sentry can say "new since
 * this release" and alert on it. It carries the route, the error and its stack. Never headers, cookies, the query string
 * or who was asking.
 */
export type ServerErrorContext = { path?: string; method?: string; routePath?: string; routeType?: string; version?: string };

/** Reports one isolate sends in a minute. An outage is thousands of the same error, and the first few say it all. */
export const MAX_PER_MINUTE = 10;
let windowStart = 0;
let sent = 0;

function overBudget(now: number): boolean {
  if (now - windowStart > 60_000) {
    windowStart = now;
    sent = 0;
  }
  return ++sent > MAX_PER_MINUTE;
}

/** The V8 stack as Sentry's frames, which run from the oldest call to the newest. */
export function stackFrames(stack: string | undefined) {
  const frames = [];
  for (const line of (stack ?? "").split("\n")) {
    const m = line.match(/^\s*at (?:(.+?) \()?(?:(.+?):(\d+):(\d+)|native|<anonymous>)\)?$/);
    if (m) frames.push({ function: m[1] ?? "?", filename: m[2] ?? "<anonymous>", lineno: Number(m[3]) || undefined, colno: Number(m[4]) || undefined, in_app: true });
  }
  return frames.slice(0, 50).reverse();
}

/** Where a DSN's reports go, or null when it isn't one. */
export function ingestUrl(dsn: string): string | null {
  try {
    const url = new URL(dsn);
    const project = url.pathname.replace(/^\//, "");
    if (!url.username || !/^\d+$/.test(project)) return null;
    return `${url.protocol}//${url.host}/api/${project}/envelope/?sentry_version=7&sentry_key=${url.username}&sentry_client=swiftpieces-worker%2F1.0`;
  } catch {
    return null;
  }
}

export function envelope(error: unknown, context: ServerErrorContext, { release, environment }: { release?: string; environment: string }): string {
  const e = error instanceof Error ? error : new Error(String(error));
  const id = crypto.randomUUID().replaceAll("-", "");
  const now = new Date().toISOString();
  const path = context.path?.split("?")[0];
  const event = {
    event_id: id,
    timestamp: now,
    platform: "javascript",
    level: "error",
    environment,
    ...(release ? { release } : {}),
    transaction: context.routePath ?? path,
    tags: { runtime: "worker", ...(context.version ? { worker_version: context.version } : {}), ...(context.routeType ? { route_type: context.routeType } : {}) },
    request: { method: context.method, url: path },
    exception: { values: [{ type: e.name, value: e.message.slice(0, 2000), stacktrace: { frames: stackFrames(e.stack) }, mechanism: { type: "next.on_request_error", handled: false } }] },
  };
  return [JSON.stringify({ event_id: id, sent_at: now }), JSON.stringify({ type: "event" }), JSON.stringify(event)].join("\n") + "\n";
}

/** Sends the report. Never throws and never waits long: reporting must not turn one error into two. */
export async function sendServerError(error: unknown, context: ServerErrorContext, options: { dsn: string; release?: string; environment: string; send?: typeof fetch }): Promise<boolean> {
  const url = ingestUrl(options.dsn);
  if (!url || overBudget(Date.now())) return false;
  try {
    const res = await (options.send ?? fetch)(url, {
      method: "POST",
      headers: { "content-type": "application/x-sentry-envelope" },
      body: envelope(error, context, options),
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
