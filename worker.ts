// Custom Worker entry: Next.js app (OpenNext) + scheduled jobs.
// @ts-ignore generated at build time
import { default as handler } from "./.open-next/worker.js";

type Env = { CRON_SECRET?: string; [k: string]: unknown };
const g = globalThis as { __SLBR_CRON_TOKEN__?: string };

export default {
  fetch: handler.fetch,
  async scheduled(_event: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    // Works even when CRON_SECRET is not set: a random per-isolate token that only this in-process call knows.
    g.__SLBR_CRON_TOKEN__ ||= crypto.randomUUID() + crypto.randomUUID();
    const token = env.CRON_SECRET || g.__SLBR_CRON_TOKEN__;
    const call = async (path: string) => {
      const res = await handler.fetch(new Request(`https://internal${path}`, { method: "POST", headers: { "x-cron-secret": token } }), env, ctx);
      console.log(`[cron] ${path} → ${res.status} ${await res.text().catch(() => "")}`);
    };
    ctx.waitUntil(call("/api/cron/reminders").catch((e) => console.error("[cron] failed", e)));
  },
};
// @ts-ignore generated at build time
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
