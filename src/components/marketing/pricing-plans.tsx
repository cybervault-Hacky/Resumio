import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { formatInr, PLANS, type PlanId } from "@/config/plans";
import { isCheckoutOpen } from "@/lib/billing/config";
import { cn } from "@/lib/cn";
import { CREATE_RESUME_HREF } from "./links";
import { MagneticButton } from "./magnetic-button";

const { free, pro } = PLANS;

const COLUMNS: { id: PlanId; period: string; summary: string; features: string[]; action: string }[] = [
  {
    id: "free",
    period: "",
    summary: "Everything you need for a first resume.",
    features: [
      "1 saved resume",
      "2 templates",
      "Editor with live A4 preview",
      "PDF download",
      `${free.limits.aiRequestsPerMonth} AI requests a month`,
    ],
    action: "Start free",
  },
  {
    id: "pro",
    period: "per month",
    summary: "For an active job search.",
    features: [
      `Up to ${pro.limits.resumes} resumes`,
      "All templates",
      `${pro.limits.aiRequestsPerMonth} AI requests a month`,
      "AI rewriting of your own text",
      "ATS checker",
      "Cover letters",
      "Cancel any time",
    ],
    action: "Choose Pro",
  },
  {
    id: "lifetime",
    period: "one payment",
    summary: "Pro without the monthly bill.",
    features: ["Everything in Pro", "Pay once, no renewals", "Lifetime access to the Pro feature set"],
    action: "Choose Lifetime",
  },
];

export function PricingPlans() {
  return (
    <div>
      <div className="grid overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-3">
        {COLUMNS.map((column, i) => {
          const plan = PLANS[column.id];
          const isPaid = column.id !== "free";
          return (
            <div
              key={column.id}
              className={cn(
                "flex flex-col p-6 sm:p-8",
                i > 0 && "border-t border-line lg:border-t-0 lg:border-l",
              )}
            >
              <h2 className="text-lg font-semibold">{plan.name}</h2>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-bold tracking-[-0.03em]">{formatInr(plan.priceInPaise)}</span>
                <span className="text-muted">{column.period}</span>
              </p>
              <p className="mt-2 text-[0.9375rem] text-muted">{column.summary}</p>
              <ul className="my-6 flex flex-col gap-2.5 text-[0.9375rem]">
                {column.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4.5 shrink-0 text-success" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
              {isPaid && !isCheckoutOpen ? (
                <p className="mt-auto flex h-11 items-center text-[0.9375rem] font-medium text-muted">
                  Not on sale yet
                </p>
              ) : (
                <MagneticButton className="mt-auto">
                  <ButtonLink
                    className="w-full"
                    variant={column.id === "pro" ? "primary" : "secondary"}
                    href={isPaid ? `/signup?next=/dashboard/billing?plan=${column.id}` : CREATE_RESUME_HREF}
                  >
                    {column.action}
                  </ButtonLink>
                </MagneticButton>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-muted">
        {isCheckoutOpen
          ? "Prices are in Indian rupees. Payments are processed by Razorpay."
          : "Prices are in Indian rupees. Pro and Lifetime are not on sale yet. The Free plan is open now."}
      </p>
    </div>
  );
}
