import type { Density } from "../schema";
import {
  baseline,
  breakLines,
  keepLine,
  PAGE,
  placeLine,
  type Align,
  type Item,
  type Line,
  type Row,
  type RowTag,
  type Span,
  type TextStyle,
} from "./flow";
import { measure, printable, type FontKey } from "./fonts";

export interface Theme {
  fonts: { regular: FontKey; bold: FontKey; italic: FontKey };
  /** Body size in points. */
  size: number;
  /** Line height as a multiple of the size. */
  leading: number;
  margin: { x: number; top: number; bottom: number };
  colors: { ink: string; muted: string; accent: string; rule: string };
  /** Vertical space in points. */
  space: { section: number; heading: number; entry: number; bullet: number };
}

const DENSITY: Record<Density, { type: number; space: number; margin: number }> = {
  compact: { type: 0.94, space: 0.75, margin: 0.84 },
  standard: { type: 1, space: 1, margin: 1 },
  relaxed: { type: 1.05, space: 1.22, margin: 1.08 },
};

export function applyDensity(theme: Theme, density: Density): Theme {
  const factor = DENSITY[density];
  const { margin, space } = theme;
  return {
    ...theme,
    size: theme.size * factor.type,
    margin: {
      x: margin.x * factor.margin,
      top: margin.top * factor.margin,
      bottom: margin.bottom * factor.margin,
    },
    space: {
      section: space.section * factor.space,
      heading: space.heading * factor.space,
      entry: space.entry * factor.space,
      bullet: space.bullet * factor.space,
    },
  };
}

interface RowOptions {
  tag?: RowTag;
  gap?: number;
  keepWithNext?: boolean;
  align?: Align;
  /** Distance from the left edge of the content area. */
  indent?: number;
  lineHeight?: number;
}

/** Collects rows for one document. Templates decide what goes in, this handles how. */
export class Composer {
  readonly rows: Row[] = [];
  /** Characters that the template fonts cannot print. */
  readonly missing = new Set<string>();
  private blockId = 0;

  constructor(readonly theme: Theme) {}

  get width(): number {
    return PAGE.width - this.theme.margin.x * 2;
  }

  get lineHeight(): number {
    return this.theme.size * this.theme.leading;
  }

  style(weight: keyof Theme["fonts"] = "regular", overrides: Partial<TextStyle> = {}): TextStyle {
    return {
      font: this.theme.fonts[weight],
      size: this.theme.size,
      color: this.theme.colors.ink,
      ...overrides,
    };
  }

  span(text: string, style: TextStyle, href?: string): Span {
    return { text: printable(text, style.font, (char) => this.missing.add(char)), style, href };
  }

  measure(span: Span): number {
    return measure(span.text, span.style.font, span.style.size, span.style.tracking);
  }

  /** One line across the page, in a smaller size if it would not fit otherwise. */
  oneLine(text: string, style: TextStyle): Line | undefined {
    const span = this.span(text, style);
    const scale = Math.min(1, (this.width - 1) / this.measure(span));
    const fitted = { ...style, size: style.size * scale, tracking: (style.tracking ?? 0) * scale };
    return breakLines([scale < 1 ? { ...span, style: fitted } : span], this.width)[0];
  }

  private box(indent = 0) {
    return { x: this.theme.margin.x + indent, width: this.width - indent };
  }

  private push(row: Omit<Row, "block">): void {
    this.rows.push({ ...row, block: this.blockId });
  }

  /** Text that wraps and can continue on the next page. */
  paragraph(spans: Span[], options: RowOptions = {}): void {
    const { tag = "p", gap = 0, keepWithNext = false, align, indent, lineHeight } = options;
    const height = lineHeight ?? this.lineHeight;
    const box = this.box(indent);
    const lines = breakLines(spans, box.width);
    this.blockId++;
    lines.forEach((line, i) => {
      this.push({
        tag,
        height,
        gap: i === 0 ? gap : 0,
        keepWithNext: i === lines.length - 1 ? keepWithNext : keepLine(i, lines.length),
        items: placeLine(line, box, baseline(line, height), align),
      });
    });
  }

  bullets(lines: string[], options: { gap: number; indent?: number }): void {
    const style = this.style();
    const marker = this.span("•", style);
    const hang = this.theme.size * 1.15;
    const indent = options.indent ?? 0;
    const height = this.lineHeight;
    lines.forEach((text, index) => {
      const wrapped = breakLines([this.span(text, style)], this.width - indent - hang);
      if (wrapped.length === 0) return;
      this.blockId++;
      wrapped.forEach((line, i) => {
        const y = baseline(line, height);
        const items = placeLine(line, this.box(indent + hang), y);
        if (i === 0) {
          const markerLine = breakLines([marker], hang)[0];
          items.unshift(...placeLine(markerLine, this.box(indent), y));
        }
        this.push({
          tag: "li",
          height,
          gap: i > 0 ? 0 : index === 0 ? options.gap : this.theme.space.bullet,
          keepWithNext: keepLine(i, wrapped.length),
          items,
        });
      });
    });
  }

  /**
   * One line with text on both sides. The left side wraps beside the right one, or the
   * right side drops to its own line when it would squeeze the left too much.
   */
  split(left: Span[], right: Span | null, options: RowOptions = {}): void {
    const { tag = "p", gap = 0, keepWithNext = false, indent, lineHeight } = options;
    const height = lineHeight ?? this.lineHeight;
    const box = this.box(indent);
    const rightWidth = right?.text ? this.measure(right) : 0;
    if (!right?.text || rightWidth > box.width * 0.45) {
      if (left.length > 0)
        this.paragraph(left, { ...options, keepWithNext: right?.text ? true : keepWithNext });
      if (right?.text) this.paragraph([right], { ...options, gap: left.length > 0 ? 0 : gap });
      return;
    }
    const lines = breakLines(left, box.width - rightWidth - this.theme.size * 1.6);
    const rightLine = breakLines([right], box.width)[0];
    this.blockId++;
    const total = Math.max(1, lines.length);
    for (let i = 0; i < total; i++) {
      const y = baseline(lines[i] ?? rightLine, height);
      this.push({
        tag,
        height,
        gap: i === 0 ? gap : 0,
        keepWithNext: i === total - 1 ? keepWithNext : true,
        items: [...placeLine(lines[i], box, y), ...(i === 0 ? placeLine(rightLine, box, y, "right") : [])],
      });
    }
  }

  /** Two columns whose lines share baselines: a narrow label and the main text. */
  columns(label: Span[], main: Span[][], options: RowOptions & { indent: number; gutter: number }): void {
    const { tag = "p", gap = 0, keepWithNext = false, indent, gutter } = options;
    const height = this.lineHeight;
    const labelLines = breakLines(label, indent - gutter);
    const mainLines = main.flatMap((spans) => breakLines(spans, this.width - indent));
    const total = Math.max(labelLines.length, mainLines.length);
    this.blockId++;
    for (let i = 0; i < total; i++) {
      const y = baseline(mainLines[i] ?? labelLines[i], height);
      this.push({
        tag,
        height,
        gap: i === 0 ? gap : 0,
        keepWithNext: i === total - 1 ? keepWithNext : keepLine(i, total),
        items: [...placeLine(labelLines[i], this.box(), y), ...placeLine(mainLines[i], this.box(indent), y)],
      });
    }
  }

  /**
   * Short items such as contact details, spread over as few lines as possible. An item is
   * moved to the next line rather than cut. The separator sits in the middle of the space.
   */
  inline(items: Span[], options: RowOptions & { space: number; separator?: Span }): void {
    const { tag = "p", gap = 0, keepWithNext = false, align, indent, space, separator } = options;
    const height = options.lineHeight ?? this.lineHeight;
    const box = this.box(indent);
    const lines: { line: Line; x: number }[][] = [];
    let end = 0;
    for (const item of items) {
      for (const line of breakLines([item], box.width)) {
        const current = lines.at(-1);
        if (current && end + space + line.width <= box.width) {
          current.push({ line, x: end + space });
          end += space + line.width;
        } else {
          lines.push([{ line, x: 0 }]);
          end = line.width;
        }
      }
    }
    const separatorLine = separator && breakLines([separator], box.width)[0];
    this.blockId++;
    lines.forEach((entries, i) => {
      const y = baseline(entries[0]?.line, height);
      const last = entries.at(-1)!;
      const free = box.width - (last.x + last.line.width);
      const offset = align === "center" ? free / 2 : align === "right" ? free : 0;
      const at = (x: number, width: number) => ({ x: box.x + offset + x, width });
      this.push({
        tag,
        height,
        gap: i === 0 ? gap : 0,
        keepWithNext: i === lines.length - 1 ? keepWithNext : true,
        items: entries.flatMap(({ line, x }, j) => [
          ...(j > 0 ? placeLine(separatorLine, at(x - space, space), y, "center") : []),
          ...placeLine(line, at(x, line.width), y),
        ]),
      });
    });
  }

  /** A row with items placed by the template, such as a heading with rules. */
  custom(row: { tag: RowTag; height: number; gap: number; keepWithNext: boolean; items: Item[] }): void {
    this.blockId++;
    this.push(row);
  }

  /** A full-width line, `gap` points below the top of its row. */
  rule(options: { gap: number; thickness: number; color: string }): Item {
    return {
      kind: "rule",
      x: this.theme.margin.x,
      y: options.gap,
      width: this.width,
      height: options.thickness,
      color: options.color,
    };
  }
}
