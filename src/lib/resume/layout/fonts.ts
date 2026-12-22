import data from "./font-metrics.json";

export type FontKey =
  | "LibreFranklin-Regular"
  | "LibreFranklin-SemiBold"
  | "LibreFranklin-Italic"
  | "Inter-Regular"
  | "Inter-SemiBold"
  | "Inter-Italic"
  | "SourceSerif4-Regular"
  | "SourceSerif4-SemiBold"
  | "SourceSerif4-Italic";

/** Turned off everywhere so the browser and the PDF space letters the same way. */
export const PDF_FONT_FEATURES = { liga: false, clig: false, calt: false, dlig: false } as const;

interface Font {
  capHeight: number;
  widths: Map<number, number>;
  left: number[];
  right: number[];
  columns: number;
  values: number[];
}

interface RawFont {
  unitsPerEm: number;
  capHeight: number;
  widths: [number, number[]][];
  kern: { left: number[]; right: number[]; columns: number; values: number[] };
}

const kernIndex = new Map(Array.from(data.kernChars, (char, i) => [char.codePointAt(0)!, i]));
const loaded = new Map<FontKey, Font>();

function getFont(key: FontKey): Font {
  let font = loaded.get(key);
  if (!font) {
    const raw = (data.fonts as unknown as Record<FontKey, RawFont>)[key];
    const scale = 1 / raw.unitsPerEm;
    const widths = new Map<number, number>();
    for (const [start, values] of raw.widths) {
      values.forEach((width, i) => widths.set(start + i, width * scale));
    }
    font = {
      capHeight: raw.capHeight * scale,
      widths,
      ...raw.kern,
      values: raw.kern.values.map((value) => value * scale),
    };
    loaded.set(key, font);
  }
  return font;
}

export function capHeight(key: FontKey, size: number): number {
  return getFont(key).capHeight * size;
}

/** Width in points. Tracking is added after every character, as SVG and PDF both do. */
export function measure(text: string, key: FontKey, size: number, tracking = 0): number {
  const font = getFont(key);
  let ems = 0;
  let count = 0;
  let previous: number | undefined;
  for (const char of text) {
    const code = char.codePointAt(0)!;
    ems += font.widths.get(code) ?? 0;
    const current = kernIndex.get(code);
    if (previous !== undefined && current !== undefined) {
      ems += font.values[font.left[previous]! * font.columns + font.right[current]!] ?? 0;
    }
    previous = current;
    count++;
  }
  return ems * size + count * tracking;
}

const REPLACEMENTS: Record<string, string> = {
  "\u2011": "-",
  "\u2012": "–",
  "\u2015": "—",
  "\u2212": "-",
  "\u2192": "->",
  "\u2190": "<-",
  "\u21d2": "=>",
  "\u25cf": "•",
  "\u25aa": "•",
  "\u25a0": "•",
  "\u25e6": "•",
  "\u2023": "•",
  "\u2713": "•",
  "\u2714": "•",
  "\u2032": "’",
  "\u2033": "”",
  "\u201b": "‘",
  "\u201f": "“",
  "\u2044": "/",
  "\ufb01": "fi",
  "\ufb02": "fl",
};

const SPACES = /[\t\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g;
const INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\ufe00-\ufe0f\ufeff]/g;

/**
 * Makes text printable in the given font. Characters the font does not have are
 * reported through `onMissing` and left out, never drawn as empty boxes.
 */
export function printable(text: string, key: FontKey, onMissing: (char: string) => void): string {
  const { widths } = getFont(key);
  let result = "";
  for (const char of text.normalize("NFC").replace(SPACES, " ").replace(INVISIBLE, "")) {
    if (widths.has(char.codePointAt(0)!)) result += char;
    else if (REPLACEMENTS[char]) result += REPLACEMENTS[char];
    else if (char === "\n") result += " ";
    else onMissing(char);
  }
  return result.replace(/ {2,}/g, " ");
}
