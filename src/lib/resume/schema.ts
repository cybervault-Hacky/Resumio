import { z } from "zod";

export const TEMPLATE_IDS = ["professional-ats", "modern-minimal", "executive"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const DENSITIES = ["compact", "standard", "relaxed"] as const;
export type Density = (typeof DENSITIES)[number];

export const SECTION_TYPES = [
  "personal",
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "certifications",
  "languages",
  "awards",
  "custom",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const MAX_ITEMS = 30;
export const MAX_CUSTOM_SECTIONS = 6;

/** Removes characters PostgreSQL and PDF cannot hold. Tabs and line breaks stay. */
function clean(value: string): string {
  return (
    value
      .replace(/\r\n?/g, "\n")
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f\ufffe\uffff]/g, "")
      .toWellFormed()
  );
}

export const text = (max: number) =>
  z.string().max(max, `Keep this under ${max.toLocaleString("en-IN")} characters.`).transform(clean);

const id = z.uuid("An entry has an invalid id.");

export const personalSchema = z.object({
  fullName: text(100),
  headline: text(120),
  email: text(254),
  phone: text(40),
  location: text(120),
  website: text(300),
  linkedin: text(300),
  github: text(300),
});

const itemSchemas = {
  experience: z.object({
    id,
    role: text(150),
    company: text(150),
    location: text(120),
    startDate: text(30),
    endDate: text(30),
    isCurrent: z.boolean(),
    description: text(5000),
  }),
  education: z.object({
    id,
    degree: text(150),
    institution: text(150),
    location: text(120),
    startDate: text(30),
    endDate: text(30),
    score: text(60),
    description: text(2000),
  }),
  skills: z.object({ id, name: text(60), skills: text(800) }),
  projects: z.object({
    id,
    name: text(150),
    technologies: text(200),
    link: text(300),
    startDate: text(30),
    endDate: text(30),
    description: text(3000),
  }),
  certifications: z.object({
    id,
    name: text(200),
    issuer: text(150),
    date: text(30),
    link: text(300),
  }),
  languages: z.object({ id, name: text(60), level: text(60) }),
  awards: z.object({
    id,
    title: text(200),
    issuer: text(150),
    date: text(30),
    description: text(1000),
  }),
  custom: z.object({
    id,
    title: text(200),
    subtitle: text(200),
    date: text(60),
    description: text(3000),
  }),
} as const;

export type ListSectionType = keyof typeof itemSchemas;
export type ItemOf<T extends ListSectionType> = z.output<(typeof itemSchemas)[T]>;

const base = { id, title: text(60), isVisible: z.boolean() };

const list = <T extends ListSectionType>(type: T) =>
  z.object({
    ...base,
    type: z.literal(type),
    content: z.object({
      items: z
        .array(itemSchemas[type])
        .max(MAX_ITEMS, `A section can hold up to ${MAX_ITEMS} entries.`),
    }),
  });

export const sectionSchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("personal"), content: personalSchema }),
  z.object({ ...base, type: z.literal("summary"), content: z.object({ text: text(2500) }) }),
  list("experience"),
  list("education"),
  list("skills"),
  list("projects"),
  list("certifications"),
  list("languages"),
  list("awards"),
  list("custom"),
]);

export type Section = z.output<typeof sectionSchema>;
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;
export type Personal = z.output<typeof personalSchema>;

export const resumeDocumentSchema = z
  .object({
    title: text(100).refine((value) => value.trim().length > 0, "Give this resume a name."),
    templateId: z.enum(TEMPLATE_IDS, "Choose one of the available templates."),
    density: z.enum(DENSITIES, "Choose one of the spacing options."),
    sections: z.array(sectionSchema).min(1).max(SECTION_TYPES.length + MAX_CUSTOM_SECTIONS),
  })
  .superRefine(({ sections }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message, path: ["sections"] });

    if (sections[0]?.type !== "personal") fail("Personal information must come first.");
    if (new Set(sections.map((section) => section.id)).size !== sections.length) {
      fail("Two sections share the same id.");
    }
    const counts = new Map<SectionType, number>();
    for (const section of sections) {
      counts.set(section.type, (counts.get(section.type) ?? 0) + 1);
      if ("items" in section.content) {
        const ids = section.content.items.map((item) => item.id);
        if (new Set(ids).size !== ids.length) fail("Two entries share the same id.");
      }
    }
    for (const [type, count] of counts) {
      if (type === "custom" ? count > MAX_CUSTOM_SECTIONS : count > 1) {
        fail(
          type === "custom"
            ? `A resume can have up to ${MAX_CUSTOM_SECTIONS} custom sections.`
            : "Each standard section can be used once.",
        );
      }
    }
  });

export type ResumeDocument = z.output<typeof resumeDocumentSchema>;

export function findSection<T extends SectionType>(
  document: Pick<ResumeDocument, "sections">,
  type: T,
): SectionOf<T> | undefined {
  return document.sections.find((section): section is SectionOf<T> => section.type === type);
}
