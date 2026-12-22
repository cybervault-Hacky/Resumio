import "server-only";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { db } from "@/db";
import { payments, subscriptions, webhookEvents } from "@/db/schema";
import { PLANS, type PaidPlanId } from "@/config/plans";
import { ApiError } from "@/lib/api-error";
import { getEntitlements } from "@/lib/entitlements";
import { env } from "@/lib/env";
import { clientIp, enforceRateLimit } from "@/lib/rate-limit";
import { isCheckoutOpen } from "./config";
import {
  BillingProviderError,
  cancelSubscription,
  createOrder,
  createSubscription,
  fetchPayment,
  fetchSubscription,
} from "./razorpay";
import { verifySignature } from "./signature";

/** How long a checkout that was started may be reopened before a new one is made. */
const PENDING_MINUTES = 30;

export interface CheckoutStart {
  reference: string;
  keyId: string;
  description: string;
  plan: PaidPlanId;
}

const checkoutClosed = () =>
  new ApiError(
    503,
    "checkout_closed",
    "Payments are not open on this site yet. Everything on the Free plan still works.",
  );

const already = (message: string) => new ApiError(409, "already_active", message);

/**
 * Creates (or reuses) the Razorpay object the payment window opens with. Refuses purchases
 * that would duplicate or conflict with what the account already has.
 */
export async function startCheckout(user: { id: string }, plan: PaidPlanId): Promise<CheckoutStart> {
  if (!isCheckoutOpen) throw checkoutClosed();
  const entitlements = await getEntitlements(user.id);

  if (plan === "pro") {
    if (entitlements.plan === "lifetime") throw already("Lifetime already includes Pro.");
    if (entitlements.plan === "pro") throw already("Pro is already active on your account.");
  } else {
    if (entitlements.plan === "lifetime") throw already("You already have Lifetime.");
    // A renewal that is still running would keep charging after Lifetime starts.
    if (entitlements.plan === "pro" && !entitlements.subscription?.cancelAtPeriodEnd) {
      throw already(
        "Cancel Pro first, then buy Lifetime. You keep Pro until the end of the month you have paid for.",
      );
    }
  }

  const recent = gte(subscriptions.createdAt, new Date(Date.now() - PENDING_MINUTES * 60_000));
  const [pending] = await db
    .select({ reference: subscriptions.providerReference })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, user.id),
        eq(subscriptions.plan, plan),
        eq(subscriptions.status, "pending"),
        recent,
      ),
    )
    .orderBy(desc(subscriptions.createdAt))
    .limit(1);
  if (pending) return toStart(plan, pending.reference);

  const notes = { app: "resumio", user_id: user.id, plan };
  const remote =
    plan === "pro"
      ? await createSubscription(notes)
      : await createOrder({
          amountInPaise: PLANS[plan].priceInPaise,
          receipt: `resumio-${user.id.slice(0, 8)}-${Date.now().toString(36)}`,
          notes,
        });
  await db.insert(subscriptions).values({
    userId: user.id,
    plan,
    status: "pending",
    providerReference: remote.id,
  });
  return toStart(plan, remote.id);
}

function toStart(plan: PaidPlanId, reference: string): CheckoutStart {
  const price = PLANS[plan].priceInPaise;
  const amount = `₹${(price / 100).toLocaleString("en-IN")}`;
  return {
    reference,
    keyId: env.razorpay.keyId!,
    plan,
    description: plan === "pro" ? `Pro, ${amount} a month` : `Lifetime, ${amount} once`,
  };
}

export interface ConfirmInput {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  razorpay_signature: string;
}

/**
 * Checks the Checkout signature against the reference stored on the server, then reads the
 * payment back from Razorpay before granting anything. Safe to call twice.
 */
export async function confirmPayment(user: { id: string }, input: ConfirmInput): Promise<PaidPlanId> {
  if (!isCheckoutOpen) throw checkoutClosed();
  const reference = input.razorpay_subscription_id ?? input.razorpay_order_id ?? "";
  const isSubscription = Boolean(input.razorpay_subscription_id);
  const [row] = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, user.id),
        eq(subscriptions.providerReference, reference),
        eq(subscriptions.plan, isSubscription ? "pro" : "lifetime"),
      ),
    );
  if (!row) {
    throw new ApiError(404, "not_found", "No purchase on this account matches that payment.");
  }
  if (row.status === "active") return row.plan as PaidPlanId;

  // The signature covers the reference this server stored, not one the browser sent.
  const parts = isSubscription
    ? [input.razorpay_payment_id, row.providerReference]
    : [row.providerReference, input.razorpay_payment_id];
  if (!verifySignature(input.razorpay_signature, parts, env.razorpay.keySecret!)) {
    throw new ApiError(400, "invalid_signature", "That payment could not be verified. Nothing was changed.");
  }

  let payment;
  try {
    payment = await fetchPayment(input.razorpay_payment_id);
  } catch (error) {
    throw providerFailure(error);
  }
  if (payment.status !== "captured") {
    throw new ApiError(400, "payment_incomplete", "That payment has not completed yet. Nothing was changed.");
  }
  if (isSubscription && payment.subscription_id && payment.subscription_id !== row.providerReference) {
    throw new ApiError(400, "invalid_signature", "That payment belongs to a different purchase.");
  }
  if (!isSubscription && payment.order_id && payment.order_id !== row.providerReference) {
    throw new ApiError(400, "invalid_signature", "That payment belongs to a different purchase.");
  }

  let periodEnd: Date | null = null;
  if (isSubscription) {
    try {
      const remote = await fetchSubscription(row.providerReference);
      if (!remote.current_period_end) {
        throw new BillingProviderError(0, "active subscription without a period end");
      }
      periodEnd = new Date(remote.current_period_end * 1000);
    } catch (error) {
      throw providerFailure(error);
    }
  }

  await recordPayment({
    userId: user.id,
    subscriptionId: row.id,
    plan: row.plan as PaidPlanId,
    paymentId: payment.id,
    orderId: payment.order_id,
    amountInPaise: payment.amount,
    currency: payment.currency,
    status: "captured",
    method: payment.method,
    paidAt: new Date(payment.created_at * 1000),
  });
  await db
    .update(subscriptions)
    .set({ status: "active", currentPeriodEnd: periodEnd, updatedAt: new Date() })
    .where(eq(subscriptions.id, row.id));
  return row.plan as PaidPlanId;
}

function providerFailure(error: unknown): ApiError {
  if (error instanceof BillingProviderError) {
    console.error(`[billing] provider error (${error.status})`);
    return new ApiError(
      502,
      "billing_unavailable",
      "The payment service could not be reached, so the purchase was not confirmed. Nothing was charged twice. Try again in a moment.",
    );
  }
  return error as ApiError;
}

interface PaymentRecord {
  userId: string;
  subscriptionId: string;
  plan: PaidPlanId;
  paymentId: string;
  orderId?: string | null;
  amountInPaise: number;
  currency: string;
  status: "captured" | "failed" | "refunded";
  method: string | null;
  paidAt: Date | null;
}

/** Writes the payment once, whatever arrives first: the Checkout answer or a webhook. */
async function recordPayment(record: PaymentRecord): Promise<void> {
  await db
    .insert(payments)
    .values({
      userId: record.userId,
      subscriptionId: record.subscriptionId,
      plan: record.plan,
      providerPaymentId: record.paymentId,
      providerOrderId: record.orderId ?? null,
      amountInPaise: record.amountInPaise,
      currency: record.currency,
      status: record.status,
      method: record.method,
      paidAt: record.paidAt,
    })
    .onConflictDoNothing({ target: [payments.provider, payments.providerPaymentId] });
}

/** Stops Pro from renewing. The customer keeps the month already paid for. */
export async function cancelPro(userId: string): Promise<void> {
  const entitlements = await getEntitlements(userId);
  const subscription = entitlements.subscription;
  if (entitlements.plan !== "pro" || !subscription) {
    throw new ApiError(404, "not_found", "There is no Pro subscription to cancel.");
  }
  if (subscription.cancelAtPeriodEnd) return;
  if (!isCheckoutOpen) throw checkoutClosed();
  try {
    await cancelSubscription(subscription.providerReference, true);
  } catch (error) {
    if (error instanceof BillingProviderError) console.error(`[billing] cancel failed (${error.status})`);
    throw new ApiError(
      502,
      "billing_unavailable",
      "The payment service could not be reached, so Pro was not cancelled. Try again in a moment.",
    );
  }
  await db
    .update(subscriptions)
    .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
    .where(eq(subscriptions.id, subscription.id));
}

/**
 * Cancels every running Pro subscription before an account is deleted, so nothing keeps
 * being charged for an account that no longer exists. Best effort: a payment service that
 * is unreachable must not trap someone on the site.
 */
export async function cancelForAccount(userId: string): Promise<void> {
  if (!isCheckoutOpen) return;
  const rows = await db
    .select({ id: subscriptions.id, reference: subscriptions.providerReference })
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        eq(subscriptions.plan, "pro"),
        inArray(subscriptions.status, ["active", "past_due"]),
        eq(subscriptions.cancelAtPeriodEnd, false),
      ),
    );
  for (const row of rows) {
    try {
      await cancelSubscription(row.reference, false);
      await db
        .update(subscriptions)
        .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
        .where(eq(subscriptions.id, row.id));
    } catch (error) {
      console.error(
        `[billing] account deletion could not cancel a subscription (${error instanceof BillingProviderError ? error.status : "unknown"})`,
      );
    }
  }
}

export interface PaymentRow {
  id: string;
  plan: PaidPlanId;
  amountInPaise: number;
  status: "captured" | "failed" | "refunded";
  method: string | null;
  paidAt: Date | null;
  createdAt: Date;
}

export async function listPayments(userId: string, limit = 50): Promise<PaymentRow[]> {
  return db
    .select({
      id: payments.id,
      plan: payments.plan,
      amountInPaise: payments.amountInPaise,
      status: payments.status,
      method: payments.method,
      paidAt: payments.paidAt,
      createdAt: payments.createdAt,
    })
    .from(payments)
    .where(eq(payments.userId, userId))
    .orderBy(desc(payments.createdAt))
    .limit(limit);
}

/* ------------------------------------------------------------------ Webhooks */

interface WebhookEvent {
  event?: string;
  payload?: {
    subscription?: { entity?: Record<string, unknown> };
    payment?: { entity?: Record<string, unknown> };
  };
}

const num = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;
const str = (value: unknown): string | null => (typeof value === "string" ? value : null);

const dateOf = (seconds: unknown): Date | null => {
  const value = num(seconds);
  return value ? new Date(value * 1000) : null;
};

/**
 * Applies one Razorpay webhook. The signature is checked over the raw body, repeats are
 * dropped on the event id, and every update is keyed by an id this server stored.
 */
export async function handleWebhook(rawBody: string, headers: Headers): Promise<void> {
  const secret = env.razorpay.webhookSecret;
  if (!isCheckoutOpen || !secret) {
    throw new ApiError(503, "webhook_closed", "Payments are not configured.");
  }
  if (!verifySignature(headers.get("x-razorpay-signature"), [rawBody], secret)) {
    // `signatureFor` joins with "|", so the raw body is passed as a single part.
    throw new ApiError(400, "invalid_signature", "Bad signature.");
  }
  await enforceWebhookRate(headers);

  const event = await parseEvent(rawBody);
  if (!event) throw new ApiError(400, "invalid_event", "The webhook body is not JSON.");
  const eventId = headers.get("x-razorpay-event-id");
  if (eventId) {
    const inserted = await db
      .insert(webhookEvents)
      .values({ eventId, eventType: event.event ?? "unknown" })
      .onConflictDoNothing()
      .returning({ id: webhookEvents.id });
    if (inserted.length === 0) return;
    try {
      await applyEvent(event);
    } catch (error) {
      // The mark is removed so Razorpay's retry can apply the event again.
      await db.delete(webhookEvents).where(eq(webhookEvents.id, inserted[0]!.id));
      throw error;
    }
    return;
  }
  await applyEvent(event);
}

async function parseEvent(rawBody: string): Promise<WebhookEvent | null> {
  try {
    const parsed: unknown = JSON.parse(rawBody);
    return parsed && typeof parsed === "object" ? (parsed as WebhookEvent) : null;
  } catch {
    return null;
  }
}

async function enforceWebhookRate(headers: Headers): Promise<void> {
  await enforceRateLimit(`webhook:${clientIp(headers)}`, { limit: 120, windowSeconds: 60 });
}

const byReference = (reference: string) =>
  and(eq(subscriptions.providerReference, reference), eq(subscriptions.provider, "razorpay"));

async function findSubscription(reference: string | null) {
  if (!reference) return null;
  const [row] = await db.select().from(subscriptions).where(byReference(reference));
  return row ?? null;
}

/** Puts the stored subscription in line with Razorpay, without moving it backwards. */
async function syncSubscription(
  reference: string | null,
  entity: Record<string, unknown> | undefined,
): Promise<typeof subscriptions.$inferSelect | null> {
  const row = await findSubscription(reference ?? str(entity?.id));
  if (!row || !entity) return row;
  const status = str(entity.status);
  const periodEnd = dateOf(entity.current_period_end);
  const cancel = typeof entity.cancel_at_period_end === "boolean" ? entity.cancel_at_period_end : null;
  const next: Partial<typeof subscriptions.$inferInsert> = {};
  if (status === "active" && row.status !== "active") next.status = "active";
  else if (status === "pending" && row.status === "active") next.status = "past_due";
  else if (status === "halted") next.status = "expired";
  else if (status === "cancelled" || status === "completed") next.status = "cancelled";
  // Period ends only move forward; events can arrive out of order.
  if (periodEnd && (!row.currentPeriodEnd || periodEnd > row.currentPeriodEnd)) {
    next.currentPeriodEnd = periodEnd;
  }
  if (cancel !== null && cancel !== row.cancelAtPeriodEnd) next.cancelAtPeriodEnd = cancel;
  if (Object.keys(next).length > 0) {
    await db
      .update(subscriptions)
      .set({ ...next, updatedAt: new Date() })
      .where(eq(subscriptions.id, row.id));
    return { ...row, ...next };
  }
  return row;
}

async function applyEvent(event: WebhookEvent): Promise<void> {
  const subscriptionEntity = event.payload?.subscription?.entity;
  const paymentEntity = event.payload?.payment?.entity;

  switch (event.event) {
    case "subscription.activated":
    case "subscription.charged":
    case "subscription.pending":
    case "subscription.halted":
    case "subscription.cancelled":
    case "subscription.completed":
    case "subscription.updated": {
      const row = await syncSubscription(str(subscriptionEntity?.id), subscriptionEntity);
      if (event.event === "subscription.charged" && paymentEntity && row) {
        await recordFromEntity(row, paymentEntity);
      }
      return;
    }
    case "payment.captured":
    case "payment.failed": {
      if (!paymentEntity) return;
      const reference = str(paymentEntity.subscription_id) ?? str(paymentEntity.order_id);
      const row = await findSubscription(reference);
      if (!row) return;
      if (event.event === "payment.captured") {
        const status = str(paymentEntity.status);
        if (status === "refunded" || status === "failed") return;
        await recordFromEntity(row, paymentEntity);
        if (row.plan === "lifetime" && row.status !== "active") {
          await db
            .update(subscriptions)
            .set({ status: "active", currentPeriodEnd: null, updatedAt: new Date() })
            .where(eq(subscriptions.id, row.id));
        }
      } else {
        await recordFromEntity(row, paymentEntity, "failed");
      }
      return;
    }
    default:
      // Unknown events are acknowledged so Razorpay does not retry them.
      return;
  }
}

async function recordFromEntity(
  row: typeof subscriptions.$inferSelect,
  entity: Record<string, unknown>,
  forceStatus?: "failed",
): Promise<void> {
  const paymentId = str(entity.id);
  const status = forceStatus ?? (str(entity.status) === "refunded" ? "refunded" : "captured");
  if (!paymentId || (status !== "failed" && str(entity.status) === "authorized")) return;
  await recordPayment({
    userId: row.userId,
    subscriptionId: row.id,
    plan: row.plan as PaidPlanId,
    paymentId,
    orderId: str(entity.order_id),
    amountInPaise: num(entity.amount) ?? 0,
    currency: str(entity.currency) ?? "INR",
    status,
    method: str(entity.method),
    paidAt: dateOf(entity.created_at),
  });
}
