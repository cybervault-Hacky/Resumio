import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { ResumeActions } from "@/components/dashboard/resume-actions";
import { MissingCharacters } from "@/components/resume/missing-characters";
import { PageSvg } from "@/components/resume/page-svg";
import { templateName } from "@/config/templates";
import { isUuid } from "@/lib/api";
import { formatDate } from "@/lib/format-date";
import { layoutResume } from "@/lib/resume/layout";
import { getResume } from "@/lib/resume/repository";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Resume preview" };

export default async function ResumePreviewPage({ params }: PageProps<"/dashboard/resumes/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/resumes/${id}`);
  const resume = isUuid(id) ? await getResume(user.id, id) : null;
  if (!resume) notFound();
  const { document } = resume;
  const { pages, missingCharacters } = layoutResume(document);

  return (
    <>
      <PageHeader
        title={document.title}
        action={
          <div className="w-full shrink-0 sm:w-64">
            <ResumeActions id={resume.id} title={document.title} />
          </div>
        }
      >
        {templateName(document.templateId)}, {pages.length === 1 ? "1 page" : `${pages.length} pages`}. Edited{" "}
        {formatDate(resume.updatedAt)}.
      </PageHeader>
      <div className="flex flex-col gap-6 rounded-xl bg-desk p-3 sm:p-8">
        <MissingCharacters characters={missingCharacters} />
        {pages.map((page, i) => (
          <div key={i} className="mx-auto w-full max-w-[50rem] shadow-paper">
            <PageSvg page={page} label={`Page ${i + 1} of ${pages.length}`} />
          </div>
        ))}
      </div>
    </>
  );
}
