import { z } from "zod";
import { json, readJson, userRoute } from "@/lib/api";
import { startCheckout } from "@/lib/billing/service";
import { enforceRateLimit } from "@/lib/rate-limit";

const schema = z.object({ plan: z.enum(["pro", "lifetime"], "Choose a plan.") });

export const POST = userRoute(async ({ request, user }) => {
  await enforceRateLimit(`checkout:${user.id}`, { limit: 10, windowSeconds: 3600 });
  const { plan } = await readJson(request, schema, 1024);
  return json(await startCheckout(user, plan), { status: 201 });
});
