import Link from "next/link";
import { PageSvg } from "@/components/resume/page-svg";
import { TEMPLATES } from "@/config/templates";
import { layoutResume } from "@/lib/resume/layout";
import { SAMPLE_RESUME } from "@/lib/resume/sample";

export function TemplateShowcase() {
  return (
    <ul className="grid gap-10 sm:grid-cols-3 sm:gap-6 lg:gap-8">
      {TEMPLATES.map((template) => (
        <li key={template.id}>
          <Link href={`/templates#${template.id}`} className="group block rounded-lg">
            <div className="overflow-hidden bg-white shadow-paper transition-shadow group-hover:shadow-raised">
              <PageSvg
                page={layoutResume({ ...SAMPLE_RESUME, templateId: template.id }).pages[0]!}
                label={`Example resume in the ${template.name} template`}
              />
            </div>
            <span className="mt-4 flex items-baseline justify-between gap-3">
              <span className="font-semibold group-hover:text-primary">{template.name}</span>
              <span className="text-sm text-muted">{template.tier === "free" ? "Free" : "Pro"}</span>
            </span>
            <span className="mt-1 block text-[0.9375rem] leading-relaxed text-muted">{template.bestFor}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
