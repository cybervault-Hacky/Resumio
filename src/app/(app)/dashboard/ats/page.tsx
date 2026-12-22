import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { AtsChecker } from "@/components/ats/ats-checker";
import { EmptyState } from "@/components/dashboard/empty-state";
import { UpgradePanel } from "@/components/dashboard/upgrade-panel";
import { ButtonLink } from "@/components/ui/button";
import { getEntitlements } from "@/lib/entitlements";
import { listResumeTitles } from "@/lib/resume/repository";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "ATS check" };

export default async function AtsPage({ searchParams }: PageProps<"/dashboard/ats">) {
  const user = await requireUser("/dashboard/ats");
  const [entitlements, resumes, { resume }] = await Promise.all([
    getEntitlements(user.id),
    listResumeTitles(user.id),
    searchParams,
  ]);

  return (
    <>
      <PageHeader title="ATS check">
        Many employers use an applicant tracking system (ATS) to read and sort resumes. See how yours compares
        with a job before you apply.
      </PageHeader>
      {!entitlements.limits.atsChecker ? (
        <UpgradePanel
          title="Part of Pro and Lifetime"
          points={[
            "Keywords from the job description that your resume has or misses",
            "Missing sections, contact details and dates",
            "Formatting that software may misread",
            "What to change first, and what it adds to your estimated score",
          ]}
        >
          Paste a job description and get a list of specific changes for your resume.
        </UpgradePanel>
      ) : resumes.length === 0 ? (
        <EmptyState
          title="Create a resume first"
          action={<ButtonLink href="/dashboard/resumes/new">Create Resume</ButtonLink>}
        >
          The check needs a resume to compare with the job.
        </EmptyState>
      ) : (
        <AtsChecker
          resumes={resumes}
          initialId={resumes.find(({ id }) => id === resume)?.id ?? resumes[0]!.id}
        />
      )}
    </>
  );
}
