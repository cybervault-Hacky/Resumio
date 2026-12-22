import "server-only";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { ApiError } from "@/lib/api-error";
import { env } from "@/lib/env";

export interface RateLimitRule {
  /** Requests allowed per window. */
  limit: number;
  windowSeconds: number;
}

/**
 * Counts one request against `key` and throws a 429 once the window is full.
 * The counter lives in PostgreSQL, so it holds across server instances.
 */
export async function enforceRateLimit(key: string, rule: RateLimitRule): Promise<void> {
  const expiresAt = sql`now() + make_interval(secs => ${rule.windowSeconds})`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, expiresAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.expiresAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
        expiresAt: sql`case when ${rateLimits.expiresAt} <= now() then ${expiresAt} else ${rateLimits.expiresAt} end`,
      },
    })
    .returning({
      count: rateLimits.count,
      retryAfter: sql<number>`ceil(extract(epoch from ${rateLimits.expiresAt} - now()))::int`,
    });

  if (Math.random() < 0.01) {
    await db.delete(rateLimits).where(lt(rateLimits.expiresAt, sql`now() - interval '1 hour'`));
  }

  if (row && row.count > rule.limit) {
    const seconds = Math.max(1, row.retryAfter);
    throw new ApiError(
      429,
      "rate_limited",
      `Too many requests. Try again in ${seconds < 90 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`}.`,
      { retryAfter: seconds },
    );
  }
}

/** Address of the visitor, as reported by the hosting platform. */
export function clientIp(headers: Headers): string {
  const addresses = (headers.get(env.clientIpHeader) ?? "").split(",").map((ip) => ip.trim());
  // The first entry can be forged by the visitor. The last one is added by the platform.
  return addresses.at(-1) || "unknown";
}
