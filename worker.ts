// Custom Worker entry: Next.js app (OpenNext) + scheduled jobs.
// @ts-ignore generated at build time
import { default as handler } from "./.open-next/worker.js";

type Env = { CRON_SECRET?: string; [k: string]: unknown };
export default {
  fetch: handler.fetch,
  async scheduled(_event: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    if (!env.CRON_SECRET) return;
    const call = (path: string) => handler.fetch(new Request(`https://internal${path}`, { method: "POST", headers: { "x-cron-secret": env.CRON_SECRET! } }), env, ctx);
    ctx.waitUntil(call("/api/cron/reminders"));
  },
};
// @ts-ignore generated at build time
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
