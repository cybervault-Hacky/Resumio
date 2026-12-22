import { createItem, createSection } from "@/lib/resume/defaults";
import {
  LIMITS,
  SECTION_TYPES,
  type ItemOf,
  type ListSectionType,
  type Personal,
  type ResumeDocument,
  type Section,
  type SectionType,
  type TemplateId,
} from "@/lib/resume/schema";

export const TEMPLATE_IDS: TemplateId[] = ["professional-ats", "modern-minimal", "executive"];

type Items<T extends ListSectionType> = Partial<Omit<ItemOf<T>, "id">>[];

export function listSection<T extends ListSectionType>(type: T, items: Items<T>, title?: string): Section {
  const section = createSection(type) as Section;
  const content = { items: items.map((item) => ({ ...createItem(type), ...item })) };
  return { ...section, ...(title !== undefined && { title }), content } as unknown as Section;
}

export function personalSection(content: Partial<Personal>): Section {
  const section = createSection("personal") as Extract<Section, { type: "personal" }>;
  return { ...section, content: { ...section.content, ...content } };
}

export function summarySection(text: string): Section {
  return { ...(createSection("summary") as Extract<Section, { type: "summary" }>), content: { text } };
}

export function resume(sections: Section[], rest: Partial<ResumeDocument> = {}): ResumeDocument {
  return { title: "Test", templateId: "professional-ats", density: "standard", sections, ...rest };
}

/** Repeatable pseudo-random numbers, so a failing case can be looked at again. */
export function random(seed: number) {
  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!,
    chance: (probability: number) => next() < probability,
  };
}

const WORDS =
  "managed regional accounts and weekly reporting for ₹45,00,000 of stock, reducing returns by 12% across Pune, Nashik & Thiruvananthapuram with cross-functional teams using Excel/Power-BI dashboards; internationalisation quality-assurance onboarding Straße café naïve “quoted” supplier’s – half-yearly review (Q3) C++ C# .NET Node.js AWS e-commerce https://example.com/a/very/long/path/that-does-not-fit-on-one-line-of-the-page?with=query&and=more".split(
    " ",
  );

export function randomResume(seed: number): ResumeDocument {
  const r = random(seed);
  const words = (min: number, max: number) =>
    Array.from({ length: r.int(min, max) }, () => r.pick(WORDS)).join(" ");
  const maybe = (value: string, probability = 0.75) => (r.chance(probability) ? value : "");
  const lines = (max: number) => Array.from({ length: r.int(0, max) }, () => words(2, 45)).join("\n");
  const date = () => maybe(r.pick(["Jun 2023", "2021", "September 2019", "03/2020"]));

  const build: Record<Exclude<SectionType, "personal">, () => Section> = {
    summary: () => summarySection(words(0, 90)),
    experience: () =>
      listSection(
        "experience",
        Array.from({ length: r.int(0, 7) }, () => ({
          role: maybe(words(1, 9)),
          company: maybe(words(1, 7)),
          location: maybe(words(1, 4), 0.5),
          startDate: date(),
          endDate: date(),
          isCurrent: r.chance(0.2),
          description: lines(8),
        })),
      ),
    education: () =>
      listSection(
        "education",
        Array.from({ length: r.int(0, 4) }, () => ({
          degree: maybe(words(1, 10)),
          institution: maybe(words(1, 10)),
          location: maybe(words(1, 3), 0.4),
          startDate: date(),
          endDate: date(),
          score: maybe("CGPA 8.7/10", 0.5),
          description: lines(2),
        })),
      ),
    skills: () =>
      listSection(
        "skills",
        Array.from({ length: r.int(0, 5) }, () => ({
          name: maybe(words(1, 4), 0.6),
          skills: Array.from({ length: r.int(0, 20) }, () => words(1, 2)).join(", "),
        })),
      ),
    projects: () =>
      listSection(
        "projects",
        Array.from({ length: r.int(0, 5) }, () => ({
          name: maybe(words(1, 8)),
          technologies: maybe(words(1, 10)),
          link: maybe("github.com/someone/" + "long-name-".repeat(r.int(1, 14)) + "end", 0.5),
          startDate: date(),
          description: lines(4),
        })),
      ),
    certifications: () =>
      listSection(
        "certifications",
        Array.from({ length: r.int(0, 6) }, () => ({
          name: maybe(words(1, 12)),
          issuer: maybe(words(1, 5)),
          date: date(),
        })),
      ),
    languages: () =>
      listSection(
        "languages",
        Array.from({ length: r.int(0, 12) }, () => ({ name: words(1, 2), level: maybe("Professional") })),
      ),
    awards: () =>
      listSection(
        "awards",
        Array.from({ length: r.int(0, 4) }, () => ({
          title: maybe(words(1, 9)),
          issuer: maybe(words(1, 4)),
          description: lines(1),
        })),
      ),
    custom: () =>
      listSection(
        "custom",
        Array.from({ length: r.int(0, 4) }, () => ({
          title: maybe(words(1, 9)),
          subtitle: maybe(words(1, 9)),
          description: lines(3),
        })),
        // "ß" turns into "SS" in capitals, which would throw off the letter count.
        words(1, 10).replaceAll("ß", "ss").slice(0, LIMITS.sectionTitle),
      ),
  };
  const types = SECTION_TYPES.filter((type) => type !== "personal").sort(() => r.next() - 0.5);
  return resume(
    [
      personalSection({
        fullName: words(1, 6),
        headline: maybe(words(1, 12)),
        email: maybe("a.rather.long.address.for.testing@subdomain.example.com"),
        phone: maybe("+91 98220 12345"),
        location: maybe(words(1, 6)),
        website: maybe("https://portfolio.example.com/" + "x".repeat(r.int(0, 160)), 0.4),
        linkedin: maybe("linkedin.com/in/someone-with-a-long-name-1234567"),
        github: maybe("github.com/someone"),
      }),
      ...types.map((type) => build[type]()),
    ],
    { templateId: r.pick(TEMPLATE_IDS), density: r.pick(["compact", "standard", "relaxed"] as const) },
  );
}

const JOB_POINT =
  "Planned and ran the monthly stock review for 14 stores, agreed the order quantities with regional managers and cut unsold stock by a fifth over two seasons";

export const LONG_RESUME = resume([
  personalSection({
    fullName: "Venkatanarasimharajuvaripeta Subramaniam",
    headline: "Senior Operations Manager, Retail and Distribution",
    email: "venkat.subramaniam@example.com",
    phone: "+91 98220 12345",
    location: "Bengaluru, Karnataka",
    linkedin: "linkedin.com/in/venkat-subramaniam",
    website: "venkat.example.com",
  }),
  summarySection(`${JOB_POINT}. `.repeat(4)),
  listSection(
    "experience",
    Array.from({ length: 9 }, (_, i) => ({
      role: `Operations Manager ${i + 1}`,
      company: `Employer Number ${i + 1} Private Limited`,
      location: "Mumbai",
      startDate: `Jan ${2023 - i}`,
      endDate: `Dec ${2023 - i}`,
      description: Array.from({ length: 6 }, (_, j) => `${JOB_POINT}, point ${j + 1}`).join("\n"),
    })),
  ),
  listSection("education", [
    {
      degree: "MBA, Operations",
      institution: "Symbiosis Institute",
      startDate: "2010",
      endDate: "2012",
      score: "CGPA 8.1",
    },
    {
      degree: "B.E. Mechanical",
      institution: "COEP Technological University",
      startDate: "2006",
      endDate: "2010",
    },
  ]),
  listSection("skills", [
    { name: "Planning", skills: "Demand planning, S&OP, SAP MM, Inventory control, Forecasting" },
    { name: "Tools", skills: "Excel, Power BI, SQL, Tableau, Python" },
  ]),
  listSection("certifications", [{ name: "PMP", issuer: "PMI", date: "2016" }]),
  listSection("languages", [
    { name: "Kannada", level: "Native" },
    { name: "English", level: "Fluent" },
  ]),
]);

export const SHORT_RESUME = resume([personalSection({ fullName: "Asha Patil", email: "asha@example.com" })]);
