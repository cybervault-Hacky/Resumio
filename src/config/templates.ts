import type { TemplateId } from "@/lib/resume/schema";

export interface TemplateInfo {
  id: TemplateId;
  name: string;
  tier: "free" | "pro";
  description: string;
  bestFor: string;
}

/** Copy for the public pages and the editor. Access is decided by the templates table. */
export const TEMPLATES: TemplateInfo[] = [
  {
    id: "professional-ats",
    name: "Professional ATS",
    tier: "free",
    description:
      "One column, standard headings and dates on the right. The safest choice when you apply through an online portal.",
    bestFor: "Campus placements, IT services and any large employer",
  },
  {
    id: "modern-minimal",
    name: "Modern Minimal",
    tier: "free",
    description:
      "Dates sit in their own column, so a recruiter can follow your timeline at a glance. A touch of colour and plenty of space.",
    bestFor: "Startups, product, design and marketing roles",
  },
  {
    id: "executive",
    name: "Executive Professional",
    tier: "pro",
    description:
      "A serif typeface, a centred letterhead and the employer first. Formal without looking dated.",
    bestFor: "Senior roles, consulting, finance, law and academia",
  },
];

export function templateName(id: TemplateId): string {
  return TEMPLATES.find((template) => template.id === id)?.name ?? id;
}
