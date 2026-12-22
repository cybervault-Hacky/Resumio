import "server-only";
import { and, count, eq, gt, gte, or, sql } from "drizzle-orm";
import { db, type Queryable } from "@/db";
import { aiUsage } from "@/db/schema";
import type { Entitlements } from "@/lib/entitlements";

/** A request still marked pending after this long was interrupted and no longer counts. */
export const PENDING_TIMEOUT_MINUTES = 3;

export interface AiAllowance {
  used: number;
  limit: number;
  remaining: number;
  /** First moment of the next month, in UTC. */
  resetsAt: Date;
}

export function startOfMonth(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

/** Counts finished requests plus those in progress. Failed requests are free. */
export async function getAllowance(
  userId: string,
  entitlements: Entitlements,
  source: Queryable = db,
): Promise<AiAllowance> {
  const now = new Date();
  const [row] = await source
    .select({ used: count() })
    .from(aiUsage)
    .where(
      and(
        eq(aiUsage.userId, userId),
        gte(aiUsage.createdAt, startOfMonth(now)),
        or(
          eq(aiUsage.status, "succeeded"),
          and(
            eq(aiUsage.status, "pending"),
            gt(aiUsage.createdAt, sql`now() - make_interval(mins => ${PENDING_TIMEOUT_MINUTES})`),
          ),
        ),
      ),
    );
  const used = row?.used ?? 0;
  const limit = entitlements.limits.aiRequestsPerMonth;
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    resetsAt: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)),
  };
}
