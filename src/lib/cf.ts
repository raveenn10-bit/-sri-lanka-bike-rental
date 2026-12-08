import { getCloudflareContext } from "@opennextjs/cloudflare";
/* eslint-disable @typescript-eslint/no-explicit-any */
type Stmt = { bind(...v: unknown[]): Stmt; all<T = any>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { changes: number } }> };
export type D1Database = { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<unknown> };
export type R2Bucket = { get(k: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string } } | null>; put(k: string, v: unknown, o?: unknown): Promise<unknown> };
export type Env = { DB?: D1Database; PUBLIC_MEDIA?: R2Bucket; PRIVATE_STORAGE?: R2Bucket; CRON_SECRET?: string };
export async function cfEnv(): Promise<Env> {
  try { return (await getCloudflareContext({ async: true })).env as Env; } catch { return {}; }
}
export const uid = () => crypto.randomUUID();
