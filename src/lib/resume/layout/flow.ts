import { capHeight, measure, type FontKey } from "./fonts";

/** A4 in points. */
export const PAGE = { width: 595.28, height: 841.89 } as const;

export interface TextStyle {
  font: FontKey;
  size: number;
  color: string;
  tracking?: number;
}

export interface Span {
  text: string;
  style: TextStyle;
  href?: string;
}

export interface TextItem {
  kind: "text";
  x: number;
  /** Baseline. */
  y: number;
  width: number;
  text: string;
  style: TextStyle;
  href?: string;
}

export interface RuleItem {
  kind: "rule";
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export type Item = TextItem | RuleItem;

/** What a row is, so the PDF can be tagged for screen readers and parsers. */
export type RowTag = "h1" | "h2" | "h3" | "p" | "li";

/** One horizontal strip of the page. Item positions are relative to its top left. */
export interface Row {
  tag: RowTag;
  /** Rows with the same block belong to one paragraph, heading or bullet. */
  block: number;
  height: number;
  /** Space above the row. Dropped at the top of a page. */
  gap: number;
  /** Never leave this row at the bottom of a page without the next one. */
  keepWithNext: boolean;
  items: Item[];
}

export interface Block {
  tag: RowTag;
  id: number;
  items: Item[];
}

export interface Page {
  blocks: Block[];
  /** Where the content ends, in points from the top. */
  contentBottom: number;
}

export interface Line {
  fragments: { x: number; width: number; text: string; style: TextStyle; href?: string }[];
  width: number;
}

const widthOf = (text: string, style: TextStyle) => measure(text, style.font, style.size, style.tracking);

interface Word {
  pieces: Span[];
  width: number;
  /** Set when a space separates this word from the one before it. */
  space?: Span;
}

/** Cuts spans into words. A word can also end after a hyphen, dash or slash. */
function toWords(spans: Span[]): Word[] {
  const words: Word[] = [];
  let current: Word = { pieces: [], width: 0 };
  const push = () => {
    if (current.pieces.length > 0) words.push(current);
    current = { pieces: [], width: 0 };
  };
  for (const span of spans) {
    for (const part of span.text.split(/( +|(?<=[\p{L}\d][-–—/])(?=[\p{L}\d]))/u)) {
      if (!part) {
        if (part === "" && current.pieces.length > 0) push();
        continue;
      }
      if (part.trim() === "") {
        push();
        current.space = { ...span, text: " " };
      } else {
        current.pieces.push({ ...span, text: part });
        current.width += widthOf(part, span.style);
      }
    }
  }
  push();
  return words;
}

/** Splits a word that is wider than the column, such as a long web address. */
function splitWord(word: Word, maxWidth: number): Word[] {
  const parts: Word[] = [];
  let current: Word = { pieces: [], width: 0, space: word.space };
  for (const piece of word.pieces) {
    let run = "";
    for (const char of piece.text) {
      const width = widthOf(run + char, piece.style);
      if (current.width + width > maxWidth && (run || current.pieces.length > 0)) {
        if (run) {
          current.pieces.push({ ...piece, text: run });
          current.width += widthOf(run, piece.style);
        }
        parts.push(current);
        current = { pieces: [], width: 0 };
        run = char;
      } else {
        run += char;
      }
    }
    if (run) {
      current.pieces.push({ ...piece, text: run });
      current.width += widthOf(run, piece.style);
    }
  }
  if (current.pieces.length > 0) parts.push(current);
  return parts;
}

function toLine(pieces: Span[]): Line {
  const merged: Span[] = [];
  for (const piece of pieces) {
    const last = merged.at(-1);
    if (last && last.style === piece.style && last.href === piece.href) last.text += piece.text;
    else merged.push({ ...piece });
  }
  let x = 0;
  const fragments = merged.map((span) => {
    const width = widthOf(span.text, span.style);
    const fragment = { x, width, text: span.text, style: span.style, href: span.href };
    x += width;
    return fragment;
  });
  return { fragments, width: x };
}

export function breakLines(spans: Span[], maxWidth: number): Line[] {
  const lines: Line[] = [];
  let pieces: Span[] = [];
  let width = 0;
  const flush = () => {
    if (pieces.length > 0) lines.push(toLine(pieces));
    pieces = [];
    width = 0;
  };
  const queue = toWords(spans).flatMap((word) =>
    word.width > maxWidth ? splitWord(word, maxWidth) : [word],
  );
  for (const word of queue) {
    const space = pieces.length > 0 && word.space ? widthOf(" ", word.space.style) : 0;
    if (pieces.length > 0 && width + space + word.width > maxWidth) flush();
    if (pieces.length > 0 && word.space) {
      pieces.push(word.space);
      width += space;
    }
    pieces.push(...word.pieces);
    width += word.width;
  }
  flush();
  return lines;
}

export type Align = "left" | "center" | "right";

/** Baseline that centres the capitals of a line within a row. */
export function baseline(line: Line | undefined, rowHeight: number): number {
  const tallest = (line?.fragments ?? []).reduce(
    (max, { style }) => Math.max(max, capHeight(style.font, style.size)),
    0,
  );
  return (rowHeight + tallest) / 2;
}

/** Places a line inside a column, on the given baseline. */
export function placeLine(
  line: Line | undefined,
  box: { x: number; width: number },
  y: number,
  align: Align = "left",
): TextItem[] {
  if (!line) return [];
  const trailing = line.fragments.at(-1)?.style.tracking ?? 0;
  const free = box.width - (line.width - trailing);
  const offset = align === "left" ? 0 : align === "right" ? free : free / 2;
  return line.fragments.map((fragment) => ({
    kind: "text",
    x: box.x + offset + fragment.x,
    y,
    width: fragment.width,
    text: fragment.text,
    style: fragment.style,
    href: fragment.href,
  }));
}

/** Rules for where a paragraph may be cut: at least two lines stay on each side. */
export function keepLine(index: number, total: number): boolean {
  if (index === total - 1) return false;
  return total <= 3 || index === 0 || index === total - 2;
}

/** Stacks rows on A4 pages, moving kept-together groups to the next page as a whole. */
export function paginate(rows: Row[], margin: { top: number; bottom: number }): Page[] {
  const limit = PAGE.height - margin.bottom;
  const pages: Page[] = [];
  let page: Page = { blocks: [], contentBottom: margin.top };
  let y = margin.top;

  const isEmpty = () => page.blocks.length === 0;
  const nextPage = () => {
    pages.push(page);
    page = { blocks: [], contentBottom: margin.top };
    y = margin.top;
  };
  const place = (row: Row) => {
    if (!isEmpty()) y += row.gap;
    const items = row.items.map((item) => ({ ...item, y: item.y + y }));
    const last = page.blocks.at(-1);
    if (last && last.id === row.block) last.items.push(...items);
    else page.blocks.push({ id: row.block, tag: row.tag, items });
    y += row.height;
    page.contentBottom = y;
  };

  for (let start = 0; start < rows.length;) {
    let end = start;
    while (rows[end]!.keepWithNext && end + 1 < rows.length) end++;
    const group = rows.slice(start, end + 1);
    const height = group.reduce((sum, row, i) => sum + row.height + (i === 0 && isEmpty() ? 0 : row.gap), 0);
    if (!isEmpty() && y + height > limit) nextPage();
    for (const row of group) {
      // Only reached inside a group that is taller than a whole page.
      if (!isEmpty() && y + row.gap + row.height > limit) nextPage();
      place(row);
    }
    start = end + 1;
  }
  pages.push(page);
  return pages;
}
