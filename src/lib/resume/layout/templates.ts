import { contactLines, dateRange, displayUrl, splitSkills, toHref, toLines, type Contact } from "../format";
import type { Section, TemplateId } from "../schema";
import { Composer, type Theme } from "./composer";
import { baseline, placeLine, type Span } from "./flow";

export interface HeaderContent {
  name: string;
  headline: string;
  contacts: Contact[];
}

/** One job, degree, project or award, reduced to what a template needs to place it. */
interface Entry {
  title: string;
  org: string;
  place: string;
  date: string;
  note: string;
  link: string;
  lines: string[];
  /** Always print lines as bullets, even when there is only one. */
  bulleted: boolean;
  /** The organisation matters more than the title, as for a job or a degree. */
  isPosition: boolean;
}

export interface TemplateDesign {
  id: TemplateId;
  theme: Theme;
  header(c: Composer, content: HeaderContent): void;
  heading(c: Composer, title: string, isFirst: boolean): void;
  /** `isShort`: no entry in this section has more than a title, an organisation and a date. */
  entry(c: Composer, entry: Entry, position: { isFirst: boolean; isShort: boolean }): void;
  /** Where body text starts, measured from the left margin. */
  indent(c: Composer): number;
  skills(c: Composer, groups: { name: string; skills: string }[]): void;
}

/* ----------------------------------------------------------- Shared pieces */

const join = (parts: string[], separator = ", ") =>
  parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(separator);

/** `aloneGap` is the space above when the entry has no title line, only text. */
function description(c: Composer, entry: Entry, indent: number, aloneGap?: number): void {
  if (entry.lines.length === 0) return;
  const gap = aloneGap ?? c.theme.space.bullet + 1;
  if (entry.bulleted || entry.lines.length > 1) c.bullets(entry.lines, { gap, indent });
  else c.paragraph([c.span(entry.lines[0]!, c.style())], { gap, indent });
}

function linkSpan(c: Composer, link: string, color: string): Span | null {
  return link.trim() ? c.span(displayUrl(link), c.style("regular", { color }), toHref(link)) : null;
}

function skillLines(c: Composer, groups: { name: string; skills: string }[]): void {
  groups.forEach((group, i) => {
    const spans = [c.span(group.skills, c.style())];
    if (group.name) spans.unshift(c.span(`${group.name}: `, c.style("bold")));
    c.paragraph(spans, { gap: i === 0 ? 0 : c.theme.space.bullet });
  });
}

/* -------------------------------------------------------- Professional ATS */

const professionalAts: TemplateDesign = {
  id: "professional-ats",
  theme: {
    fonts: {
      regular: "LibreFranklin-Regular",
      bold: "LibreFranklin-SemiBold",
      italic: "LibreFranklin-Italic",
    },
    size: 9.6,
    leading: 1.42,
    margin: { x: 50, top: 46, bottom: 46 },
    colors: { ink: "#14181f", muted: "#414957", accent: "#14181f", rule: "#14181f" },
    space: { section: 13, heading: 5.5, entry: 8.5, bullet: 1.8 },
  },
  indent: () => 0,

  header(c, { name, headline, contacts }) {
    const { size, colors } = c.theme;
    c.paragraph([c.span(name, c.style("bold", { size: size * 2.35, tracking: -0.3 }))], {
      tag: "h1",
      lineHeight: size * 2.8,
      keepWithNext: true,
    });
    if (headline) {
      c.paragraph([c.span(headline, c.style("regular", { size: size * 1.18, color: colors.muted }))], {
        lineHeight: size * 1.75,
        keepWithNext: true,
      });
    }
    if (contacts.length > 0) {
      const style = c.style("regular", { size: size * 0.95 });
      c.inline(
        contacts.map((contact) => c.span(contact.text, style, contact.href)),
        {
          space: size * 1.2,
          separator: c.span("|", c.style("regular", { size: size * 0.95, color: colors.muted })),
          gap: 2,
          lineHeight: size * 1.5,
        },
      );
    }
  },

  heading(c, title) {
    const { size, space, colors } = c.theme;
    const height = size * 1.62;
    const line = c.oneLine(title.toUpperCase(), c.style("bold", { size: size * 1.02, tracking: 0.55 }));
    c.custom({
      tag: "h2",
      height: height + space.heading,
      gap: space.section,
      keepWithNext: true,
      items: [
        ...placeLine(line, { x: c.theme.margin.x, width: c.width }, baseline(line, height)),
        c.rule({ gap: height, thickness: 0.75, color: colors.rule }),
      ],
    });
  },

  entry(c, entry, { isFirst, isShort }) {
    const { colors, space } = c.theme;
    const gap = isFirst ? 0 : space.entry;
    const date = c.span(entry.date, c.style());
    const under = join([entry.org, entry.place]);
    const link = linkSpan(c, entry.link, colors.muted);
    const hasMore = entry.lines.length > 0;

    // Entries without descriptions fit on one line each: "Name, Issuer ... 2023".
    if (isShort) {
      const spans = [c.span(entry.title || entry.org, c.style("bold"))];
      if (entry.title && entry.org) spans.push(c.span(`, ${entry.org}`, c.style()));
      c.split(spans, date, { tag: "h3", gap: isFirst ? 0 : space.bullet + 1.5 });
      return;
    }
    const [first = "", ...rest] = [entry.title, under, entry.note].filter(Boolean);
    const second = join(rest, "  |  ");
    const hasTitle = Boolean(first || date.text);
    if (hasTitle) {
      c.split(first ? [c.span(first, c.style("bold"))] : [], date, {
        tag: "h3",
        gap,
        keepWithNext: Boolean(second || link || hasMore),
      });
    }
    const details: Span[] = [];
    if (second) details.push(c.span(second, c.style("regular", { color: colors.muted })));
    if (link) {
      if (details.length > 0) details.push(c.span("  |  ", c.style("regular", { color: colors.muted })));
      details.push(link);
    }
    if (details.length > 0) c.paragraph(details, { gap: hasTitle ? 0 : gap, keepWithNext: hasMore });
    description(c, entry, 0, hasTitle || link ? undefined : gap);
  },

  skills: skillLines,
};

/* ---------------------------------------------------------- Modern Minimal */

const modernMinimal: TemplateDesign = {
  id: "modern-minimal",
  theme: {
    fonts: { regular: "Inter-Regular", bold: "Inter-SemiBold", italic: "Inter-Italic" },
    size: 9.1,
    leading: 1.47,
    margin: { x: 52, top: 50, bottom: 46 },
    colors: { ink: "#172033", muted: "#5d6a7e", accent: "#3157d5", rule: "#dbe2ec" },
    space: { section: 14, heading: 2.5, entry: 9, bullet: 1.8 },
  },
  indent: (c) => c.theme.size * 11,

  header(c, { name, headline, contacts }) {
    const { size, colors } = c.theme;
    c.paragraph([c.span(name, c.style("bold", { size: size * 2.9, tracking: -0.75 }))], {
      tag: "h1",
      lineHeight: size * 3.25,
      keepWithNext: true,
    });
    if (headline) {
      c.paragraph([c.span(headline, c.style("regular", { size: size * 1.28, color: colors.accent }))], {
        lineHeight: size * 1.95,
        keepWithNext: true,
      });
    }
    if (contacts.length > 0) {
      const style = c.style("regular", { size: size * 0.95, color: colors.muted });
      c.inline(
        contacts.map((contact) => c.span(contact.text, style, contact.href)),
        { space: size * 1.8, gap: 3, lineHeight: size * 1.6 },
      );
    }
  },

  heading(c, title) {
    const { size, space, colors } = c.theme;
    const height = size * 1.7;
    const line = c.oneLine(title, c.style("bold", { size: size * 1.12, color: colors.accent }));
    c.custom({
      tag: "h2",
      height: height + space.heading,
      gap: space.section,
      keepWithNext: true,
      items: placeLine(line, { x: c.theme.margin.x, width: c.width }, baseline(line, height)),
    });
  },

  entry(c, entry, { isFirst, isShort }) {
    const { colors, space, size } = c.theme;
    const indent = this.indent(c);
    const hasMore = entry.lines.length > 0;
    const muted = c.style("regular", { color: colors.muted });
    const main: Span[][] = [];
    const link = linkSpan(c, entry.link, colors.accent);

    // Entries without descriptions fit on one line each: "Name, Issuer".
    if (isShort) {
      const spans = [c.span(entry.title || entry.org, c.style("bold"))];
      if (entry.title && entry.org) spans.push(c.span(`, ${entry.org}`, muted));
      main.push(spans);
    } else {
      const second = join([join([entry.org, entry.place]), entry.note], "  |  ");
      if (entry.title) main.push([c.span(entry.title, c.style("bold"))]);
      if (second) main.push([c.span(second, entry.title ? muted : c.style("bold"))]);
      if (link && second && entry.title) main.at(-1)!.push(c.span("  |  ", muted), link);
      else if (link) main.push([link]);
    }

    c.columns([c.span(entry.date, c.style("regular", { color: colors.muted, size: size * 0.95 }))], main, {
      tag: "h3",
      gap: isFirst ? 0 : isShort ? space.bullet + 1.5 : space.entry,
      keepWithNext: hasMore,
      indent,
      gutter: size,
    });
    description(c, entry, indent, main.length > 0 || entry.date ? undefined : isFirst ? 0 : space.entry);
  },

  skills(c, groups) {
    const { colors, space, size } = c.theme;
    groups.forEach((group, i) => {
      c.columns(
        [c.span(group.name, c.style("regular", { color: colors.muted, size: size * 0.95 }))],
        [[c.span(group.skills, c.style())]],
        { gap: i === 0 ? 0 : space.bullet + 1, indent: this.indent(c), gutter: size },
      );
    });
  },
};

/* -------------------------------------------------- Executive Professional */

const executive: TemplateDesign = {
  id: "executive",
  theme: {
    fonts: {
      regular: "SourceSerif4-Regular",
      bold: "SourceSerif4-SemiBold",
      italic: "SourceSerif4-Italic",
    },
    size: 10,
    leading: 1.39,
    margin: { x: 56, top: 48, bottom: 46 },
    colors: { ink: "#1b2230", muted: "#4b5567", accent: "#1f3157", rule: "#aab4c5" },
    space: { section: 13, heading: 4.5, entry: 8.5, bullet: 1.7 },
  },
  indent: () => 0,

  header(c, { name, headline, contacts }) {
    const { size, colors, margin } = c.theme;
    c.paragraph(
      [c.span(name, c.style("regular", { size: size * 2.75, color: colors.accent, tracking: 0.2 }))],
      {
        tag: "h1",
        align: "center",
        lineHeight: size * 3.05,
        keepWithNext: true,
      },
    );
    if (headline) {
      c.paragraph([c.span(headline, c.style("italic", { size: size * 1.2, color: colors.muted }))], {
        align: "center",
        lineHeight: size * 1.75,
        keepWithNext: true,
      });
    }
    if (contacts.length > 0) {
      const style = c.style("regular", { size: size * 0.94 });
      c.inline(
        contacts.map((contact) => c.span(contact.text, style, contact.href)),
        {
          space: size * 1.35,
          separator: c.span("·", c.style("regular", { size: size * 0.94, color: colors.muted })),
          align: "center",
          gap: 3,
          lineHeight: size * 1.5,
          keepWithNext: true,
        },
      );
    }
    c.custom({
      tag: "p",
      height: 3.5,
      gap: size * 0.75,
      keepWithNext: false,
      items: [
        { kind: "rule", x: margin.x, y: 0, width: c.width, height: 1.4, color: colors.accent },
        { kind: "rule", x: margin.x, y: 3, width: c.width, height: 0.5, color: colors.accent },
      ],
    });
  },

  heading(c, title, isFirst) {
    const { size, space, colors, margin } = c.theme;
    const height = size * 1.6;
    const line = c.oneLine(
      title.toUpperCase(),
      c.style("bold", { size: size * 0.95, color: colors.accent, tracking: 1.3 }),
    );
    const text = placeLine(line, { x: margin.x, width: c.width }, baseline(line, height), "center");
    const first = text[0];
    const items = [...text];
    if (first) {
      const last = text.at(-1)!;
      const start = first.x - size * 1.1;
      const end = last.x + last.width + size * 1.1;
      const rule = { kind: "rule", y: height / 2 - 0.25, height: 0.5, color: colors.rule } as const;
      const right = margin.x + c.width;
      if (start > margin.x + 8) {
        c.custom({
          tag: "h2",
          height: height + space.heading,
          gap: isFirst ? space.section * 0.8 : space.section,
          keepWithNext: true,
          items: [
            { ...rule, x: margin.x, width: start - margin.x },
            ...items,
            { ...rule, x: end, width: right - end },
          ],
        });
        return;
      }
    }
    c.custom({
      tag: "h2",
      height: height + space.heading,
      gap: space.section,
      keepWithNext: true,
      items,
    });
  },

  entry(c, entry, { isFirst, isShort }) {
    const { colors, space } = c.theme;
    const hasMore = entry.lines.length > 0;
    const date = c.span(entry.date, c.style("regular", { color: colors.muted }));
    const italic = c.style("italic");
    const link = linkSpan(c, entry.link, colors.muted);

    const [lead, support] = entry.isPosition ? [entry.org, entry.title] : [entry.title, entry.org];
    if (isShort) {
      const spans = [c.span(lead || support, c.style("bold"))];
      if (lead && support) spans.push(c.span(`, ${support}`, italic));
      c.split(spans, date, { tag: "h3", gap: isFirst ? 0 : space.bullet + 1.5 });
      return;
    }
    const gap = isFirst ? 0 : space.entry;
    const [first = "", ...rest] = [lead, support, entry.note].filter(Boolean);
    const second = join(rest);
    const place = c.span(entry.place, italic);
    const hasTitle = Boolean(first || date.text);
    if (hasTitle) {
      c.split(first ? [c.span(first, c.style("bold"))] : [], date, {
        tag: "h3",
        gap,
        keepWithNext: Boolean(second || entry.place || link || hasMore),
      });
    }
    if (second || entry.place) {
      c.split(second ? [c.span(second, italic)] : [], place, {
        gap: hasTitle ? 0 : gap,
        keepWithNext: Boolean(link || hasMore),
      });
    }
    const hasLines = hasTitle || Boolean(second || entry.place);
    if (link) c.paragraph([link], { gap: hasLines ? 0 : gap, keepWithNext: hasMore });
    description(c, entry, 0, hasLines || link ? undefined : gap);
  },

  skills: skillLines,
};

export const DESIGNS: Record<TemplateId, TemplateDesign> = {
  "professional-ats": professionalAts,
  "modern-minimal": modernMinimal,
  executive,
};

/* ------------------------------------------------------ Sections to entries */

const hasText = (...values: string[]) => values.some((value) => value.trim() !== "");

export function toEntries(section: Section): Entry[] {
  const blank = {
    place: "",
    date: "",
    note: "",
    link: "",
    lines: [],
    bulleted: false,
    isPosition: false,
  };
  switch (section.type) {
    case "experience":
      return section.content.items
        .filter((item) => hasText(item.role, item.company, item.description))
        .map((item) => ({
          ...blank,
          title: item.role.trim(),
          org: item.company.trim(),
          place: item.location.trim(),
          date: dateRange(item.startDate, item.endDate, item.isCurrent),
          lines: toLines(item.description),
          bulleted: true,
          isPosition: true,
        }));
    case "education":
      return section.content.items
        .filter((item) => hasText(item.degree, item.institution, item.score, item.description))
        .map((item) => ({
          ...blank,
          title: item.degree.trim(),
          org: item.institution.trim(),
          place: item.location.trim(),
          date: dateRange(item.startDate, item.endDate),
          note: item.score.trim(),
          lines: toLines(item.description),
          isPosition: true,
        }));
    case "projects":
      return section.content.items
        .filter((item) => hasText(item.name, item.technologies, item.link, item.description))
        .map((item) => ({
          ...blank,
          title: item.name.trim(),
          org: item.technologies.trim(),
          date: dateRange(item.startDate, item.endDate),
          link: item.link.trim(),
          lines: toLines(item.description),
          bulleted: true,
        }));
    case "certifications":
      return section.content.items
        .filter((item) => hasText(item.name, item.issuer, item.link))
        .map((item) => ({
          ...blank,
          title: item.name.trim(),
          org: item.issuer.trim(),
          date: item.date.trim(),
          link: item.link.trim(),
        }));
    case "awards":
      return section.content.items
        .filter((item) => hasText(item.title, item.issuer, item.description))
        .map((item) => ({
          ...blank,
          title: item.title.trim(),
          org: item.issuer.trim(),
          date: item.date.trim(),
          lines: toLines(item.description),
        }));
    case "custom":
      return section.content.items
        .filter((item) => hasText(item.title, item.subtitle, item.description))
        .map((item) => ({
          ...blank,
          title: item.title.trim(),
          org: item.subtitle.trim(),
          date: item.date.trim(),
          lines: toLines(item.description),
        }));
    default:
      return [];
  }
}

export function toSkillGroups(section: Section): { name: string; skills: string }[] {
  if (section.type !== "skills") return [];
  return section.content.items
    .map((item) => ({ name: item.name.trim(), skills: splitSkills(item.skills).join(", ") }))
    .filter((group) => group.skills);
}

export function headerContent(section: Section | undefined): HeaderContent {
  if (section?.type !== "personal") return { name: "", headline: "", contacts: [] };
  const { content } = section;
  return {
    name: content.fullName.trim(),
    headline: content.headline.trim(),
    contacts: contactLines(content),
  };
}
