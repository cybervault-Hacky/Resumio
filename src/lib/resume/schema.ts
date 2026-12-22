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
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\ufffe\uffff]/g, "")
    .toWellFormed();
}

export const text = (max: number) =>
  z
    .string()
    .max(max, `Keep this under ${max.toLocaleString("en-IN")} characters.`)
    .transform(clean);

const id = z.uuid("An entry has an invalid id.");

/** Longest text each field accepts. The forms use the same numbers as the server. */
export const LIMITS = {
  title: 100,
  sectionTitle: 60,
  summary: 2500,
  personal: {
    fullName: 100,
    headline: 120,
    email: 254,
    phone: 40,
    location: 120,
    website: 300,
    linkedin: 300,
    github: 300,
  },
  experience: {
    role: 150,
    company: 150,
    location: 120,
    startDate: 30,
    endDate: 30,
    description: 5000,
  },
  education: {
    degree: 150,
    institution: 150,
    location: 120,
    startDate: 30,
    endDate: 30,
    score: 60,
    description: 2000,
  },
  skills: { name: 60, skills: 800 },
  projects: { name: 150, technologies: 200, link: 300, startDate: 30, endDate: 30, description: 3000 },
  certifications: { name: 200, issuer: 150, date: 30, link: 300 },
  languages: { name: 60, level: 60 },
  awards: { title: 200, issuer: 150, date: 30, description: 1000 },
  custom: { title: 200, subtitle: 200, date: 60, description: 3000 },
} as const;

function texts<K extends string>(limits: Readonly<Record<K, number>>) {
  const entries = Object.entries<number>(limits).map(([key, max]) => [key, text(max)]);
  return Object.fromEntries(entries) as Record<K, ReturnType<typeof text>>;
}

export const personalSchema = z.object(texts(LIMITS.personal));

const itemSchemas = {
  experience: z.object({ id, ...texts(LIMITS.experience), isCurrent: z.boolean() }),
  education: z.object({ id, ...texts(LIMITS.education) }),
  skills: z.object({ id, ...texts(LIMITS.skills) }),
  projects: z.object({ id, ...texts(LIMITS.projects) }),
  certifications: z.object({ id, ...texts(LIMITS.certifications) }),
  languages: z.object({ id, ...texts(LIMITS.languages) }),
  awards: z.object({ id, ...texts(LIMITS.awards) }),
  custom: z.object({ id, ...texts(LIMITS.custom) }),
} as const;

export type ListSectionType = keyof typeof itemSchemas;
export type ItemOf<T extends ListSectionType> = z.output<(typeof itemSchemas)[T]>;

const base = { id, title: text(LIMITS.sectionTitle), isVisible: z.boolean() };

const list = <T extends ListSectionType>(type: T) =>
  z.object({
    ...base,
    type: z.literal(type),
    content: z.object({
      items: z.array(itemSchemas[type]).max(MAX_ITEMS, `A section can hold up to ${MAX_ITEMS} entries.`),
    }),
  });

export const sectionSchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("personal"), content: personalSchema }),
  z.object({ ...base, type: z.literal("summary"), content: z.object({ text: text(LIMITS.summary) }) }),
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
    title: text(LIMITS.title).refine((value) => value.trim().length > 0, "Give this resume a name."),
    templateId: z.enum(TEMPLATE_IDS, "Choose one of the available templates."),
    density: z.enum(DENSITIES, "Choose one of the spacing options."),
    sections: z
      .array(sectionSchema)
      .min(1)
      .max(SECTION_TYPES.length + MAX_CUSTOM_SECTIONS),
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
