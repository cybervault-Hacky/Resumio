import Link from "next/link";
import { PageSvg } from "@/components/resume/page-svg";
import { templateName } from "@/config/templates";
import { timeAgo } from "@/lib/format-date";
import { layoutResume } from "@/lib/resume/layout";
import type { StoredResume } from "@/lib/resume/repository";
import { ResumeActions } from "./resume-actions";

export function ResumeCard({ resume }: { resume: StoredResume }) {
  const { document } = resume;
  const { pages } = layoutResume(document);
  return (
    <li className="flex flex-col rounded-xl border border-line bg-surface">
      <Link
        href={`/editor/${resume.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="block overflow-hidden rounded-t-xl bg-desk px-6 pt-6"
      >
        <div className="aspect-[4/3.4] overflow-hidden shadow-paper">
          <PageSvg page={pages[0]!} />
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-3 border-t border-line p-4">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">
            <Link href={`/editor/${resume.id}`} className="hover:text-primary">
              {document.title}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-sm text-muted">
            {templateName(document.templateId)}
            {pages.length > 1 && `, ${pages.length} pages`}
          </p>
          <p className="text-sm text-muted">
            Edited{" "}
            <time dateTime={resume.updatedAt.toISOString()} suppressHydrationWarning>
              {timeAgo(resume.updatedAt)}
            </time>
          </p>
        </div>
        <div className="mt-auto">
          <ResumeActions id={resume.id} title={document.title} />
        </div>
      </div>
    </li>
  );
}

export function ResumeGrid({ resumes }: { resumes: StoredResume[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {resumes.map((resume) => (
        <ResumeCard key={resume.id} resume={resume} />
      ))}
    </ul>
  );
}
