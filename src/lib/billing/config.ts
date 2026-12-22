import "server-only";
import { env } from "@/lib/env";

const { razorpay } = env;

/** Checkout opens only when payments are switched on and every credential is present. */
export const isCheckoutOpen = Boolean(
  razorpay.enabled &&
    razorpay.keyId &&
    razorpay.keySecret &&
    razorpay.webhookSecret &&
    razorpay.proPlanId,
);
