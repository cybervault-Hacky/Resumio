import "server-only";
import { ApiError } from "@/lib/api-error";
import { enforceRateLimit } from "@/lib/rate-limit";
import { aiAvailability } from "./region";

/** Checks that come before every AI request, whatever it is for. */
export async function assertAiAllowed(headers: Headers, userId: string): Promise<void> {
  const availability = aiAvailability(headers);
  if (availability === "region") {
    throw new ApiError(
      451,
      "ai_region",
      "AI suggestions are not offered in your country yet. Everything else works.",
    );
  }
  if (availability === "unavailable") {
    throw new ApiError(
      503,
      "ai_unavailable",
      "AI suggestions are not available right now. You can write, save and download without them.",
    );
  }
  await enforceRateLimit(`ai:${userId}`, { limit: 6, windowSeconds: 60 });
  await enforceRateLimit(`ai-hour:${userId}`, { limit: 40, windowSeconds: 3600 });
}
