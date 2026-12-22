import type { Metadata } from "next";
import { FinalCta } from "@/components/marketing/final-cta";
import { PageIntro } from "@/components/marketing/section";
import { PageSvg } from "@/components/resume/page-svg";
import { ButtonLink } from "@/components/ui/button";
import { TEMPLATES } from "@/config/templates";
import { cn } from "@/lib/cn";
import { layoutResume } from "@/lib/resume/layout";
import { SAMPLE_RESUME } from "@/lib/resume/sample";

export const metadata: Metadata = {
  title: "Resume templates",
  description:
    "Three A4 resume templates that read well to people and to applicant tracking systems: Professional ATS, Modern Minimal and Executive Professional.",
  alternates: { canonical: "/templates" },
};

export default function TemplatesPage() {
  return (
    <>
      <PageIntro title="Templates that stay readable">
        Every template has one reading order, standard headings and real text. Start with any of them and
        switch later without retyping anything.
      </PageIntro>

      <div className="mx-auto max-w-6xl divide-y divide-line px-4 sm:px-6">
        {TEMPLATES.map((template, i) => (
          <article
            key={template.id}
            id={template.id}
            className="grid scroll-mt-20 items-center gap-8 py-14 sm:py-20 lg:grid-cols-12 lg:gap-12"
          >
            <div className={cn("lg:col-span-5", i % 2 === 1 && "lg:order-2 lg:col-start-8")}>
              <h2 className="text-3xl font-bold tracking-[-0.025em]">{template.name}</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted">{template.description}</p>
              <dl className="mt-6 grid gap-4 border-t border-line pt-5 text-[0.9375rem]">
                <div>
                  <dt className="text-muted">Suits</dt>
                  <dd className="mt-0.5 font-medium">{template.bestFor}</dd>
                </div>
                <div>
                  <dt className="text-muted">Included in</dt>
                  <dd className="mt-0.5 font-medium">
                    {template.tier === "free" ? "Every plan, including Free" : "Pro and Lifetime"}
                  </dd>
                </div>
              </dl>
              <ButtonLink
                href={`/signup?next=${encodeURIComponent(`/dashboard/resumes/new?template=${template.id}`)}`}
                className="mt-7 w-full sm:w-auto"
              >
                Use this template
              </ButtonLink>
            </div>
            <div
              className={cn("shadow-paper lg:col-span-6", i % 2 === 0 ? "lg:col-start-7" : "lg:col-start-1")}
            >
              <PageSvg
                page={layoutResume({ ...SAMPLE_RESUME, templateId: template.id }).pages[0]!}
                label={`Example resume in the ${template.name} template`}
              />
            </div>
          </article>
        ))}
      </div>
      <FinalCta />
    </>
  );
}
