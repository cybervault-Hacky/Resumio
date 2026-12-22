import { describe, expect, it } from "vitest";
import { layoutLetter, layoutResume, PAGE, type Page } from "@/lib/resume/layout";
import type { TextItem } from "@/lib/resume/layout/flow";
import { splitSkills } from "@/lib/resume/format";
import { SAMPLE_RESUME } from "@/lib/resume/sample";
import { DENSITIES, type ResumeDocument } from "@/lib/resume/schema";
import {
  listSection,
  LONG_RESUME,
  randomResume,
  resume,
  SHORT_RESUME,
  TEMPLATE_IDS,
} from "../support/resumes";

const texts = (page: Page) =>
  page.blocks.flatMap((block) => block.items).filter((item): item is TextItem => item.kind === "text");

/** Smallest page margin any template uses, less a hair for rounding. */
const MIN_MARGIN = 34;

function expectCleanPages(pages: Page[]) {
  pages.forEach((page, index) => {
    const items = texts(page);
    for (const item of items) {
      const where = `page ${index + 1}: "${item.text.slice(0, 60)}"`;
      expect(item.x, where).toBeGreaterThanOrEqual(MIN_MARGIN);
      expect(item.x + item.width, where).toBeLessThanOrEqual(PAGE.width - MIN_MARGIN);
      expect(item.y - item.style.size, where).toBeGreaterThan(0);
      expect(item.y + item.style.size * 0.25, where).toBeLessThanOrEqual(PAGE.height - MIN_MARGIN + 8);
    }
    // Compare the boxes of the letters themselves, from cap height to baseline.
    const sorted = [...items].sort((a, b) => a.y - b.y);
    sorted.forEach((a, i) => {
      for (const b of sorted.slice(i + 1)) {
        if (b.y - b.style.size * 0.7 >= a.y) break;
        const overlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        expect(overlap, `page ${index + 1}: "${a.text}" and "${b.text}"`).toBeLessThan(0.6);
      }
    });
    const last = page.blocks.at(-1);
    if (last && index < pages.length - 1)
      expect(last.tag, "a heading is alone at the end of a page").not.toBe("h2");
  });
}

const words = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Every word the user typed must be printed, however often it was typed. */
function expectComplete(document: ResumeDocument, pages: Page[]) {
  const printed = pages.map((page) => page.blocks.map((block) => texts({ ...page, blocks: [block] })));
  // Words can be cut where a line is too narrow, so the comparison is by letters.
  const letters = new Map<string, number>();
  for (const block of printed.flat()) {
    for (const item of block) {
      for (const char of words(item.text).join("")) letters.set(char, (letters.get(char) ?? 0) + 1);
    }
  }
  const expected = new Map<string, number>();
  const expectText = (value: string) => {
    for (const char of words(value).join("")) expected.set(char, (expected.get(char) ?? 0) + 1);
  };
  // A section whose entries are all empty has no heading either.
  const printedTitles = new Set(
    document.sections
      .filter((section) =>
        layoutResume({ ...document, sections: [section] }).pages[0]!.blocks.some(({ tag }) => tag === "h2"),
      )
      .map(({ id }) => id),
  );
  for (const section of document.sections) {
    if (section.type === "personal") continue;
    const isPrinted =
      section.type === "summary" ? section.content.text.trim() : section.content.items.length > 0;
    if (isPrinted && printedTitles.has(section.id)) expectText(section.title);
    if (section.type === "summary") {
      expectText(section.content.text);
      continue;
    }
    if (section.type === "skills") {
      // A skill that is listed twice in one group is printed once.
      for (const { name, skills } of section.content.items)
        if (skills) expectText(name + splitSkills(skills).join(" "));
      continue;
    }
    for (const item of section.content.items) {
      const values = new Map(Object.entries(item).filter(([key]) => key !== "id"));
      // "2021" to "2021" is printed as "2021".
      if (values.get("isCurrent") || values.get("startDate") === values.get("endDate"))
        values.delete("endDate");
      const filled = [...values].filter(([, value]) => typeof value === "string" && value.trim());
      // A place, date or level on its own says nothing yet, so it is not printed.
      if (filled.every(([key]) => /^(location|startDate|endDate|date|level)$/.test(key))) continue;
      for (const [, value] of filled) expectText(String(value).replace(/^https?:\/\/(www\.)?/, ""));
    }
  }
  for (const [char, count] of expected) {
    expect(letters.get(char) ?? 0, `letter "${char}"`).toBeGreaterThanOrEqual(count);
  }
}

describe("layoutResume", () => {
  const cases = TEMPLATE_IDS.flatMap((templateId) => DENSITIES.map((density) => ({ templateId, density })));

  it.each(cases)("long resume in $templateId, $density", (design) => {
    const document = { ...LONG_RESUME, ...design };
    const { pages, missingCharacters } = layoutResume(document);
    expect(pages.length).toBeGreaterThan(2);
    expect(missingCharacters).toEqual([]);
    expectCleanPages(pages);
    expectComplete(document, pages);
  });

  it.each(cases)("sample and nearly empty resume in $templateId, $density", (design) => {
    for (const document of [SAMPLE_RESUME, SHORT_RESUME]) {
      const { pages } = layoutResume({ ...document, ...design });
      expectCleanPages(pages);
      if (design.density === "standard") expect(pages).toHaveLength(1);
    }
  });

  it("random resumes never overlap, leave the page or lose text", { timeout: 60_000 }, () => {
    for (let seed = 1; seed <= 400; seed++) {
      const document = randomResume(seed);
      const { pages } = layoutResume(document);
      try {
        expectCleanPages(pages);
        expectComplete(document, pages);
      } catch (error) {
        throw new Error(
          `seed ${seed} (${document.templateId}, ${document.density}): ${(error as Error).message}`,
        );
      }
    }
  });

  it.each(cases)("prints the widest possible heading in $templateId, $density", (design) => {
    const title = "MW".repeat(30);
    const { pages } = layoutResume({
      ...resume([listSection("custom", [{ title: "Entry" }], title)]),
      ...design,
    });
    expect(texts(pages[0]!)[0]!.text).toBe(title);
    expectCleanPages(pages);
  });

  it("prints an empty page for an empty resume", () => {
    expect(layoutResume({ sections: [], templateId: "executive", density: "standard" }).pages).toHaveLength(
      1,
    );
  });

  it("leaves out hidden sections", () => {
    const sections = LONG_RESUME.sections.map((section) =>
      section.type === "experience" ? { ...section, isVisible: false } : section,
    );
    const { pages } = layoutResume({ ...LONG_RESUME, sections });
    expect(pages.flatMap(texts).some((item) => item.text.includes("Employer Number"))).toBe(false);
  });

  it("reports characters it cannot print instead of drawing boxes", () => {
    const [personal, ...rest] = SHORT_RESUME.sections;
    if (personal?.type !== "personal") throw new Error("unexpected fixture");
    const named = { ...personal, content: { ...personal.content, fullName: "आशा Asha 🙂" } };
    const { pages, missingCharacters } = layoutResume({ ...SHORT_RESUME, sections: [named, ...rest] });
    expect(missingCharacters).toContain("🙂");
    expect(texts(pages[0]!)[0]!.text.trim()).toBe("Asha");
  });
});

describe("layoutLetter", () => {
  it.each(TEMPLATE_IDS)("long letter in %s", (templateId) => {
    const paragraph =
      "I ran the monthly stock review for 14 stores and agreed the order quantities with regional managers. ".repeat(
        6,
      );
    const { pages } = layoutLetter(templateId, {
      sender: {
        name: "Asha Patil",
        headline: "",
        contacts: [{ text: "asha@example.com", href: "mailto:asha@example.com" }],
      },
      opening: ["22 December 2026", "Hiring Manager", "Kaveri Retail"],
      body: Array.from({ length: 7 }, () => paragraph).join("\n\n"),
    });
    expect(pages.length).toBeGreaterThan(1);
    expectCleanPages(pages);
  });
});
