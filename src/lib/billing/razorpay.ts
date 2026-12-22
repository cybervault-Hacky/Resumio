import "server-only";
import { env } from "@/lib/env";

/** The payment service could not be reached or answered with an error. */
export class BillingProviderError extends Error {
  constructor(
    readonly status: number,
    /** For the server log only. */
    readonly detail: string,
  ) {
    super(detail);
    this.name = "BillingProviderError";
  }
}

const TIMEOUT_MS = 15_000;

/** How many monthly charges a Pro subscription may make: ten years, Razorpay's maximum. */
export const TOTAL_CHARGES = 120;

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const { keyId, keySecret, baseUrl } = env.razorpay;
  if (!keyId || !keySecret) throw new BillingProviderError(0, "Razorpay keys are not set");
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "content-type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new BillingProviderError(0, `${method} ${path} failed: ${(error as Error).message.slice(0, 120)}`);
  }
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // The error below reports the status; the body is not JSON.
  }
  if (!response.ok) {
    const description =
      (data as { error?: { description?: string } } | null)?.error?.description ?? `HTTP ${response.status}`;
    throw new BillingProviderError(response.status, `${method} ${path}: ${description}`.slice(0, 300));
  }
  return data as T;
}

export interface RemoteSubscription {
  id: string;
  status: string;
  current_period_end: number | null;
  cancel_at_period_end: boolean;
}

export interface RemotePayment {
  id: string;
  status: string;
  amount: number;
  currency: string;
  method: string | null;
  created_at: number;
  order_id: string | null;
  subscription_id: string | null;
}

/** Starts a monthly Pro subscription in Razorpay's `created` state. Nothing is charged yet. */
export async function createSubscription(notes: Record<string, string>): Promise<{ id: string }> {
  return call("POST", "/v1/subscriptions", {
    plan_id: env.razorpay.proPlanId,
    total_count: TOTAL_CHARGES,
    quantity: 1,
    customer_notify: 1,
    notes,
  });
}

/** A one-time order, used for Lifetime. The amount is in paise. */
export async function createOrder(input: {
  amountInPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<{ id: string }> {
  return call("POST", "/v1/orders", {
    amount: input.amountInPaise,
    currency: "INR",
    receipt: input.receipt.slice(0, 40),
    notes: input.notes,
  });
}

export async function fetchSubscription(id: string): Promise<RemoteSubscription> {
  return call("GET", `/v1/subscriptions/${encodeURIComponent(id)}`);
}

export async function fetchPayment(id: string): Promise<RemotePayment> {
  return call("GET", `/v1/payments/${encodeURIComponent(id)}`);
}

/**
 * Stops the renewal. With `atCycleEnd` the customer keeps what they paid for until the
 * period ends; otherwise the subscription stops immediately.
 */
export async function cancelSubscription(id: string, atCycleEnd: boolean): Promise<void> {
  await call("POST", `/v1/subscriptions/${encodeURIComponent(id)}/cancel`, {
    cancel_at_cycle_end: atCycleEnd,
  });
}
