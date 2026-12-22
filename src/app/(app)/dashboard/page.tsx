import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ResumeGrid } from "@/components/dashboard/resume-card";
import { ButtonLink } from "@/components/ui/button";
import { getAllowance } from "@/lib/ai/usage";
import { getEntitlements } from "@/lib/entitlements";
import { formatDate } from "@/lib/format-date";
import { countResumes, listResumes } from "@/lib/resume/repository";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

const RECENT = 3;

export default async function DashboardPage() {
  const user = await requireUser();
  const [entitlements, total, recent] = await Promise.all([
    getEntitlements(user.id),
    countResumes(user.id),
    listResumes(user.id, RECENT),
  ]);
  const allowance = await getAllowance(user.id, entitlements);
  const firstName = user.name.split(" ")[0];
  const canCreate = total < entitlements.limits.resumes;
  const createButton = (
    <ButtonLink href="/dashboard/resumes/new">
      <Plus className="size-5" aria-hidden="true" />
      Create Resume
    </ButtonLink>
  );

  return (
    <>
      <PageHeader
        title={total === 0 ? `Welcome, ${firstName}` : `Welcome back, ${firstName}`}
        action={total > 0 && canCreate ? createButton : undefined}
      />

      <dl className="mb-10 grid overflow-hidden rounded-xl border border-line bg-surface sm:grid-cols-3">
        <div className="p-5">
          <dt className="text-sm text-muted">Saved resumes</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-[-0.02em]">
            {total}{" "}
            <span className="text-base font-normal tracking-normal text-muted">
              of {entitlements.limits.resumes}
            </span>
          </dd>
        </div>
        <div className="border-t border-line p-5 sm:border-t-0 sm:border-l">
          <dt className="text-sm text-muted">AI requests left this month</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-[-0.02em]">
            {allowance.remaining}{" "}
            <span className="text-base font-normal tracking-normal text-muted">of {allowance.limit}</span>
          </dd>
        </div>
        <div className="border-t border-line p-5 sm:border-t-0 sm:border-l">
          <dt className="text-sm text-muted">Plan</dt>
          <dd className="mt-1 flex items-baseline justify-between gap-3 text-2xl font-semibold tracking-[-0.02em]">
            {entitlements.planName}
            <Link
              href="/dashboard/billing"
              className="text-sm font-medium tracking-normal text-primary hover:underline"
            >
              {entitlements.plan === "free" ? "See upgrades" : "Manage"}
            </Link>
          </dd>
          {entitlements.plan === "pro" && entitlements.subscription?.currentPeriodEnd && (
            <dd className="mt-1 text-sm text-muted">
              {entitlements.subscription.cancelAtPeriodEnd ? "Ends" : "Renews"} on{" "}
              {formatDate(entitlements.subscription.currentPeriodEnd)}
            </dd>
          )}
        </div>
      </dl>

      {recent.length === 0 ? (
        <EmptyState title="Create your first resume" action={createButton}>
          Choose a template and fill in short forms. Rough notes are fine: you can ask AI to help with the
          wording afterwards.
        </EmptyState>
      ) : (
        <section>
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-semibold">Recent resumes</h2>
            {total > recent.length && (
              <Link href="/dashboard/resumes" className="text-sm font-medium text-primary hover:underline">
                See all {total}
              </Link>
            )}
          </div>
          <ResumeGrid resumes={recent} />
        </section>
      )}
    </>
  );
}
