import type {
  ItemOf,
  ListSectionType,
  Personal,
  Section,
  SectionOf,
  SectionType,
} from "./schema";

export const SECTION_TITLES: Record<SectionType, string> = {
  personal: "Personal Information",
  summary: "Professional Summary",
  experience: "Work Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  certifications: "Certifications",
  languages: "Languages",
  awards: "Awards",
  custom: "Custom Section",
};

export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Plain HTTP pages have no randomUUID.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

export const EMPTY_PERSONAL: Personal = {
  fullName: "",
  headline: "",
  email: "",
  phone: "",
  location: "",
  website: "",
  linkedin: "",
  github: "",
};

const EMPTY_ITEMS: { [T in ListSectionType]: Omit<ItemOf<T>, "id"> } = {
  experience: {
    role: "",
    company: "",
    location: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
    description: "",
  },
  education: {
    degree: "",
    institution: "",
    location: "",
    startDate: "",
    endDate: "",
    score: "",
    description: "",
  },
  skills: { name: "", skills: "" },
  projects: { name: "", technologies: "", link: "", startDate: "", endDate: "", description: "" },
  certifications: { name: "", issuer: "", date: "", link: "" },
  languages: { name: "", level: "" },
  awards: { title: "", issuer: "", date: "", description: "" },
  custom: { title: "", subtitle: "", date: "", description: "" },
};

export function createItem<T extends ListSectionType>(type: T): ItemOf<T> {
  return { id: newId(), ...EMPTY_ITEMS[type] } as ItemOf<T>;
}

export function createSection<T extends SectionType>(type: T): SectionOf<T> {
  const content =
    type === "personal"
      ? { ...EMPTY_PERSONAL }
      : type === "summary"
        ? { text: "" }
        : { items: type === "custom" ? [createItem("custom")] : [] };
  return { id: newId(), type, title: SECTION_TITLES[type], isVisible: true, content } as SectionOf<T>;
}

/** The sections every new resume starts with. The others can be added in the editor. */
export function createStarterSections(personal: Personal): Section[] {
  return [
    { ...createSection("personal"), content: personal },
    createSection("summary"),
    createSection("experience"),
    createSection("education"),
    createSection("skills"),
    createSection("projects"),
  ];
}
