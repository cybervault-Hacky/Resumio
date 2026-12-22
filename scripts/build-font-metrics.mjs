/**
 * Extracts glyph widths and kerning from the TTFs in assets/fonts into
 * src/lib/resume/layout/font-metrics.json.
 *
 * The layout engine measures text with this file in the browser (live preview)
 * and on the server (PDF), so both always break lines and pages identically.
 *
 * Run it again whenever a font in assets/fonts changes:
 *   node scripts/build-font-metrics.mjs
 *
 * The matching web fonts in public/fonts must cover the same characters:
 *   pyftsubset assets/fonts/<Name>.ttf --flavor=woff2 \
 *     --layout-features=kern,mark,mkmk,ccmp,locl \
 *     --unicodes="$(node scripts/build-font-metrics.mjs --ranges)" \
 *     --output-file=public/fonts/<Name>.woff2
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FONTS = [
  "LibreFranklin-Regular",
  "LibreFranklin-SemiBold",
  "LibreFranklin-Italic",
  "Inter-Regular",
  "Inter-SemiBold",
  "Inter-Italic",
  "SourceSerif4-Regular",
  "SourceSerif4-SemiBold",
  "SourceSerif4-Italic",
];

/** Unicode ranges the resume fonts are allowed to use. */
const RANGES = [
  [0x20, 0x7e],
  [0xa0, 0x24f],
  [0x2b0, 0x2ff],
  [0x370, 0x3ff],
  [0x400, 0x52f],
  [0x1e00, 0x1eff],
  [0x2010, 0x2027],
  [0x2030, 0x205e],
  [0x2070, 0x209f],
  [0x20a0, 0x20c0],
  [0x2100, 0x218f],
  [0x2190, 0x22ff],
  [0x25a0, 0x25ff],
  [0x2700, 0x27bf],
];

if (process.argv.includes("--ranges")) {
  const hex = (n) => n.toString(16).toUpperCase().padStart(4, "0");
  console.log(RANGES.map(([a, b]) => `U+${hex(a)}-${hex(b)}`).join(","));
  process.exit(0);
}

/** Must match the font features used by the PDF writer and the SVG preview. */
const FEATURES = { liga: false, clig: false, calt: false, dlig: false };

const KERN_CHARS = [
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
  ...".,:;-–—'\"‘’“”()/&@+ ",
];

function widthRuns(font) {
  const covered = new Set(font.characterSet);
  const runs = [];
  let current = null;
  for (const [from, to] of RANGES) {
    for (let cp = from; cp <= to; cp++) {
      if (!covered.has(cp)) {
        current = null;
        continue;
      }
      if (!current || current[0] + current[1].length !== cp) {
        current = [cp, []];
        runs.push(current);
      }
      current[1].push(Math.round(font.glyphForCodePoint(cp).advanceWidth));
    }
  }
  return runs;
}

/** Kerning is class based in all of these fonts, so identical rows/columns collapse. */
function kerning(font) {
  const advance = new Map(
    KERN_CHARS.map((c) => [c, font.layout(c, FEATURES).advanceWidth]),
  );
  const table = KERN_CHARS.map((a) =>
    KERN_CHARS.map((b) =>
      Math.round(
        font.layout(a + b, FEATURES).advanceWidth - advance.get(a) - advance.get(b),
      ),
    ),
  );
  const collapse = (vectors) => {
    const seen = new Map();
    const unique = [];
    const index = vectors.map((v) => {
      const key = v.join();
      if (!seen.has(key)) {
        seen.set(key, unique.length);
        unique.push(v);
      }
      return seen.get(key);
    });
    return { index, unique };
  };
  const rows = collapse(table);
  const columns = collapse(KERN_CHARS.map((_, i) => rows.unique.map((r) => r[i])));
  return {
    left: rows.index,
    right: columns.index,
    columns: columns.unique.length,
    values: rows.unique.flatMap((_, r) => columns.unique.map((c) => c[r])),
  };
}

const fonts = {};
for (const name of FONTS) {
  const font = fontkit.openSync(path.join(ROOT, "assets/fonts", `${name}.ttf`));
  fonts[name] = {
    unitsPerEm: font.unitsPerEm,
    ascent: font.ascent,
    descent: font.descent,
    capHeight: font.capHeight,
    widths: widthRuns(font),
    kern: kerning(font),
  };
  const k = fonts[name].kern;
  console.log(
    `${name}: ${fonts[name].widths.reduce((n, r) => n + r[1].length, 0)} characters, ` +
      `${k.values.length / k.columns}x${k.columns} kerning classes`,
  );
}

const out = path.join(ROOT, "src/lib/resume/layout/font-metrics.json");
writeFileSync(out, JSON.stringify({ kernChars: KERN_CHARS.join(""), fonts }));
console.log(`Wrote ${path.relative(ROOT, out)}`);
