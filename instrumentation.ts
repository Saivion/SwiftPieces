import type { Instrumentation } from "next";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sendServerError } from "./lib/sentry-server";

/** Public by design: it only lets a client send errors to one Sentry project. A build variable; unset, nothing is sent. */
const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN ?? "";

/**
 * Errors from Server Components, route handlers and middleware. On the deployed Worker they go to Sentry in one small
 * request (lib/sentry-server.ts), after the visitor has their answer. Not from `next dev` or a local Worker.
 * Browser errors go to PostHog (lib/analytics.ts).
 */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  if (!DSN) return;
  try {
    const { env, ctx } = getCloudflareContext();
    const version = env.CF_VERSION_METADATA?.id;
    const host = String(request.headers.host ?? "");
    if (!version || /^(localhost|127\.0\.0\.1)(:|$)/.test(host)) return;
    const details = { path: request.path, method: request.method, routePath: context.routePath, routeType: context.routeType, version };
    ctx.waitUntil(sendServerError(error, details, { dsn: DSN, release: process.env.RELEASE_COMMIT || undefined, environment: process.env.DEPLOY_ENV || "production" }));
  } catch {
    // No Worker around this request (next dev, or the build). Next.js still prints the error.
  }
};
