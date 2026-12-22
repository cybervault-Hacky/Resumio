import { z } from "zod";
import { json, readJson, userRoute } from "@/lib/api";
import { confirmPayment } from "@/lib/billing/service";
import { enforceRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_order_id: z.string().min(1).max(100).optional(),
  razorpay_subscription_id: z.string().min(1).max(100).optional(),
  razorpay_signature: z.string().min(1).max(200),
});

export const POST = userRoute(async ({ request, user }) => {
  await enforceRateLimit(`billing-confirm:${user.id}`, { limit: 30, windowSeconds: 60 });
  const input = await readJson(request, schema, 4 * 1024);
  const plan = await confirmPayment(user, input);
  return json({ ok: true, plan });
});
