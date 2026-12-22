import "server-only";
import { COMMON_WORDS, DEGREES, SKILL_BEGINNINGS, SKILL_ENDINGS, TERMS, type Spelling } from "./terms";

/** Finds what a job description asks for and whether a resume mentions it. No AI involved. */

const MAX_KEYWORDS = 25;

/** "similar": the resume uses the same words, but not as the phrase the employer wrote. */
export type Match = "found" | "similar" | "missing";

export interface Keyword {
  term: string;
  /** Times the job description mentions it. */
  count: number;
  /** Share of the keyword score. */
  weight: number;
  match: Match;
}

/* -------------------------------------------------------------- Comparing words */

/** One kind of quote, hyphen, space and "and", so that spellings compare. */
function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ & /g, " and ");
}

/** Cuts endings off, so "managed", "managing" and "management" compare as equal. */
export function stem(word: string): string {
  let value = word.toLowerCase().replace(/'s?$/, "");
  if (value.length <= 3) return value;
  if (/^analy[sz](?:e[ds]?|ing|is)$/.test(value)) return "analys";
  value = value
    .replace(/mme(s?)$/, "m$1")
    .replace(/our(?=s?$|ed$|ing$)/, "or")
    .replace(/is(?=ation|e$|es$|ed$|ing$)/, "iz")
    .replace(/ys(?=e$|es$|ed$|ing$)/, "yz");
  if (/[^aeiou]ies$/.test(value)) value = `${value.slice(0, -3)}y`;
  else if (/(?:ss|x|z|ch|sh)es$/.test(value)) value = value.slice(0, -2);
  else if (/[^siu]s$/.test(value)) value = value.slice(0, -1);
  for (const ending of ["ization", "ment", "ing", "ed", "ion"]) {
    const rest = value.slice(0, -ending.length);
    if (value.endsWith(ending) && rest.length >= 3 && /[aeiouy]/.test(rest)) {
      value = ending === "ization" ? `${rest}iz` : rest;
      break;
    }
  }
  return value.replace(/e$/, "").replace(/([^aeiou])\1$/, "$1");
}

const WORD = /\p{L}[\p{L}\p{N}]*(?:['+#&.-]+[\p{L}\p{N}]+)*[+#]*/gu;

const stemsOf = (line: string) => (line.match(WORD) ?? []).flatMap((word) => word.split(/[-.]/)).map(stem);

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Matches a spelling as whole words. "Power BI" also stands for "PowerBI" and "Power-BI". */
function toPattern({ text, rule }: Spelling): RegExp {
  const parts = text.split(/(?<=.)[\s./-]+/).map(escape);
  const plural = /\p{L}{3}$/u.test(text) ? "(?:e?s)?" : "";
  const body = parts.join("[\\s./-]*") + plural;
  if (rule === "listed") {
    const before = "(?<=^|[-•*,/(|;:]\\s*|\\b(?:in|with|and|or|of|using)\\s+)";
    const after = "(?=\\s*(?:[,/;).|]|$|\\b(?:and|or|programming|language|is|for)\\b))";
    return new RegExp(`${before}${body}${after}`, "gmu");
  }
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}+#])`, rule === "any" ? "giu" : "gu");
}

interface Term {
  /** `hint` lets the slow pattern be skipped when the text cannot contain it. */
  spellings: { text: string; hint: string; pattern: RegExp }[];
  /** Word stems for a looser comparison, empty when that would be misleading. */
  stems: string[];
}

/** Cutting the endings off these gives a word with another meaning. */
const KEEP_WHOLE = new Set(["accounting", "statistics", "underwriting", "treasury"]);

const terms: Term[] = TERMS.map((spellings) => {
  const { text, rule } = spellings[0]!;
  const isLoose = rule === "any" && /^[\p{L}\s-]+$/u.test(text) && !KEEP_WHOLE.has(text.toLowerCase());
  return {
    spellings: spellings.map((spelling) => ({
      text: spelling.text,
      hint: (/[\p{L}\p{N}]+/u.exec(spelling.text)?.[0] ?? "").toLowerCase(),
      pattern: toPattern(spelling),
    })),
    stems: isLoose ? stemsOf(text) : [],
  };
});

/** Longest first, so "SQL Server" is taken before "SQL". */
const spellingsByLength = terms
  .flatMap((term) => term.spellings.map((spelling) => ({ term, ...spelling })))
  .sort((a, b) => b.text.length - a.text.length);

/* ------------------------------------------------------ Reading a job description */

type Part = "ignored" | "duties" | "required" | "preferred";

const PART_WEIGHT: Record<Part, number> = { ignored: 0, duties: 1, required: 1.5, preferred: 0.75 };

const HEADING_WORDS = new Set(
  `a about abilities additional and apply are as at basic benefits bonus bring candidate company compensation
  competencies core criteria culture day description desirable desired details do duties education educational
  eligibility essential experience expertise for good have how ideal in job join key knowledge life like
  looking main minimum must must-have need nice of offer opportunity other our overview perks plus position
  preferred primary professional profile qualification qualifications required requirement requirements
  responsibilities responsibility role roles salary skill skills specification summary team technical the
  this to tools us values we we're what who why will you you'll your nice-to-have good-to-have`.split(/\s+/),
);

function classifyHeading(line: string): Part | null {
  const words = line.toLowerCase().match(/[\p{L}'-]+/gu) ?? [];
  if (words.length === 0 || words.length > 8 || /[.!?]$/.test(line)) return null;
  const text = words.join(" ");
  const isRole = /\b(?:role|job|position|opportunity|team)\b/.test(text);
  if (words[0] === "about" && words.length <= 6 && !isRole) return "ignored";
  if (!words.every((word) => HEADING_WORDS.has(word))) return null;
  if (
    /benefit|perks|offer|why|who we are|compensation|salary|how to apply|culture|values|\blife\b/.test(text)
  )
    return "ignored";
  if (/nice|good to have|good-to-have|preferred|bonus|plus|desir/.test(text)) return "preferred";
  if (
    /require|qualification|skill|must|need|you have|you bring|eligib|experience|expertise|competenc|looking|knowledge|who you are|tools/.test(
      text,
    )
  )
    return "required";
  return "duties";
}

const NOT_ABOUT_THE_WORK =
  /equal opportunit|regardless of|without regard to|sexual orientation|health insurance|medical insurance|paid (?:time off|leaves?)|provident fund|gratuity|\bCTC\b|\bLPA\b|\bsalary\b/i;

const SENTENCE_BREAK = /(?<=[.!?])\s+(?=\p{Lu})|\s+[•◦▪●*]\s+|\s+-\s+(?=\p{Lu})/u;

/** Sorts the lines by what they are about and drops the ones about the employer and the pay. */
function readParts(description: string, dropsIgnored: boolean): Record<Exclude<Part, "ignored">, string> {
  const parts: Record<Part, string[]> = { ignored: [], duties: [], required: [], preferred: [] };
  let current: Part = "duties";
  for (const raw of normalize(description).split("\n")) {
    const line = raw.replace(/^[\s•◦▪●‣∙·*–—>-]+/, "").trim();
    if (!line) continue;
    const heading = classifyHeading(line.replace(/\s*:$/, ""));
    if (heading) {
      current = heading;
      continue;
    }
    const [, label, rest] = /^([^:]{3,60}):\s+(.+)$/.exec(line) ?? [];
    const own = label ? classifyHeading(label) : null;
    const part = own ?? current;
    for (const sentence of (own ? rest! : line).split(SENTENCE_BREAK)) {
      // Text pasted without line breaks can be one long "sentence". That is worth keeping.
      if (NOT_ABOUT_THE_WORK.test(sentence) && sentence.length < 200) continue;
      parts[part === "ignored" && !dropsIgnored ? "duties" : part].push(sentence);
    }
  }
  return {
    duties: parts.duties.join("\n"),
    required: parts.required.join("\n"),
    preferred: parts.preferred.join("\n"),
  };
}

/** Names of the employer, which would otherwise look like names of tools. */
function employerNames(description: string): Set<string> {
  const text = normalize(description);
  const names = new Set<string>();
  const add = (value: string) => {
    for (const word of value.match(WORD) ?? []) names.add(word.toLowerCase());
  };
  const company =
    /((?:\p{Lu}[\p{L}\p{N}&.'-]{0,30}\s+){1,5})(?:Pvt|Private|Ltd|Limited|Inc|LLP|LLC|Corp|Corporation)\b/gu;
  const mention = /\b(?:at|join|about|why)\s+((?:\p{Lu}[\p{L}\p{N}&'-]{0,30}\s){1,4})/giu;
  for (const [, name] of text.matchAll(company)) add(name!);
  for (const [, name] of text.matchAll(mention)) if (/^\p{Lu}/u.test(name!)) add(name!);
  return names;
}

interface Candidate {
  term: string;
  key: string;
  count: number;
  importance: number;
  find: (resume: ResumeText) => Match;
}

interface ResumeText {
  text: string;
  hints: string;
  lines: string[][];
}

const containsRun = (line: string[], run: string[]) =>
  line.some((_, i) => run.every((value, j) => line[i + j] === value));

function findStems(resume: ResumeText, stems: string[]): Match {
  if (stems.length === 0) return "missing";
  if (resume.lines.some((line) => containsRun(line, stems))) return "found";
  const isSpread =
    stems.length > 1 && resume.lines.some((line) => stems.every((value) => line.includes(value)));
  return isSpread ? "similar" : "missing";
}

function findTerm(resume: ResumeText, term: Term): Match {
  const isWritten = term.spellings.some(({ hint, pattern }) => {
    pattern.lastIndex = 0;
    return resume.hints.includes(hint) && pattern.test(resume.text);
  });
  if (isWritten) return "found";
  return findStems(resume, term.stems) === "missing" ? "missing" : "similar";
}

const DEGREE = /^(?:[BM]\.?(?:E|Tech|Sc|Com|A|CA|BA|S|Ed|Arch|Pharm|Des|Phil)|PGDM|Ph\.?D)$/i;

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** Names and phrases that are not in the list of known terms. */
function unknownTerms(
  text: string,
  isEmployer: (word: string) => boolean,
): { term: string; kind: "name" | "phrase" | "word" }[] {
  const found: { term: string; kind: "name" | "phrase" | "word" }[] = [];
  const isCommon = (word: string) =>
    COMMON_WORDS.has(word.toLowerCase().replace(/'.*/, "")) || isEmployer(word) || DEGREE.test(word);

  for (const line of text.split("\n")) {
    const letters = line.replace(/[^\p{L}]/gu, "");
    const isShouted = letters.length > 12 && letters.replace(/[^\p{Lu}]/gu, "").length > letters.length * 0.6;
    const words = [...line.matchAll(WORD)].map((match) => ({
      text: match[0].replace(/'s$/, ""),
      index: match.index,
      end: match.index + match[0].length,
    }));
    const isTitle =
      words.length > 1 &&
      !line.includes(",") &&
      words.every((word) => word.text.length < 4 || /^\p{Lu}/u.test(word.text));
    const follows = (i: number) => i > 0 && line.slice(words[i - 1]!.end, words[i]!.index) === " ";

    let name: string[] = [];
    const endName = () => {
      if (name.length > 0 && name.length <= 4) found.push({ term: name.join(" "), kind: "name" });
      name = [];
    };
    words.forEach((word, i) => {
      const lower = word.text.toLowerCase();

      if (SKILL_ENDINGS.has(lower)) {
        const start: string[] = [];
        for (let j = i; j > 0 && follows(j) && start.length < 2; j--) {
          const before = words[j - 1]!.text;
          const isUsable =
            !isCommon(before) || (SKILL_BEGINNINGS.has(before.toLowerCase()) && !isEmployer(before));
          if (before.length < 3 || !isUsable) break;
          start.unshift(before);
        }
        // "warehouse inventory planning" is as good as it gets, a lone "planning" says nothing.
        if (start.length > 0) {
          const phrase = [...start, word.text];
          found.push({
            term: phrase.map((part) => (/^\p{Lu}\p{Ll}/u.test(part) ? part.toLowerCase() : part)).join(" "),
            kind: "phrase",
          });
          name = [];
          return;
        }
      }

      if (isShouted || isTitle) return;
      const isStart = i === 0 || /[.!?:]\s*$/.test(line.slice(Math.max(0, word.index - 2), word.index));
      const isMarked = /\p{Lu}.*\p{Lu}|\p{Lu}\p{N}|\p{L}[+#]/u.test(word.text) && word.text.length <= 20;
      const isName = isMarked || (/^\p{Lu}\p{Ll}/u.test(word.text) && !isStart);
      if (!isName || isCommon(word.text) || word.text.length < 2) {
        endName();
        if (lower.length >= 4 && !isCommon(lower) && !SKILL_ENDINGS.has(lower))
          found.push({ term: lower, kind: "word" });
        return;
      }
      if (!follows(i)) endName();
      name.push(word.text);
    });
    endName();
  }
  return found;
}

function collect(parts: ReturnType<typeof readParts>, isEmployer: (word: string) => boolean): Candidate[] {
  const known = new Map<Term, { name: string; count: number; weight: number }>();
  const unknown = new Map<string, { term: string; kind: string; count: number; weight: number }>();

  for (const part of ["required", "duties", "preferred"] as const) {
    let text = parts[part];
    const weight = PART_WEIGHT[part];
    const hints = text.toLowerCase();
    for (const { term, text: name, hint, pattern } of spellingsByLength) {
      if (!hints.includes(hint)) continue;
      let count = 0;
      // Blanking what was found keeps shorter spellings from counting it again.
      text = text.replace(pattern, (match) => {
        count++;
        return "\u0001".repeat(match.length);
      });
      if (count === 0) continue;
      // The longest wording in the job description is the one worth repeating.
      const entry = known.get(term) ?? { name, count: 0, weight: 0 };
      known.set(term, { ...entry, count: entry.count + count, weight: Math.max(entry.weight, weight) });
    }
    for (const { term, kind } of unknownTerms(text, isEmployer)) {
      const key = stemsOf(term).join(" ");
      const entry = unknown.get(key) ?? { term, kind, count: 0, weight: 0 };
      unknown.set(key, { ...entry, count: entry.count + 1, weight: Math.max(entry.weight, weight) });
    }
  }

  const repeated = (count: number) => 1 + 0.25 * (Math.min(count, 4) - 1);
  const candidates: Candidate[] = [...known].map(([term, { name, count, weight }]) => ({
    term: /^\p{Ll}[\p{Ll}\d]*[\p{Lu}+]/u.test(name) || name === "dbt" ? name : capitalize(name),
    key: name.toLowerCase(),
    count,
    importance: weight * repeated(count),
    find: (resume) => findTerm(resume, term),
  }));

  const extra = [...unknown]
    // An ordinary word only stands out when the text keeps coming back to it.
    .filter(([, { kind, count }]) => kind !== "word" || count >= 3)
    .map(([key, { term, kind, count, weight }]): Candidate => ({
      term: capitalize(term),
      key,
      count,
      importance:
        weight * repeated(count) * (kind === "word" ? 0.5 : kind === "name" && count === 1 ? 0.6 : 0.8),
      find: (resume) => findStems(resume, key.split(" ")),
    }))
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 10);
  // "vendor payment processing" and "payment processing" are one skill.
  const kept = extra.filter(
    (entry) => !extra.some((other) => other !== entry && ` ${other.key} `.includes(` ${entry.key} `)),
  );
  return [...candidates, ...kept];
}

/** Job descriptions often accept one of several degrees, so only one of them counts. */
function degree(description: string, resume: string): Candidate | null {
  const asked = DEGREES.filter((entry) => entry.asked.test(description));
  if (asked.length === 0) return null;
  const held = asked.find((entry) => entry.held.test(resume));
  const { name } = held ?? asked[0]!;
  return { term: name, key: name, count: 1, importance: 1.25, find: () => (held ? "found" : "missing") };
}

/**
 * The keywords of a job description, most important first. `lines` is the text of the resume,
 * one entry per printed line.
 */
export function matchKeywords(description: string, lines: string[]): Keyword[] {
  const clean = lines.map(normalize);
  // The bar keeps words of two neighbouring lines from being read as one phrase.
  const text = clean.join(" | ");
  const resume: ResumeText = { text, hints: text.toLowerCase(), lines: clean.map(stemsOf) };

  const names = employerNames(description);
  const isEmployer = (word: string) => names.has(word.toLowerCase());
  let candidates = collect(readParts(description, true), isEmployer);
  // Without headings we recognise, everything can end up under "About us".
  if (candidates.length < 5) candidates = collect(readParts(description, false), isEmployer);
  const asked = degree(normalize(description), text);
  if (asked) candidates.push(asked);

  return candidates
    .sort((a, b) => b.importance - a.importance || b.count - a.count)
    .slice(0, MAX_KEYWORDS)
    .map(({ term, count, importance, find }) => ({ term, count, weight: importance, match: find(resume) }));
}
