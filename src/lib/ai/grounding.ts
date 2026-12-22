/**
 * Checks generated text against what the user wrote. The AI is told not to invent facts.
 * This catches it when it does: figures, names and qualifications must come from the source.
 */

const NUMBER_WORDS = new Map<string, number>([
  ...Array.from(
    "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(
      " ",
    ),
    (word, i) => [word, i + 1] as const,
  ),
  ...Array.from(
    "thirty forty fifty sixty seventy eighty ninety".split(" "),
    (word, i) => [word, (i + 3) * 10] as const,
  ),
]);

const MULTIPLIERS: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  lakh: 1e5,
  lac: 1e5,
  million: 1e6,
  mn: 1e6,
  crore: 1e7,
  cr: 1e7,
  billion: 1e9,
};

const NUMBER =
  /(\d[\d,]*(?:\.\d+)?)\s*(%|per\s?cent\b|k\b|thousand\b|lakhs?\b|lacs?\b|million\b|mn\b|crores?\b|cr\b|billion\b)?/gi;

/** Claims about size, growth or qualifications. If the output makes one, the source must too. */
const CLAIMS = [
  /\bdozens?\b/i,
  /\bhundreds?\b/i,
  /\bthousands?\b/i,
  /\bla(?:kh|c)s?\b/i,
  /\bcrores?\b/i,
  /\bmillions?\b/i,
  /\bbillions?\b/i,
  /\bdecades?\b/i,
  /\b(?:doubl\w*|twice|two-?fold)\b/i,
  /\b(?:tripl\w*|three-?fold)\b/i,
  /\b(?:quadrupl\w*|four-?fold|five-?fold|ten-?fold)\b/i,
  /\b(?:half|halv\w+)\b/i,
  /\bcertif\w+/i,
  /\blicen[sc]\w+/i,
  /\baccredit\w+/i,
  /\baward\w*/i,
  /\bdegrees?\b/i,
  // Short forms need a dot or space after the letter, so prose such as "be" and "bed" is not a degree.
  /\b(?:bachelor\w*|b(?:\.\s?|\s)(?:sc|com|tech|arch|pharm|e|a|ed|ca)\b|b(?:sc|com|tech|arch|pharm)\b)/i,
  // Uppercase on its own: "BE", "BA".
  /\bBE\b|\bBA\b|\bMA\b/,
  /\b(?:masters?\s+(?:of|in|degree)|master['’]s|m(?:\.\s?|\s)(?:sc|com|tech|phil|a)\b|m(?:sc|com|tech|phil)\b)/i,
  /\bmba\b/i,
  /\b(?:ph\.?\s?d\b|doctora\w+)/i,
  /\bdiplomas?\b/i,
  /\bmedal\w*/i,
  /\bscholar\w*/i,
  /\bpatent\w*/i,
  /\bpubli(?:shed|cations?)\b/i,
  /\bchartered\b/i,
  /\b(?:valedictorian|topper|rank(?:ed|s)?)\b/i,
];

/** Different spellings of one name. */
const SAME_NAME = [
  ["js", "javascript"],
  ["ts", "typescript"],
  ["postgres", "postgresql"],
  ["mongo", "mongodb"],
  ["k8s", "kubernetes"],
  ["ms", "microsoft"],
];

/** A maker's name the AI may add to a product the user named. */
const MAKERS: Record<string, RegExp> = {
  microsoft: /\b(?:excel|word|powerpoint|power\s?bi|outlook|teams|azure|office|access|sharepoint)\b/i,
  ms: /\b(?:excel|word|powerpoint|outlook|office|access)\b/i,
  google: /\b(?:sheets|docs|analytics|ads|adwords|gmail|slides)\b/i,
  adobe: /\b(?:photoshop|illustrator|indesign|premiere|lightroom|acrobat)\b/i,
};

const MONTHS = new Set(
  "january february march april june july august september october november december".split(" "),
);

const compact = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, "");

interface Figure {
  raw: string;
  value: number;
  isPercent: boolean;
}

function figures(value: string): Figure[] {
  return Array.from(value.matchAll(NUMBER), ([raw, digits, unit]) => {
    const suffix = unit?.toLowerCase().replace(/s$/, "") ?? "";
    return {
      raw: raw.trim(),
      value: Number(digits!.replace(/,/g, "")) * (MULTIPLIERS[suffix] ?? 1),
      isPercent: suffix === "%" || suffix.startsWith("per"),
    };
  });
}

const LONGEST_NAME = 4;

/** Every run of up to four neighbouring words, joined, so "Power BI" and "powerbi" are equal. */
function joinedWords(value: string): Set<string> {
  const words = value.toLowerCase().match(/[\p{L}\p{N}+#]+/gu) ?? [];
  const joined = new Set<string>();
  words.forEach((_, start) => {
    for (let length = 1; length <= LONGEST_NAME; length++)
      joined.add(words.slice(start, start + length).join(""));
  });
  for (const names of SAME_NAME)
    if (names.some((name) => joined.has(name))) names.forEach((name) => joined.add(name));
  return joined;
}

function findUnknownFigures(output: string, source: string): string[] {
  const known = figures(source);
  const plain = new Set(known.map(({ value }) => value));
  const percents = new Set(known.filter(({ isPercent }) => isPercent).map(({ value }) => value));
  const wordValues = (text: string) =>
    (text.toLowerCase().match(/\p{L}+/gu) ?? []).flatMap((word) => {
      const value = NUMBER_WORDS.get(word);
      return value === undefined ? [] : [{ word, value }];
    });
  for (const { value } of wordValues(source)) plain.add(value);

  return [
    ...figures(output)
      .filter(({ value, isPercent }) => !(isPercent ? percents : plain).has(value))
      .map(({ raw }) => raw),
    // "One" is too common in ordinary phrases to count as a figure.
    ...wordValues(output)
      .filter(({ value }) => value > 1 && !plain.has(value))
      .map(({ word }) => word),
  ];
}

function findUnknownNames(output: string, source: string): string[] {
  const known = joinedWords(source);
  const unknown: string[] = [];

  // Every sentence starts with a capital. A first word only counts as a name when it has
  // another capital in it, as in "AWS" or "SaaS".
  for (const sentence of output.split(/(?<=[.!?:;])\s+|\n+/)) {
    const words = (sentence.match(/[\p{L}\p{N}][\p{L}\p{N}.+#'’]*/gu) ?? []).map((word) =>
      word.replace(/['’]s$/u, "").replace(/[.'’]+$/u, ""),
    );
    words.forEach((word, i) => {
      if (!(i === 0 ? /^.+\p{Lu}/u : /\p{Lu}/u).test(word)) return;
      const lower = word.toLowerCase();
      for (let start = Math.max(0, i - LONGEST_NAME + 1); start <= i; start++) {
        for (let end = i + 1; end <= start + LONGEST_NAME; end++) {
          if (known.has(compact(words.slice(start, end).join("")))) return;
        }
      }
      // "APIs" for "API".
      if (word.endsWith("s") && known.has(compact(word.slice(0, -1)))) return;
      if (MAKERS[lower]?.test(source)) return;
      if (MONTHS.has(lower) && known.has(lower.slice(0, 3))) return;
      unknown.push(word);
    });
  }
  return unknown;
}

/** Lists the details in `output` that `source` does not support. Empty means it can be shown. */
export function findUnsupported(output: string, source: string): string[] {
  // "6 lakh" is one figure, so its unit is not a claim of its own.
  const withoutFigures = output.replace(NUMBER, " ");
  const claims = CLAIMS.flatMap((claim) => {
    const word = claim.exec(withoutFigures)?.[0];
    return word && !claim.test(source) ? [word] : [];
  });
  return [
    ...new Set([...findUnknownFigures(output, source), ...claims, ...findUnknownNames(output, source)]),
  ];
}
