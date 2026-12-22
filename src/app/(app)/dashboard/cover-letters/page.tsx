import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { UpgradePanel } from "@/components/dashboard/upgrade-panel";
import { EmptyState } from "@/components/dashboard/empty-state";
import { LetterGrid } from "@/components/cover-letter/letter-card";
import { ButtonLink } from "@/components/ui/button";
import { getEntitlements } from "@/lib/entitlements";
import { listCoverLetters } from "@/lib/cover-letter/repository";
import { listResumeTitles } from "@/lib/resume/repository";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Cover letters" };

export default async function CoverLettersPage() {
  const user = await requireUser("/dashboard/cover-letters");
  const [entitlements, letters, resumes] = await Promise.all([
    getEntitlements(user.id),
    listCoverLetters(user.id),
    listResumeTitles(user.id),
  ]);
  const { coverLetters: limit } = entitlements.limits;
  const isFull = letters.length >= limit;
  const createButton = (
    <ButtonLink href="/dashboard/cover-letters/new">
      <Plus className="size-5" aria-hidden="true" />
      New cover letter
    </ButtonLink>
  );

  return (
    <>
      <PageHeader title="Cover letters">
        A letter for one job, written from your resume and the advert, with the same letterhead.
      </PageHeader>
      {limit === 0 ? (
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
      ) : resumes.length === 0 ? (
        <EmptyState
          title="Create a resume first"
          action={<ButtonLink href="/dashboard/resumes/new">Create Resume</ButtonLink>}
        >
          A cover letter is written from a resume: the letterhead and the experience come from it.
        </EmptyState>
      ) : (
        <>
          {isFull && (
            <p className="mb-6 text-sm text-muted">
              You have reached the limit of {limit} cover letters. Delete one to add another.
            </p>
          )}
          {letters.length === 0 ? (
            <EmptyState title="No cover letters yet" action={!isFull && createButton}>
              Write a letter for the job you are applying to. The draft comes from your resume, and you edit
              every word.
            </EmptyState>
          ) : (
            <>
              {!isFull && <div className="mb-6">{createButton}</div>}
              <LetterGrid letters={letters} />
            </>
          )}
        </>
      )}
    </>
  );
}
