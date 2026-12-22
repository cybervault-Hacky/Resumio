import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { UpgradePanel } from "@/components/dashboard/upgrade-panel";
import { EmptyState } from "@/components/dashboard/empty-state";
import { NewLetterForm } from "@/components/cover-letter/new-letter-form";
import { ButtonLink } from "@/components/ui/button";
import { TEMPLATES } from "@/config/templates";
import { getEntitlements } from "@/lib/entitlements";
import { listResumeTitles } from "@/lib/resume/repository";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New cover letter" };

export default async function NewLetterPage() {
  const user = await requireUser("/dashboard/cover-letters/new");
  const [entitlements, resumes] = await Promise.all([getEntitlements(user.id), listResumeTitles(user.id)]);

  if (entitlements.limits.coverLetters === 0) {
    return (
      <>
        <PageHeader title="New cover letter" />
        <UpgradePanel
          title="Cover letters are part of Pro and Lifetime"
          points={[
            "A draft written from your resume and the job advert",
            "Choose which experience the letter draws on",
            "The same letterhead as your resume",
            "Editable, saved with your account and downloadable as PDF",
          ]}
        >
          Create a letter for each application, then edit every word before you send it.
        </UpgradePanel>
      </>
    );
  }

  if (resumes.length === 0) {
    return (
      <>
        <PageHeader title="New cover letter" />
        <EmptyState
          title="Create a resume first"
          action={<ButtonLink href="/dashboard/resumes/new">Create Resume</ButtonLink>}
        >
          A cover letter is written from a resume: the letterhead and the experience come from it.
        </EmptyState>
      </>
    );
  }

  const allowPro = entitlements.limits.proTemplates;
  return (
    <>
      <PageHeader title="New cover letter" />
      <NewLetterForm
        resumes={resumes.map(({ id, title }) => ({ id, title }))}
        allowPro={allowPro}
        initialTemplate={
          resumes[0]!.templateId && TEMPLATES.some((template) => template.id === resumes[0]!.templateId)
            ? resumes[0]!.templateId
            : TEMPLATES[0]!.id
        }
      />
    </>
  );
}
