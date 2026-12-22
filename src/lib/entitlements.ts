import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { PLANS, type PlanId, type PlanLimits } from "@/config/plans";
import { db, type Queryable } from "@/db";
import { subscriptions, templates } from "@/db/schema";
import { ApiError } from "@/lib/api-error";
import type { TemplateId } from "@/lib/resume/schema";

type Subscription = typeof subscriptions.$inferSelect;

/** Time for a renewal to arrive before access stops. */
const RENEWAL_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

export interface Entitlements {
  plan: PlanId;
  planName: string;
  limits: PlanLimits;
  /** The purchase that gives access, or null on the Free plan. */
  subscription: Subscription | null;
}

/** Decides whether a stored purchase gives access right now. */
export function grantsAccess(
  subscription: Pick<Subscription, "plan" | "status" | "currentPeriodEnd" | "cancelAtPeriodEnd">,
  now = new Date(),
): boolean {
  if (subscription.plan === "lifetime") return subscription.status === "active";
  const { status, currentPeriodEnd, cancelAtPeriodEnd } = subscription;
  if (!currentPeriodEnd || status === "pending" || status === "expired") return false;
  const renews = status === "active" && !cancelAtPeriodEnd;
  return currentPeriodEnd.getTime() + (renews ? RENEWAL_GRACE_MS : 0) > now.getTime();
}

/** The only place that decides what a user's plan is. Everything else asks this. */
export async function getEntitlements(userId: string, source: Queryable = db): Promise<Entitlements> {
  const rows = await source
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, userId),
        inArray(subscriptions.status, ["active", "past_due", "cancelled"]),
      ),
    )
    .orderBy(desc(subscriptions.currentPeriodEnd));
  const current = rows.filter((row) => grantsAccess(row));
  const subscription = current.find((row) => row.plan === "lifetime") ?? current[0] ?? null;
  const plan: PlanId = subscription?.plan ?? "free";
  return { plan, planName: PLANS[plan].name, limits: PLANS[plan].limits, subscription };
}

export function upgradeRequired(message: string): ApiError {
  return new ApiError(403, "upgrade_required", message);
}

export async function assertTemplateAccess(
  entitlements: Entitlements,
  templateId: TemplateId,
  source: Queryable = db,
): Promise<void> {
  const [template] = await source
    .select({ name: templates.name, tier: templates.tier, isActive: templates.isActive })
    .from(templates)
    .where(eq(templates.id, templateId));
  if (!template?.isActive) throw new ApiError(400, "invalid_input", "This template is not available.");
  if (template.tier === "pro" && !entitlements.limits.proTemplates) {
    throw upgradeRequired(`The ${template.name} template is part of Pro and Lifetime.`);
  }
}
