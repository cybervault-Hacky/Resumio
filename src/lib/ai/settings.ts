import "server-only";
import { headers } from "next/headers";
import type { Entitlements } from "@/lib/entitlements";
import { env } from "@/lib/env";
import { formatDate } from "@/lib/format-date";
import { aiAvailability } from "./region";
import type { AiSettings } from "./tasks";
import { getAllowance } from "./usage";

export async function getAiSettings(userId: string, entitlements: Entitlements): Promise<AiSettings> {
  const { limit, remaining, resetsAt } = await getAllowance(userId, entitlements);
  return {
    availability: aiAvailability(await headers()),
    limit,
    remaining,
    resetsOn: formatDate(resetsAt),
    canImprove: entitlements.limits.aiImprove,
    isFree: entitlements.plan === "free",
    isPaidTier: env.gemini.isPaidTier,
  };
}
