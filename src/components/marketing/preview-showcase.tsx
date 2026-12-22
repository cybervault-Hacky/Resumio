import { PageSvg } from "@/components/resume/page-svg";
import { layoutResume } from "@/lib/resume/layout";
import { SAMPLE_RESUME } from "@/lib/resume/sample";
import { findSection } from "@/lib/resume/schema";
import { LiveDemo } from "./live-demo";
import { SectionHeading } from "./section";

export function PreviewShowcase() {
  const personal = findSection(SAMPLE_RESUME, "personal")!.content;
  const latestJob = findSection(SAMPLE_RESUME, "experience")!.content.items[0]!;
  return (
    <section className="bg-desk">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <SectionHeading title="The page updates as you type" className="mb-10">
          Change the details below to try it. The preview and the PDF are made from the same layout, so
          what you see is what you download.
        </SectionHeading>
        <LiveDemo
          initial={{
            fullName: personal.fullName,
            headline: personal.headline,
            description: latestJob.description,
            templateId: SAMPLE_RESUME.templateId,
          }}
        >
          <PageSvg page={layoutResume(SAMPLE_RESUME).pages[0]!} label="Example resume" />
        </LiveDemo>
      </div>
    </section>
  );
}
