import { dateRange } from "@/lib/resume/format";
import { LIMITS, type ItemOf, type ListSectionType } from "@/lib/resume/schema";

export interface FieldSpec {
  key: string;
  label: string;
  maxLength?: number;
  kind?: "text" | "textarea" | "checkbox";
  placeholder?: string;
  hint?: string;
  /** Takes the full width instead of half. */
  wide?: boolean;
  options?: string[];
  autoCapitalize?: "none";
}

interface ItemForm<T extends ListSectionType> {
  addLabel: string;
  empty: string;
  heading: (item: ItemOf<T>) => string;
  detail: (item: ItemOf<T>) => string;
  fields: FieldSpec[];
}

const join = (...parts: string[]) =>
  parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");

/** Builds a field and takes its length limit from the schema, so both always agree. */
function fieldsOf<T extends ListSectionType>(type: T) {
  const limits = LIMITS[type] as Record<string, number>;
  return (key: keyof (typeof LIMITS)[T] & string, label: string, options: Partial<FieldSpec> = {}) => ({
    key,
    label,
    maxLength: limits[key],
    ...options,
  });
}

const BULLET_HINT = "One point per line. Say what you did and what changed because of it.";

const experience = fieldsOf("experience");
const education = fieldsOf("education");
const skills = fieldsOf("skills");
const projects = fieldsOf("projects");
const certifications = fieldsOf("certifications");
const languages = fieldsOf("languages");
const awards = fieldsOf("awards");
const custom = fieldsOf("custom");

const link = { placeholder: "example.com/page", autoCapitalize: "none" } as const;

export const ITEM_FORMS: { [T in ListSectionType]: ItemForm<T> } = {
  experience: {
    addLabel: "Add job",
    empty: "Add your current or most recent job first. Internships and freelance work count too.",
    heading: (item) => item.role.trim() || item.company.trim(),
    detail: (item) =>
      join(item.role.trim() && item.company, dateRange(item.startDate, item.endDate, item.isCurrent)),
    fields: [
      experience("role", "Job title"),
      experience("company", "Employer"),
      experience("startDate", "Start date", { placeholder: "Jun 2023" }),
      experience("endDate", "End date", { placeholder: "Mar 2026" }),
      { key: "isCurrent", label: "I work here now", kind: "checkbox", wide: true },
      experience("location", "Location", { placeholder: "City or Remote", wide: true }),
      experience("description", "What you did", { kind: "textarea", wide: true, hint: BULLET_HINT }),
    ],
  },
  education: {
    addLabel: "Add education",
    empty: "Add your highest or most recent qualification first.",
    heading: (item) => item.degree.trim() || item.institution.trim(),
    detail: (item) =>
      join(item.degree.trim() && item.institution, dateRange(item.startDate, item.endDate)),
    fields: [
      education("degree", "Degree or course", { placeholder: "B.Com. Accounting" }),
      education("institution", "School or university"),
      education("startDate", "Start year", { placeholder: "2021" }),
      education("endDate", "End year", { placeholder: "2024 or Expected 2027" }),
      education("score", "Score", { placeholder: "CGPA 8.4/10 or 82%" }),
      education("location", "Location"),
      education("description", "Details", {
        kind: "textarea",
        wide: true,
        hint: "Optional. Relevant subjects, thesis or activities, one per line.",
      }),
    ],
  },
  skills: {
    addLabel: "Add skill group",
    empty: "Group related skills, for example Languages, Tools and Methods. One group without a name is fine too.",
    heading: (item) => item.name.trim() || item.skills.trim(),
    detail: () => "",
    fields: [
      skills("name", "Group name", { placeholder: "Optional", wide: true }),
      skills("skills", "Skills", {
        kind: "textarea",
        wide: true,
        placeholder: "Excel, Tally Prime, GST filing",
        hint: "Separate skills with commas.",
      }),
    ],
  },
  projects: {
    addLabel: "Add project",
    empty: "Add college, personal or client projects that show skills the job asks for.",
    heading: (item) => item.name.trim(),
    detail: (item) => dateRange(item.startDate, item.endDate),
    fields: [
      projects("name", "Project name", { wide: true }),
      projects("technologies", "Tools used", { placeholder: "React, Firebase", wide: true }),
      projects("startDate", "Start date", { placeholder: "Jan 2025" }),
      projects("endDate", "End date"),
      projects("link", "Link", { ...link, wide: true }),
      projects("description", "What you built and why it mattered", {
        kind: "textarea",
        wide: true,
        hint: BULLET_HINT,
      }),
    ],
  },
  certifications: {
    addLabel: "Add certification",
    empty: "Add certificates that matter for the job you want.",
    heading: (item) => item.name.trim(),
    detail: (item) => join(item.issuer, item.date),
    fields: [
      certifications("name", "Certification", { wide: true }),
      certifications("issuer", "Issued by"),
      certifications("date", "Date", { placeholder: "2025" }),
      certifications("link", "Link", { ...link, wide: true }),
    ],
  },
  languages: {
    addLabel: "Add language",
    empty: "Add the languages you can work in.",
    heading: (item) => item.name.trim(),
    detail: (item) => item.level.trim(),
    fields: [
      languages("name", "Language"),
      languages("level", "Level", {
        placeholder: "Fluent",
        options: ["Native", "Fluent", "Professional", "Intermediate", "Basic"],
      }),
    ],
  },
  awards: {
    addLabel: "Add award",
    empty: "Add prizes, scholarships and recognition.",
    heading: (item) => item.title.trim(),
    detail: (item) => join(item.issuer, item.date),
    fields: [
      awards("title", "Award", { wide: true }),
      awards("issuer", "Given by"),
      awards("date", "Date", { placeholder: "2025" }),
      awards("description", "Details", { kind: "textarea", wide: true, hint: "Optional." }),
    ],
  },
  custom: {
    addLabel: "Add entry",
    empty: "Use this section for publications, volunteering, interests or anything else.",
    heading: (item) => item.title.trim(),
    detail: (item) => join(item.subtitle, item.date),
    fields: [
      custom("title", "Title", { wide: true }),
      custom("subtitle", "Subtitle", { placeholder: "Organisation or role" }),
      custom("date", "Date"),
      custom("description", "Details", { kind: "textarea", wide: true, hint: "One point per line." }),
    ],
  },
};
