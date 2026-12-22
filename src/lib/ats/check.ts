import "server-only";
import { splitSkills, toHref, toLines } from "@/lib/resume/format";
import { layoutResume } from "@/lib/resume/layout";
import type { ItemOf, ResumeDocument, Section, SectionOf, SectionType } from "@/lib/resume/schema";
import { compareDates, readDate, type ReadDate } from "./dates";
import { matchKeywords, type Keyword } from "./keywords";
import type { AtsCheck, AtsReport, AtsSection, CheckGroup } from "./types";

/** Below this there is too little text for its formatting to earn points. */
const ENOUGH_WORDS = 120;

/** Share of the total score. Without a job description the first part is left out. */
const SHARES: Record<CheckGroup, number> = { keywords: 60, completeness: 25, formatting: 15 };

const LENGTH = "Length";

/** Headings that parsers look for. Compared in lower case, without "and" and punctuation. */
const HEADINGS: Partial<Record<SectionType, string[]>> = {
  summary: [
    "professional summary",
    "summary",
    "profile",
    "professional profile",
    "career summary",
    "executive summary",
    "summary of qualifications",
    "objective",
    "career objective",
    "professional objective",
    "about me",
    "about",
    "personal statement",
  ],
  experience: [
    "work experience",
    "experience",
    "professional experience",
    "employment history",
    "employment",
    "work history",
    "career history",
    "internships",
    "internship",
    "internship experience",
    "relevant experience",
    "industry experience",
    "work experience internships",
    "teaching experience",
    "clinical experience",
  ],
  education: [
    "education",
    "academic background",
    "academic qualifications",
    "educational qualifications",
    "educational qualification",
    "education training",
    "qualifications",
    "academics",
    "academic details",
    "educational background",
    "academic history",
  ],
  skills: [
    "skills",
    "technical skills",
    "key skills",
    "core skills",
    "core competencies",
    "skills tools",
    "areas of expertise",
    "expertise",
    "technologies",
    "skills expertise",
    "professional skills",
    "tools technologies",
    "technical expertise",
    "skills summary",
  ],
  projects: [
    "projects",
    "personal projects",
    "academic projects",
    "key projects",
    "selected projects",
    "project experience",
    "project work",
    "project",
  ],
  certifications: [
    "certifications",
    "certificates",
    "certification",
    "licenses",
    "licences",
    "licenses certifications",
    "licences certifications",
    "courses",
    "training",
    "certifications training",
    "courses certifications",
    "training certifications",
    "professional certifications",
    "certifications courses",
  ],
  languages: ["languages", "language skills", "languages known", "language proficiency"],
  awards: [
    "awards",
    "honours",
    "honors",
    "awards honours",
    "awards honors",
    "honours awards",
    "honors awards",
    "achievements",
    "awards achievements",
    "accomplishments",
    "recognition",
    "awards recognition",
    "achievements awards",
  ],
};

const headingKey = (title: string) =>
  title
    .toLowerCase()
    .replace(/\band\b/g, " ")
    .replace(/[^\p{L}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/* --------------------------------------------------------------- Reading a resume */

const isFilled = (value: string) => value.trim().length > 0;

function hasContent(section: Section): boolean {
  if (section.type === "personal") return isFilled(section.content.fullName);
  if (section.type === "summary") return isFilled(section.content.text);
  return section.content.items.some((item) =>
    Object.entries(item).some(([key, value]) => key !== "id" && typeof value === "string" && isFilled(value)),
  );
}

/** Every line that is printed, without contact details. */
export function resumeLines(document: Pick<ResumeDocument, "sections">): string[] {
  const lines: string[] = [];
  const add = (...values: string[]) => lines.push(...values.map((value) => value.trim()).filter(Boolean));
  for (const section of document.sections) {
    if (!section.isVisible || !hasContent(section)) continue;
    switch (section.type) {
      case "personal":
        add(section.content.headline);
        break;
      case "summary":
        add(...toLines(section.content.text));
        break;
      case "experience":
        for (const item of section.content.items) add(item.role, item.company, ...toLines(item.description));
        break;
      case "education":
        for (const item of section.content.items)
          add(item.degree, item.institution, ...toLines(item.description));
        break;
      case "skills":
        for (const item of section.content.items) add(item.name, item.skills);
        break;
      case "projects":
        for (const item of section.content.items)
          add(item.name, item.technologies, ...toLines(item.description));
        break;
      case "certifications":
        for (const item of section.content.items) add(item.name, item.issuer);
        break;
      case "languages":
        for (const item of section.content.items) add([item.name, item.level].filter(isFilled).join(" "));
        break;
      case "awards":
        for (const item of section.content.items) add(item.title, item.issuer, ...toLines(item.description));
        break;
      case "custom":
        for (const item of section.content.items)
          add(item.title, item.subtitle, ...toLines(item.description));
        break;
    }
  }
  return lines;
}

const NAMES = {
  personal: "Contact details",
  summary: "Summary",
  experience: "Work experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  certifications: "Certifications",
  languages: "Languages",
  awards: "Awards",
  custom: "Custom",
} satisfies Record<SectionType, string>;

/** Reported even when the resume does not have them. */
const EXPECTED: SectionType[] = ["personal", "summary", "experience", "education", "skills"];

function readSections(document: ResumeDocument): AtsSection[] {
  const inResume = document.sections.map((section): AtsSection => {
    const isKnown = HEADINGS[section.type]?.includes(headingKey(section.title)) ?? true;
    return {
      name: section.type === "custom" ? section.title.trim() || "Untitled section" : NAMES[section.type],
      heading: section.title.trim(),
      status: !hasContent(section) ? "empty" : !section.isVisible ? "hidden" : isKnown ? "found" : "renamed",
    };
  });
  const types = new Set(document.sections.map((section) => section.type));
  const missing = EXPECTED.filter((type) => !types.has(type)).map((type): AtsSection => ({
    name: NAMES[type],
    heading: "",
    status: "missing",
  }));
  const isExpected = (index: number) => EXPECTED.includes(document.sections[index]!.type);
  // Optional sections that were never filled in are not worth mentioning.
  return [...inResume.filter(({ status }, i) => status !== "empty" || isExpected(i)), ...missing];
}

/* ------------------------------------------------------------------------- Checks */

interface Finding {
  group: Exclude<CheckGroup, "keywords">;
  label: string;
  weight: number;
  /** 1 when all is well, 0 when it is missing altogether. */
  ratio: number;
  advice: string;
}

const listOf = (values: string[], max = 3) => {
  const shown = values.slice(0, max);
  const rest = values.length - shown.length;
  if (rest > 0) return `${shown.join(", ")} and ${rest} more`;
  return shown.length < 2 ? shown.join("") : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
};

const jobName = (job: ItemOf<"experience">) =>
  [job.role.trim(), job.company.trim()].filter(Boolean).join(" at ") || "an untitled job";

const clip = (line: string) => (line.length > 60 ? `${line.slice(0, 57).trimEnd()}...` : line);

function visible<T extends SectionType>(document: ResumeDocument, type: T): SectionOf<T> | undefined {
  return document.sections.find(
    (section): section is SectionOf<T> => section.type === type && section.isVisible && hasContent(section),
  );
}

function checkCompleteness(document: ResumeDocument): Finding[] {
  const findings: Finding[] = [];
  const add = (label: string, weight: number, ratio: number, advice: string) =>
    findings.push({ group: "completeness", label, weight, ratio: Math.max(0, Math.min(1, ratio)), advice });

  const personal = visible(document, "personal")?.content;
  const digits = personal?.phone.replace(/\D/g, "").length ?? 0;
  add("Full name", 3, personal ? 1 : 0, "Add your full name in Personal Information.");
  add(
    "Email address",
    4,
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(personal?.email.trim() ?? "") ? 1 : 0,
    personal?.email.trim()
      ? "Check your email address. It does not look complete."
      : "Add your email address.",
  );
  add(
    "Phone number",
    3,
    digits >= 8 && digits <= 15 ? 1 : 0,
    digits > 0
      ? "Check your phone number. It does not have the usual number of digits."
      : "Add your phone number.",
  );
  add(
    "City",
    1,
    isFilled(personal?.location ?? "") ? 1 : 0,
    "Add your city. Some employers filter by location.",
  );
  add(
    "Job title under your name",
    1.5,
    isFilled(personal?.headline ?? "") ? 1 : 0,
    "Add the job title you do or want under your name.",
  );
  add(
    "Profile link",
    1,
    [personal?.linkedin, personal?.website, personal?.github].some((link) => isFilled(link ?? "")) ? 1 : 0,
    "Add a LinkedIn profile or portfolio if you have one.",
  );

  const summary = visible(document, "summary")?.content.text.trim() ?? "";
  const summaryWords = summary.split(/\s+/).filter(Boolean).length;
  add(
    "Summary",
    3,
    summaryWords === 0 ? 0 : summaryWords < 15 || summaryWords > 120 ? 0.5 : 1,
    summaryWords === 0
      ? "Add two or three sentences about what you do and your strongest relevant experience."
      : summaryWords < 15
        ? "Your summary is very short. Two or three sentences give a recruiter more to go on."
        : `Your summary has ${summaryWords} words. Aim for two or three sentences.`,
  );

  const jobs =
    visible(document, "experience")?.content.items.filter((job) => isFilled(job.role + job.company)) ?? [];
  const projects = visible(document, "projects")?.content.items.filter((item) => isFilled(item.name)) ?? [];
  const unnamed = jobs.filter((job) => !isFilled(job.role) || !isFilled(job.company));
  add(
    "Work experience",
    6,
    jobs.length === 0 ? (projects.length > 0 ? 0.6 : 0) : 1 - (0.6 * unnamed.length) / jobs.length,
    jobs.length === 0
      ? "Add your work experience. Internships, part-time jobs and volunteering count too."
      : `Give both a job title and an employer for ${listOf(unnamed.map(jobName))}.`,
  );

  const described = [
    ...jobs.map((job) => ({ name: jobName(job), lines: toLines(job.description) })),
    ...projects.map((project) => ({ name: project.name.trim(), lines: toLines(project.description) })),
  ].slice(0, 5);
  if (described.length > 0) {
    const thin = described.filter(({ lines }) => lines.length < 2);
    add(
      "Descriptions",
      4,
      described.reduce((total, { lines }) => total + Math.min(lines.length, 2) / 2, 0) / described.length,
      `Write at least two bullet points for ${listOf(thin.map(({ name }) => name))}.`,
    );
    const lines = described.flatMap((entry) => entry.lines);
    if (lines.length >= 3) {
      const withFigures = lines.filter((line) => /\d/.test(line)).length;
      add(
        "Results with figures",
        3,
        withFigures / lines.length / 0.25,
        withFigures === 0
          ? "None of your bullet points has a number. Where you know one, add it: how many, how much, how often."
          : "Few of your bullet points have a number. Where you know one, add it: how many, how much, how often.",
      );
    }
  }

  const studies = visible(document, "education")?.content.items ?? [];
  const complete = studies.filter((item) => isFilled(item.degree) && isFilled(item.institution));
  add(
    "Education",
    5,
    studies.length === 0 ? 0 : complete.length > 0 ? 1 : 0.5,
    studies.length === 0 ? "Add your education." : "Give both the course and the institution in Education.",
  );

  const skills = visible(document, "skills")?.content.items.flatMap((item) => splitSkills(item.skills)) ?? [];
  add(
    "Skills",
    5,
    skills.length / 8,
    skills.length === 0
      ? "Add a Skills section with the tools and methods you can work with."
      : `You list ${skills.length} ${skills.length === 1 ? "skill" : "skills"}. Add the other tools and methods you can work with, eight or more if you have them.`,
  );
  return findings;
}

function checkFormatting(document: ResumeDocument, lines: string[], sections: AtsSection[]) {
  const findings: Finding[] = [];
  const add = (label: string, weight: number, ratio: number, advice: string) =>
    findings.push({ group: "formatting", label, weight, ratio: Math.max(0, Math.min(1, ratio)), advice });
  const { pages, missingCharacters } = layoutResume(document);

  const printed = sections.filter(({ status }) => status === "found" || status === "renamed");
  const renamed = printed.filter(({ status }) => status === "renamed");
  add(
    "Section headings",
    5,
    1 - (2 * renamed.length) / Math.max(1, printed.length),
    `Use a common heading so software recognises the section: ${listOf(
      renamed.map(({ heading, name }) =>
        heading ? `"${heading}" could be "${name}"` : `${name} has no heading`,
      ),
    )}.`,
  );

  add(
    "Characters",
    5,
    missingCharacters.length === 0 ? 1 : missingCharacters.length < 4 ? 0.4 : 0,
    `${listOf(missingCharacters, 8)} cannot be printed and ${missingCharacters.length === 1 ? "is" : "are"} left out of the PDF. Write this in Latin letters.`,
  );

  const jobs =
    visible(document, "experience")?.content.items.filter((job) => isFilled(job.role + job.company)) ?? [];
  if (jobs.length > 0) {
    const undated = jobs.filter(
      (job) => !isFilled(job.startDate) || (!job.isCurrent && !isFilled(job.endDate)),
    );
    add(
      "Dates for every job",
      5,
      1 - undated.length / jobs.length,
      `Add a start and end date for ${listOf(undated.map(jobName))}.`,
    );
  }

  const dates: ReadDate[] = [];
  const unclear: string[] = [];
  const collect = (value: string) => {
    if (!isFilled(value)) return;
    const date = readDate(value);
    if (date) dates.push(date);
    else unclear.push(value.trim());
  };
  for (const type of ["experience", "education", "projects"] as const) {
    for (const item of visible(document, type)?.content.items ?? []) {
      collect(item.startDate);
      if (!("isCurrent" in item && item.isCurrent)) collect(item.endDate);
    }
  }
  if (dates.length + unclear.length > 0) {
    const styles = new Set(dates.map(({ style }) => style).filter((style) => style !== "year"));
    add(
      "Date format",
      3,
      unclear.length > 0
        ? 1 - unclear.length / (dates.length + unclear.length) - 0.2
        : styles.size > 1
          ? 0.5
          : 1,
      unclear.length > 0
        ? `Software may not understand ${listOf(unclear.map((value) => `"${value}"`))}. Write dates like "Apr 2024" or "2024".`
        : 'You mix two date formats. Write all of them the same way, for example "Apr 2024".',
    );
  }

  const ends = jobs.map((job) => (job.isCurrent ? "present" : readDate(job.endDate || job.startDate)));
  const isSorted = ends.every(
    (end, i) => i === 0 || !end || !ends[i - 1] || compareDates(ends[i - 1]!, end) >= 0,
  );
  if (jobs.length > 1) {
    add("Newest job first", 2, isSorted ? 1 : 0, "Put your most recent job at the top of Work Experience.");
  }

  const words = lines.join(" ").split(/\s+/).filter(Boolean).length;
  add(
    LENGTH,
    3,
    words < ENOUGH_WORDS ? words / ENOUGH_WORDS : pages.length <= 2 ? 1 : pages.length === 3 ? 0.6 : 0.2,
    words === 0
      ? "There is nothing to read yet. Start with your experience, education and skills."
      : words < ENOUGH_WORDS
        ? `Your resume has only about ${words} words, which gives software and recruiters little to go on.`
        : `Your resume has ${pages.length} pages. One or two are enough for most applications.`,
  );

  const long = lines.filter((line) => line.split(/\s+/).length > 45);
  const inSummary = new Set(toLines(visible(document, "summary")?.content.text ?? ""));
  const longPoints = long.filter((line) => !inSummary.has(line));
  add(
    "Short bullet points",
    2,
    1 - longPoints.length / 3,
    `Split long text into bullet points: "${clip(longPoints[0] ?? "")}"${longPoints.length > 1 ? ` and ${longPoints.length - 1} more` : ""}.`,
  );

  const shouted = lines.filter((line) => {
    const letters = line.replace(/[^\p{L}]/gu, "");
    return line.split(/\s+/).length >= 4 && letters.length > 15 && letters === letters.toUpperCase();
  });
  add(
    "Capital letters",
    1,
    shouted.length === 0 ? 1 : 0,
    `Avoid whole lines in capitals: "${clip(shouted[0] ?? "")}".`,
  );

  const drawn = lines.find((line) => /[★☆✦✪●○◉◯■□▰▱█░▓⬤]{2,}/u.test(line));
  add(
    "Ratings in words",
    2,
    drawn ? 0 : 1,
    `Software cannot read ratings drawn with symbols. Write the level in words instead: "${clip(drawn ?? "")}".`,
  );

  const personal = visible(document, "personal")?.content;
  const links = [
    personal?.website,
    personal?.linkedin && /[./]/.test(personal.linkedin) ? personal.linkedin : "",
    personal?.github && /[./]/.test(personal.github) ? personal.github : "",
    ...(visible(document, "projects")?.content.items.map((item) => item.link) ?? []),
    ...(visible(document, "certifications")?.content.items.map((item) => item.link) ?? []),
  ].filter((link): link is string => isFilled(link ?? ""));
  if (links.length > 0) {
    const broken = links.filter((link) => !toHref(link));
    add(
      "Working links",
      1,
      broken.length === 0 ? 1 : 0,
      `${listOf(broken.map((link) => `"${clip(link.trim())}"`))} ${broken.length === 1 ? "is not a web address" : "are not web addresses"}.`,
    );
  }

  // "Engineer I at Acme" is a grade, not a person.
  const personalWords = lines.filter(
    (line) =>
      line.split(/\s+/).length > 4 &&
      (/(?:^|[\s(])I(?:['’](?:m|ve|d|ll))?\s+(?!(?:and|at|for|from|in|of|on|or|to|with)\b)\p{Ll}/u.test(
        line,
      ) ||
        /\b(?:my|myself)\b/i.test(line)),
  );
  add(
    'No "I" or "my"',
    1,
    personalWords.length === 0 ? 1 : 0,
    `Resumes are usually written without "I" and "my": "${clip(personalWords[0] ?? "")}".`,
  );

  return { findings, pages: pages.length, words };
}

/* ------------------------------------------------------------------------- Report */

function keywordChecks(keywords: Keyword[], share: number): { checks: AtsCheck[]; score: number } {
  const total = keywords.reduce((sum, { weight }) => sum + weight, 0);
  const cost = (list: Keyword[], factor: number) =>
    (share * factor * list.reduce((sum, { weight }) => sum + weight, 0)) / total;
  const missing = keywords.filter(({ match }) => match === "missing");
  const similar = keywords.filter(({ match }) => match === "similar");
  const lost = cost(missing, 1) + cost(similar, 0.5);
  const checks: AtsCheck[] = [
    {
      group: "keywords",
      label: "Keywords from the job",
      advice:
        missing.length > 0
          ? `Where they are true for you, work these into your skills and descriptions: ${listOf(
              missing.map(({ term }) => term),
              6,
            )}. Leave out what you cannot do.`
          : null,
      points: cost(missing, 1),
    },
  ];
  if (similar.length > 0) {
    checks.push({
      group: "keywords",
      label: "Same words as the employer",
      advice: `You describe this in other words. Use the wording of the job description: ${listOf(
        similar.map(({ term }) => term),
        6,
      )}.`,
      points: cost(similar, 0.5),
    });
  }
  return { checks, score: 1 - lost / share };
}

/**
 * Rates a resume the way common parsing software reads it. The score is our own estimate: every
 * employer's system works differently, and none of them publishes how it ranks people.
 */
export function checkResume(document: ResumeDocument, jobDescription: string): AtsReport {
  const lines = resumeLines(document);
  const sections = readSections(document);
  const keywords = jobDescription.trim() ? matchKeywords(jobDescription, lines) : [];
  const hasKeywords = keywords.length > 0;
  const { findings, pages, words } = checkFormatting(document, lines, sections);
  const all = [...checkCompleteness(document), ...findings];

  const scale = hasKeywords ? 1 : 100 / (100 - SHARES.keywords);
  const checks: AtsCheck[] = [];
  const parts: AtsReport["parts"] = { keywords: null, completeness: null, formatting: null };
  let score = 0;

  if (hasKeywords) {
    const result = keywordChecks(keywords, SHARES.keywords);
    checks.push(...result.checks);
    parts.keywords = Math.round(result.score * 100);
    score += result.score * SHARES.keywords;
  }
  for (const group of ["completeness", "formatting"] as const) {
    const own = all.filter((finding) => finding.group === group);
    const total = own.reduce((sum, { weight }) => sum + weight, 0);
    const share = SHARES[group] * scale;
    const earned = own.reduce((sum, { weight, ratio }) => sum + weight * ratio, 0) / total;
    const reached = group === "formatting" ? earned * Math.min(1, words / ENOUGH_WORDS) : earned;
    parts[group] = Math.round(reached * 100);
    score += reached * share;
    for (const { label, weight, ratio, advice } of own) {
      const isFine = ratio >= 0.999;
      // What is held back for lack of text comes back by writing more of it.
      const held = label === LENGTH ? (earned - reached) * share : 0;
      checks.push({
        group,
        label,
        advice: isFine ? null : advice,
        points: isFine ? 0 : (share * weight * (1 - ratio)) / total + held,
      });
    }
  }

  const pick = (match: Keyword["match"]) =>
    keywords.filter((keyword) => keyword.match === match).map(({ term, count }) => ({ term, count }));
  return {
    score: Math.round(score),
    parts,
    keywords: hasKeywords
      ? { found: pick("found"), similar: pick("similar"), missing: pick("missing") }
      : null,
    sections,
    checks: checks
      .map((check) => ({ ...check, points: Math.round(check.points * 10) / 10 }))
      .sort((a, b) => b.points - a.points),
    pages,
    words,
  };
}
