import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ResumeGrid } from "@/components/dashboard/resume-card";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { getEntitlements } from "@/lib/entitlements";
import { listResumes } from "@/lib/resume/repository";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Resumes" };

export default async function ResumesPage() {
  const user = await requireUser("/dashboard/resumes");
  const [entitlements, resumes] = await Promise.all([getEntitlements(user.id), listResumes(user.id)]);
  const { resumes: limit } = entitlements.limits;
  const isFull = resumes.length >= limit;
  const createButton = (
    <ButtonLink href="/dashboard/resumes/new">
      <Plus className="size-5" aria-hidden="true" />
      Create Resume
    </ButtonLink>
  );

  return (
    <>
      <PageHeader title="Resumes" action={!isFull && resumes.length > 0 ? createButton : undefined} />
      {isFull && (
        <Notice className="mb-6">
          {entitlements.plan === "free" ? (
            <>
              The Free plan includes {limit} saved resume.{" "}
              <Link
                href="/dashboard/billing"
                className="font-medium text-primary underline underline-offset-2"
              >
                See upgrades
              </Link>{" "}
              to keep a version for each application.
            </>
          ) : (
            <>You have reached the limit of {limit} resumes. Delete one to add another.</>
          )}
        </Notice>
      )}
      {resumes.length === 0 ? (
        <EmptyState title="No resumes yet" action={createButton}>
          Your resumes are listed here once you create one.
        </EmptyState>
      ) : (
        <ResumeGrid resumes={resumes} />
      )}
    </>
  );
}
