import { json, userRoute } from "@/lib/api";
import { cancelPro } from "@/lib/billing/service";
import { enforceRateLimit } from "@/lib/rate-limit";

export const POST = userRoute(async ({ user }) => {
  await enforceRateLimit(`billing-cancel:${user.id}`, { limit: 10, windowSeconds: 3600 });
  await cancelPro(user.id);
  return json({ ok: true });
});
