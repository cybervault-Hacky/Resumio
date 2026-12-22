import type { Metadata } from "next";
import { Check } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { CancelButton } from "@/components/billing/cancel-button";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { Notice } from "@/components/ui/notice";
import { formatInr, PLANS, type PlanId } from "@/config/plans";
import { isCheckoutOpen } from "@/lib/billing/config";
import { listPayments } from "@/lib/billing/service";
import { getEntitlements } from "@/lib/entitlements";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/cn";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Billing" };

function featuresOf(id: PlanId): string[] {
  const { limits } = PLANS[id];
  const items = [
    `${limits.resumes} saved ${limits.resumes === 1 ? "resume" : "resumes"}`,
    `${limits.aiRequestsPerMonth} AI requests a month`,
  ];
  if (limits.proTemplates) items.push("All templates", "AI rewriting", "ATS checker", "Cover letters");
  else items.push("2 templates", "PDF download");
  return items;
}

const PERIOD: Record<PlanId, string> = { free: "", pro: "per month", lifetime: "one payment" };

const STATUS: Record<string, string> = { captured: "Paid", failed: "Failed", refunded: "Refunded" };

export default async function BillingPage({ searchParams }: PageProps<"/dashboard/billing">) {
  const user = await requireUser("/dashboard/billing");
  const [entitlements, payments, { plan: requested }] = await Promise.all([
    getEntitlements(user.id),
    listPayments(user.id),
    searchParams,
  ]);
  const selected = requested === "pro" || requested === "lifetime" ? requested : null;
  const { plan, subscription } = entitlements;
  const renews = plan === "pro" && subscription?.currentPeriodEnd && !subscription.cancelAtPeriodEnd;
  const ends = plan === "pro" && subscription?.currentPeriodEnd;

  return (
    <>
      <PageHeader title="Billing">
        Your plan, what it includes, and everything you have paid so far.
      </PageHeader>

      <section className="mb-8 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div>
            <h2 className="font-semibold">{entitlements.planName}</h2>
            <p className="mt-1 text-sm text-muted">
              {plan === "free" && "One resume, two templates and PDF downloads cost nothing."}
              {plan === "pro" && ends && (
                <>
                  {subscription?.cancelAtPeriodEnd ? "Cancels" : "Renews"} on{" "}
                  <time dateTime={ends.toISOString()} suppressHydrationWarning>
                    {formatDate(ends)}
                  </time>
                  {subscription?.cancelAtPeriodEnd
                    ? ". You keep Pro until then and are not charged again."
                    : ". Cancel any time."}
                </>
              )}
              {plan === "lifetime" && (
                <>
                  Paid once on{" "}
                  <time
                    dateTime={(subscription?.createdAt ?? new Date()).toISOString()}
                    suppressHydrationWarning
                  >
                    {formatDate(subscription?.createdAt ?? new Date())}
                  </time>
                  . No renewals.
                </>
              )}
            </p>
          </div>
          {renews && isCheckoutOpen && subscription && (
            <CancelButton until={formatDate(subscription.currentPeriodEnd!)} />
          )}
        </div>
      </section>

      {!isCheckoutOpen && (
        <Notice className="mb-6">
          Checkout is not open on this site yet. Everything on the Free plan works in the meantime.
        </Notice>
      )}

      <section className="mb-10">
        <h2 className="mb-4 text-lg font-semibold">Plans</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {(["free", "pro", "lifetime"] as const).map((id) => {
            const isCurrent = plan === id;
            const price = PLANS[id].priceInPaise;
            return (
              <div
                key={id}
                className={cn(
                  "flex flex-col rounded-xl border bg-surface p-5",
                  selected === id ? "border-primary ring-1 ring-primary" : "border-line",
                )}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-semibold">{PLANS[id].name}</h3>
                  {isCurrent && (
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary">
                      Current plan
                    </span>
                  )}
                </div>
                <p className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tracking-[-0.03em]">{formatInr(price)}</span>
                  <span className="text-sm text-muted">{PERIOD[id]}</span>
                </p>
                <ul className="mt-4 flex flex-col gap-2 text-[0.9375rem]">
                  {featuresOf(id).map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4.5 shrink-0 text-success" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-5">
                  {isCurrent ? null : id === "free" ? (
                    <p className="text-sm text-muted">Cancelling Pro returns you here.</p>
                  ) : !isCheckoutOpen ? (
                    <p className="text-sm font-medium text-muted">Not on sale yet</p>
                  ) : (
                    <CheckoutButton plan={id} name={user.name} email={user.email} className="w-full">
                      {id === "pro" ? "Choose Pro" : "Choose Lifetime"}
                    </CheckoutButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">Payment history</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-muted">Nothing paid yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <time
                        dateTime={(payment.paidAt ?? payment.createdAt).toISOString()}
                        suppressHydrationWarning
                      >
                        {formatDate(payment.paidAt ?? payment.createdAt)}
                      </time>
                    </td>
                    <td className="px-4 py-3">{PLANS[payment.plan].name}</td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                      {formatInr(payment.amountInPaise)}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-3",
                        payment.status === "failed" && "text-danger",
                        payment.status === "refunded" && "text-muted",
                      )}
                    >
                      {STATUS[payment.status]}
                    </td>
                    <td className="px-4 py-3 uppercase text-muted">{payment.method ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
