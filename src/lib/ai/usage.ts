import "server-only";
import { and, count, eq, gt, gte, or, sql, sum } from "drizzle-orm";
import { db, type Queryable } from "@/db";
import { aiUsage, users } from "@/db/schema";
import { ApiError } from "@/lib/api-error";
import type { Entitlements } from "@/lib/entitlements";
import { env } from "@/lib/env";
import { formatDate } from "@/lib/format-date";
import type { AiMeter } from "./gemini";

/** A request still marked pending after this long was interrupted and no longer counts. */
const PENDING_TIMEOUT_MINUTES = 3;

export interface AiAllowance {
  used: number;
  limit: number;
  remaining: number;
  /** First moment of the next month, in UTC. */
  resetsAt: Date;
}

/** Counts requests that gave the user something, plus those in progress. The rest are free. */
export async function getAllowance(
  userId: string,
  entitlements: Entitlements,
  source: Queryable = db,
): Promise<AiAllowance> {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [row] = await source
    .select({ used: count() })
    .from(aiUsage)
    .where(
      and(
        eq(aiUsage.userId, userId),
        gte(aiUsage.createdAt, monthStart),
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

/**
 * Takes one request out of the allowance before the AI is called, so parallel requests
 * cannot go over the limit. `settleRequest` gives it back if nothing came of it.
 */
export async function reserveRequest(
  userId: string,
  entitlements: Entitlements,
  feature: string,
): Promise<{ usageId: string; remaining: number }> {
  return db.transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    const allowance = await getAllowance(userId, entitlements, tx);
    if (allowance.remaining === 0) {
      throw new ApiError(
        403,
        "ai_limit",
        `You have used all ${allowance.limit} AI requests for this month. They start again on ${formatDate(allowance.resetsAt)}.`,
      );
    }

    const now = new Date();
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const [today] = await tx
      .select({ calls: sum(aiUsage.calls).mapWith(Number) })
      .from(aiUsage)
      .where(gte(aiUsage.createdAt, dayStart));
    if ((today?.calls ?? 0) >= env.gemini.dailyRequestLimit) {
      throw new ApiError(
        503,
        "ai_daily_limit",
        "Resumio has reached its AI limit for today. Nothing was generated. Please try again tomorrow.",
      );
    }

    const [row] = await tx
      .insert(aiUsage)
      .values({ userId, feature, status: "pending", model: env.gemini.model })
      .returning({ id: aiUsage.id });
    return { usageId: row!.id, remaining: allowance.remaining - 1 };
  });
}

export async function settleRequest(
  usageId: string,
  outcome: { counts: boolean; errorCode?: string; meter: AiMeter; startedAt: number },
): Promise<void> {
  const { counts, errorCode, meter, startedAt } = outcome;
  await db
    .update(aiUsage)
    .set({
      status: counts ? "succeeded" : "failed",
      errorCode,
      calls: meter.calls,
      inputTokens: meter.inputTokens,
      outputTokens: meter.outputTokens,
      durationMs: Date.now() - startedAt,
      updatedAt: new Date(),
    })
    .where(eq(aiUsage.id, usageId));
}
