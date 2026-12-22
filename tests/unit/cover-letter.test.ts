import { describe, expect, it } from "vitest";
import { tidyLetter } from "@/lib/ai/letter";
import { resumeFacts } from "@/lib/ai/prompts";
import { coverLetterDocumentSchema } from "@/lib/cover-letter/schema";
import { layoutLetter } from "@/lib/resume/layout";
import { SAMPLE_RESUME } from "@/lib/resume/sample";
import type { SectionOf } from "@/lib/resume/schema";

const valid = {
  jobTitle: "Data Analyst",
  company: "Kaveri Foods",
  jobDescription: "Build dashboards in Power BI",
  experienceIds: [] as string[],
  templateId: "professional-ats" as const,
  body: "Dear Hiring Manager,\n\nI am writing to apply.",
};

describe("coverLetterDocumentSchema", () => {
  it("accepts a letter and applies the defaults", () => {
    const { jobTitle, company, experienceIds, templateId } = valid;
    const result = coverLetterDocumentSchema.parse({ jobTitle, company, experienceIds, templateId });
    expect(result.jobDescription).toBe("");
    expect(result.body).toBe("");
    expect(result.templateId).toBe("professional-ats");
  });

  it("needs a job title and a company", () => {
    expect(coverLetterDocumentSchema.safeParse({ ...valid, jobTitle: "  " }).success).toBe(false);
    expect(coverLetterDocumentSchema.safeParse({ ...valid, company: "" }).success).toBe(false);
  });

  it("keeps fields within their limits", () => {
    expect(coverLetterDocumentSchema.safeParse({ ...valid, jobTitle: "x".repeat(101) }).success).toBe(false);
    expect(coverLetterDocumentSchema.safeParse({ ...valid, company: "x".repeat(151) }).success).toBe(false);
    expect(coverLetterDocumentSchema.safeParse({ ...valid, body: "x".repeat(6001) }).success).toBe(false);
    expect(coverLetterDocumentSchema.safeParse({ ...valid, jobDescription: "x".repeat(8001) }).success).toBe(
      false,
    );
  });

  it("rejects an unknown template and a bad id", () => {
    expect(coverLetterDocumentSchema.safeParse({ ...valid, templateId: "fancy" }).success).toBe(false);
    expect(coverLetterDocumentSchema.safeParse({ ...valid, experienceIds: ["not-a-uuid"] }).success).toBe(
      false,
    );
  });

  it("removes control characters but keeps paragraphs", () => {
    const result = coverLetterDocumentSchema.parse({ ...valid, body: "Hello\u0000 there.\n\nNext" });
    expect(result.body).toBe("Hello there.\n\nNext");
  });
});

describe("resumeFacts with a selection", () => {
  const experience = SAMPLE_RESUME.sections.find(
    (section): section is SectionOf<"experience"> => section.type === "experience",
  )!;

  it("sends every entry when nothing is chosen", () => {
    const facts = resumeFacts(SAMPLE_RESUME);
    expect((facts.experience as unknown[]).length).toBe(experience.content.items.length);
  });

  it("sends only the chosen entries", () => {
    const first = experience.content.items[0]!;
    const facts = resumeFacts(SAMPLE_RESUME, 1200, new Set([first.id]));
    expect(facts.experience).toEqual([expect.objectContaining({ jobTitle: first.role })]);
    expect((facts.projects as unknown[] | undefined) ?? []).toHaveLength(0);
  });
});

describe("tidyLetter", () => {
  it("keeps the blank line between paragraphs", () => {
    expect(tidyLetter("First line.\n\nSecond line.")).toBe("First line.\n\nSecond line.");
  });

  it("removes Markdown and bullet characters", () => {
    expect(tidyLetter("# Heading\n**Bold** and `code`\n- one\n• two")).toBe(
      "Heading\nBold and code\none\ntwo",
    );
  });

  it("tidies the lines inside a paragraph without joining them", () => {
    expect(tidyLetter("Dear Hiring Manager,  \n\nI am  writing.")).toBe(
      "Dear Hiring Manager,\n\nI am writing.",
    );
  });

  it("unwraps a quoted whole letter", () => {
    expect(tidyLetter('"Dear Hiring Manager,\n\nYours,"')).toBe("Dear Hiring Manager,\n\nYours,");
  });
});

describe("layoutLetter", () => {
  const sender = { name: "Asha Patil", headline: "Data Analyst", contacts: [{ text: "asha@example.com" }] };

  it("puts the letterhead, date and body on a page", () => {
    const { pages, missingCharacters } = layoutLetter("professional-ats", {
      sender,
      opening: ["22 December 2026"],
      body: "Dear Hiring Manager,\n\nI am writing to apply for the role.",
    });
    expect(pages).toHaveLength(1);
    expect(missingCharacters).toEqual([]);
    const text = pages[0]!.blocks
      .flatMap((block) => block.items)
      .flatMap((item) => ("text" in item ? [item.text] : []))
      .join("\n");
    expect(text).toContain("Asha Patil");
    expect(text).toContain("22 December 2026");
    expect(text).toContain("Dear Hiring Manager,");
  });

  it("flows on to a second page for a long letter", () => {
    const body = Array.from(
      { length: 60 },
      (_, i) =>
        `Paragraph ${i} about the work done, the tools used and what changed because of it, written out in full.`,
    ).join("\n\n");
    const { pages } = layoutLetter("executive", { sender, opening: [], body });
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) {
      expect(page.blocks.length).toBeGreaterThan(0);
      expect(page.contentBottom).toBeGreaterThan(0);
    }
  });
});
