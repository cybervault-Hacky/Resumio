import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { NewResumeForm } from "@/components/dashboard/new-resume-form";
import { PageSvg } from "@/components/resume/page-svg";
import { ButtonLink } from "@/components/ui/button";
import { TEMPLATES } from "@/config/templates";
import { getEntitlements } from "@/lib/entitlements";
import { layoutResume } from "@/lib/resume/layout";
import { countResumes } from "@/lib/resume/repository";
import { SAMPLE_RESUME } from "@/lib/resume/sample";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New resume" };

export default async function NewResumePage({ searchParams }: PageProps<"/dashboard/resumes/new">) {
  const { template: requested } = await searchParams;
  const returnTo =
    typeof requested === "string"
      ? `/dashboard/resumes/new?template=${encodeURIComponent(requested)}`
      : "/dashboard/resumes/new";
  const user = await requireUser(returnTo);
  const [entitlements, total] = await Promise.all([getEntitlements(user.id), countResumes(user.id)]);

  if (total >= entitlements.limits.resumes) {
    return (
      <>
        <PageHeader title="New resume" />
        <EmptyState
          title={`Your plan includes ${entitlements.limits.resumes} saved ${entitlements.limits.resumes === 1 ? "resume" : "resumes"}`}
          action={
            <div className="flex flex-wrap gap-3">
              {entitlements.plan === "free" && (
                <ButtonLink href="/dashboard/billing">See upgrades</ButtonLink>
              )}
              <ButtonLink href="/dashboard/resumes" variant="secondary">
                Go to your resumes
              </ButtonLink>
            </div>
          }
        >
          {entitlements.plan === "free"
            ? "You can keep editing the one you have, or upgrade to save a version for each application."
            : "Delete a resume you no longer need to make room for a new one."}
        </EmptyState>
      </>
    );
  }

  const templates = TEMPLATES.map((template) => ({
    ...template,
    locked: template.tier === "pro" && !entitlements.limits.proTemplates,
    preview: <PageSvg page={layoutResume({ ...SAMPLE_RESUME, templateId: template.id }).pages[0]!} />,
  }));
  const initial =
    templates.find((template) => template.id === requested && !template.locked)?.id ?? templates[0]!.id;

  return (
    <>
      <PageHeader title="New resume" />
      <NewResumeForm templates={templates} initial={initial} />
    </>
  );
}
