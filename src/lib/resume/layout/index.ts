import type { ResumeDocument, Section, TemplateId } from "../schema";
import { applyDensity, Composer } from "./composer";
import { PAGE, paginate, type Page } from "./flow";
import { DESIGNS, headerContent, toEntries, toSkillGroups, type HeaderContent } from "./templates";

export { PAGE, type Page } from "./flow";
export type { HeaderContent } from "./templates";

export interface Layout {
  pages: Page[];
  /** Characters left out because the template fonts do not have them. */
  missingCharacters: string[];
}

function composeSection(c: Composer, templateId: TemplateId, section: Section, isFirst: boolean): boolean {
  const design = DESIGNS[templateId];
  const title = section.title.trim();
  const heading = () => {
    if (title) design.heading(c, title, isFirst);
  };

  if (section.type === "summary") {
    const paragraphs = section.content.text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (paragraphs.length === 0) return false;
    heading();
    paragraphs.forEach((paragraph, i) =>
      c.paragraph([c.span(paragraph, c.style())], {
        indent: design.indent(c),
        gap: i === 0 ? 0 : c.theme.space.bullet + 2,
      }),
    );
    return true;
  }

  if (section.type === "skills") {
    const groups = toSkillGroups(section);
    if (groups.length === 0) return false;
    heading();
    design.skills(c, groups);
    return true;
  }

  if (section.type === "languages") {
    const languages = section.content.items
      .filter((item) => item.name.trim())
      .map((item) => (item.level.trim() ? `${item.name.trim()} (${item.level.trim()})` : item.name.trim()));
    if (languages.length === 0) return false;
    heading();
    c.paragraph([c.span(languages.join(", "), c.style())], { indent: design.indent(c) });
    return true;
  }

  const entries = toEntries(section);
  if (entries.length === 0) return false;
  heading();
  const isShort = entries.every(
    ({ lines, place, note, link }) => lines.length === 0 && !place && !note && !link,
  );
  entries.forEach((entry, i) => design.entry(c, entry, { isFirst: i === 0, isShort }));
  return true;
}

/** Turns a resume into positioned text on A4 pages. The preview and the PDF both draw this. */
export function layoutResume(resume: Pick<ResumeDocument, "sections" | "templateId" | "density">): Layout {
  const design = DESIGNS[resume.templateId];
  const c = new Composer(applyDensity(design.theme, resume.density));
  const header = headerContent(resume.sections.find((section) => section.type === "personal"));
  if (header.name || header.headline || header.contacts.length > 0) design.header(c, header);

  let isFirst = true;
  for (const section of resume.sections) {
    if (!section.isVisible || section.type === "personal") continue;
    if (composeSection(c, resume.templateId, section, isFirst)) isFirst = false;
  }
  return { pages: paginate(c.rows, c.theme.margin), missingCharacters: [...c.missing] };
}

export interface LetterContent {
  sender: HeaderContent;
  /** Date and recipient lines, printed above the greeting. */
  opening: string[];
  body: string;
}

/** A cover letter with the same letterhead and type as the matching resume template. */
export function layoutLetter(templateId: TemplateId, letter: LetterContent): Layout {
  const design = DESIGNS[templateId];
  const base = design.theme;
  const c = new Composer({
    ...base,
    size: base.size * 1.06,
    leading: base.leading * 1.08,
    margin: { x: base.margin.x * 1.2, top: base.margin.top * 1.1, bottom: base.margin.bottom * 1.1 },
  });
  const { sender } = letter;
  if (sender.name || sender.headline || sender.contacts.length > 0) design.header(c, sender);

  const opening = letter.opening.map((line) => line.trim()).filter(Boolean);
  opening.forEach((line, i) =>
    c.paragraph([c.span(line, c.style())], { gap: i === 0 ? c.theme.size * 2.4 : 0, keepWithNext: true }),
  );
  const blocks = letter.body.split(/\n\s*\n/).filter((block) => block.trim());
  blocks.forEach((block, i) => {
    const gap = c.theme.size * (i === 0 ? 1.8 : 1);
    block
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line, j) => c.paragraph([c.span(line, c.style())], { gap: j === 0 ? gap : 0 }));
  });
  return { pages: paginate(c.rows, c.theme.margin), missingCharacters: [...c.missing] };
}

export const PAGE_RATIO = PAGE.width / PAGE.height;
