/**
 * Plan rules shared by the pricing UI and the server.
 * The server is the only place that decides what a user may do (see lib/entitlements.ts).
 */
export const PLAN_IDS = ["free", "pro", "lifetime"] as const;
export type PlanId = (typeof PLAN_IDS)[number];
export type PaidPlanId = Exclude<PlanId, "free">;

export interface PlanLimits {
  /** Number of saved resumes. */
  resumes: number;
  /** Number of saved cover letters. */
  coverLetters: number;
  /** Successful AI requests per calendar month (UTC). */
  aiRequestsPerMonth: number;
  proTemplates: boolean;
  aiImprove: boolean;
  atsChecker: boolean;
}

/** High enough for any real job search; stops a single account filling the database. */
const PAID_LIMITS: PlanLimits = {
  resumes: 50,
  coverLetters: 100,
  aiRequestsPerMonth: 150,
  proTemplates: true,
  aiImprove: true,
  atsChecker: true,
};

export const PLANS = {
  free: {
    name: "Free",
    priceInPaise: 0,
    limits: {
      resumes: 1,
      coverLetters: 0,
      aiRequestsPerMonth: 10,
      proTemplates: false,
      aiImprove: false,
      atsChecker: false,
    },
  },
  pro: { name: "Pro", priceInPaise: 9_900, limits: PAID_LIMITS },
  lifetime: { name: "Lifetime", priceInPaise: 29_900, limits: PAID_LIMITS },
} as const satisfies Record<PlanId, { name: string; priceInPaise: number; limits: PlanLimits }>;

export function formatInr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}
