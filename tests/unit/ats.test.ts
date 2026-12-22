import { describe, expect, it } from "vitest";
import { checkResume, resumeLines } from "@/lib/ats/check";
import { compareDates, readDate } from "@/lib/ats/dates";
import { matchKeywords, stem } from "@/lib/ats/keywords";
import { createStarterSections } from "@/lib/resume/defaults";
import { SAMPLE_RESUME } from "@/lib/resume/sample";
import type { ResumeDocument, Section } from "@/lib/resume/schema";
import { JOBS } from "../support/jobs";
import { randomResume } from "../support/resumes";

const terms = (job: string, lines: string[] = []) => matchKeywords(job, lines).map(({ term }) => term);
const matchOf = (job: string, lines: string[], term: string) =>
  matchKeywords(job, lines).find((keyword) => keyword.term === term)?.match;

/** The sample resume with one section changed. */
function edited(type: Section["type"], edit: (section: Section) => void): ResumeDocument {
  const document = structuredClone(SAMPLE_RESUME);
  edit(document.sections.find((section) => section.type === type)!);
  return document;
}
const adviceOf = (document: ResumeDocument, label: string) =>
  checkResume(document, "").checks.find((check) => check.label === label)?.advice;

describe("keywords of a job description", () => {
  it.each([
    [
      "dataAnalyst",
      [
        "SQL",
        "Python",
        "Power BI",
        "Tableau",
        "PostgreSQL",
        "A/B testing",
        "Demand forecasting",
        "R",
        "dbt",
        "Mixpanel",
      ],
      ["Salesforce", "Kaveri", "Kaveri Foods", "India", "Health insurance", "Communication"],
    ],
    [
      "accountant",
      [
        "Tally",
        "GST",
        "TDS",
        "Payroll processing",
        "Statutory audit",
        "Accounts payable",
        "VLOOKUP",
        "MIS reports",
      ],
      ["WhatsApp", "LPA", "Pune", "CV", "B.Com"],
    ],
    [
      "nurse",
      ["Patient care", "Infection control", "BLS", "ACLS", "Electronic medical records", "GNM"],
      ["Nashik", "Hospital"],
    ],
    [
      "mechanical",
      [
        "SolidWorks",
        "AutoCAD",
        "GD&T",
        "ANSYS",
        "Finite element analysis",
        "B.E. or B.Tech",
        "PLM",
        "Teamcenter",
      ],
      ["B.E", "B.Tech", "Responsibilities"],
    ],
    [
      "marketing",
      ["SEO", "Google Ads", "Meta Ads", "Mailchimp", "Keyword research", "HubSpot"],
      ["Excellent", "Basic"],
    ],
    [
      "developer",
      ["React.js", "TypeScript", "AWS", "Docker", "CI/CD", "Go", "REST API"],
      ["Excel", "We're", "Developer"],
    ],
    [
      "teacher",
      ["CBSE", "Classroom management", "B.Ed", "Google Classroom"],
      ["Thane", "Grades", "Mathematics Teacher"],
    ],
  ] as const)("%s", (job, expected, unwanted) => {
    const found = terms(JOBS[job]);
    for (const term of expected) expect(found).toContain(term);
    for (const term of unwanted) expect(found).not.toContain(term);
    expect(found.length).toBeLessThanOrEqual(25);
    expect(new Set(found).size).toBe(found.length);
  });

  it("finds nothing in a text without skills", () => {
    expect(terms(JOBS.short)).toEqual([]);
    expect(terms("")).toEqual([]);
    expect(terms("हमें एक अनुभवी लेखाकार की आवश्यकता है")).toEqual([]);
  });

  it("copes with text pasted without line breaks", () => {
    const flat = terms(JOBS.dataAnalyst.replace(/\n+/g, " "));
    for (const term of ["SQL", "Python", "Power BI", "Tableau", "Airflow"]) expect(flat).toContain(term);
  });

  it("does not take ordinary words for tools", () => {
    const text = "You react quickly, excel in small teams, go the extra mile and express ideas in one word.";
    expect(terms(text)).toEqual([]);
  });

  it("does not take part of a word or of a longer name", () => {
    expect(terms("Requirements\nJavaScript and MySQL")).toEqual(["JavaScript", "MySQL"]);
    expect(terms("Requirements\nExperience in C++ and C#")).not.toContain("C");
    expect(terms("Net profit and net sales went up")).not.toContain(".NET");
  });
});

describe("matching a resume", () => {
  const job =
    "Requirements\nPower BI, Node.js, stakeholder management, financial modelling, R and Accounting";

  it("accepts other spellings of the same name", () => {
    expect(matchOf(job, ["PowerBI dashboards"], "Power BI")).toBe("found");
    expect(matchOf(job, ["Built with NodeJS"], "Node.js")).toBe("found");
    expect(matchOf(job, ["Financial modeling"], "Financial modelling")).toBe("found");
    expect(matchOf(job, ["Python, R, SQL"], "R")).toBe("found");
  });

  it("tells the same words in another form apart from the phrase", () => {
    expect(matchOf(job, ["Managed stakeholders in four teams"], "Stakeholder management")).toBe("similar");
    expect(matchOf(job, ["Managed a team", "Spoke with stakeholders"], "Stakeholder management")).toBe(
      "missing",
    );
  });

  it("does not accept a word that only looks alike", () => {
    expect(matchOf(job, ["R&D budget", "Managed client accounts"], "R")).toBe("missing");
    expect(matchOf(job, ["Managed client accounts"], "Accounting")).toBe("missing");
  });

  it("counts one of several accepted degrees", () => {
    const text = "Requirements\nBachelor's or Master's degree";
    expect(matchKeywords(text, ["M.Sc. Physics"])).toMatchObject([
      { term: "Master's degree", match: "found" },
    ]);
    expect(matchKeywords(text, ["Class XII"])).toMatchObject([
      { term: "Bachelor's degree", match: "missing" },
    ]);
  });

  it("stays fast on hostile text", () => {
    const texts = [
      "A".repeat(15000),
      "a+".repeat(7500),
      "Aa-".repeat(5000),
      "C, R / ".repeat(2000),
      "Xy: Zq ".repeat(2000),
    ];
    for (const text of texts) {
      const start = performance.now();
      matchKeywords(text, [text]);
      expect(performance.now() - start).toBeLessThan(500);
    }
  });
});

describe("stem", () => {
  it.each([
    ["managed", "management"],
    ["planned", "planning"],
    ["optimisation", "optimized"],
    ["modelling", "modeling"],
    ["analysis", "analysed"],
    ["companies", "company"],
    ["negotiated", "negotiation"],
  ])("%s and %s are the same word", (a, b) => {
    expect(stem(a)).toBe(stem(b));
  });
  it.each([
    ["planner", "plane"],
    ["business", "busy"],
    ["process", "procedure"],
  ])("%s and %s are not", (a, b) => {
    expect(stem(a)).not.toBe(stem(b));
  });
});

describe("dates", () => {
  it.each([
    ["Apr 2024", 2024, 4],
    ["April 2024", 2024, 4],
    ["Sept. 2019", 2019, 9],
    ["04/2024", 2024, 4],
    ["2024-04", 2024, 4],
    ["12 March 2020", 2020, 3],
    ["2021", 2021, null],
    ["Expected May 2027", 2027, 5],
  ])("reads %s", (value, year, month) => {
    expect(readDate(value)).toMatchObject({ year, month });
  });
  it.each(["Summer 2024", "Apr 24", "13/2024", "last year", "Marketing 2020", "1850"])(
    "cannot read %s",
    (value) => {
      expect(readDate(value)).toBeNull();
    },
  );
  it("puts the present last", () => {
    expect(compareDates("present", readDate("2024")!)).toBeGreaterThan(0);
    expect(compareDates(readDate("Jan 2024")!, readDate("2024")!)).toBe(0);
  });
});

describe("checkResume", () => {
  it("rates the resume alone when there is no job description", () => {
    const report = checkResume(SAMPLE_RESUME, "");
    expect(report.keywords).toBeNull();
    expect(report.parts.keywords).toBeNull();
    expect(report.score).toBeGreaterThan(90);
  });

  it("scores a fitting resume above an unrelated one", () => {
    const fitting = checkResume(SAMPLE_RESUME, JOBS.dataAnalyst);
    const unrelated = checkResume(SAMPLE_RESUME, JOBS.nurse);
    expect(fitting.score).toBeGreaterThan(70);
    expect(unrelated.score).toBeLessThan(50);
  });

  it("gives an empty resume almost nothing", () => {
    const personal = {
      fullName: "Asha Patil",
      email: "asha@example.com",
      headline: "",
      phone: "",
      location: "",
    };
    const sections = createStarterSections({ ...personal, website: "", linkedin: "", github: "" });
    const report = checkResume({ ...SAMPLE_RESUME, sections }, "");
    expect(report.score).toBeLessThan(20);
    expect(report.sections.map(({ status }) => status)).toEqual([
      "found",
      "empty",
      "empty",
      "empty",
      "empty",
    ]);
  });

  it("does not count what is hidden", () => {
    const document = edited("skills", (section) => (section.isVisible = false));
    expect(resumeLines(document).join(" ")).not.toContain("Looker Studio");
    expect(checkResume(document, "").sections).toContainEqual({
      name: "Skills",
      heading: "Skills",
      status: "hidden",
    });
    expect(adviceOf(document, "Skills")).toMatch(/Add a Skills section/);
  });

  it("names unusual headings", () => {
    const document = edited("experience", (section) => (section.title = "My journey"));
    expect(adviceOf(document, "Section headings")).toContain('"My journey" could be "Work experience"');
    expect(
      adviceOf(
        edited("skills", (section) => (section.title = "Skills & Tools")),
        "Section headings",
      ),
    ).toBeNull();
  });

  it("finds problems with jobs and dates", () => {
    const withJobs = (edit: (items: { startDate: string; endDate: string; isCurrent: boolean }[]) => void) =>
      edited("experience", (section) => section.type === "experience" && edit(section.content.items));
    expect(
      adviceOf(
        withJobs((items) => items.reverse()),
        "Newest job first",
      ),
    ).toMatch(/most recent job/);
    expect(
      adviceOf(
        withJobs((items) => (items[1]!.endDate = "")),
        "Dates for every job",
      ),
    ).toContain("Data Analyst at Northline");
    expect(
      adviceOf(
        withJobs((items) => (items[1]!.startDate = "Summer 21")),
        "Date format",
      ),
    ).toContain('"Summer 21"');
    expect(
      adviceOf(
        withJobs((items) => (items[1]!.startDate = "07/2021")),
        "Date format",
      ),
    ).toMatch(/mix two date formats/);
  });

  it("warns about characters the PDF cannot show, ratings and first person", () => {
    const summary = (text: string) =>
      edited("summary", (section) => section.type === "summary" && (section.content.text = text));
    expect(adviceOf(summary("डेटा विश्लेषक with experience"), "Characters")).toMatch(/left out of the PDF/);
    expect(adviceOf(summary("Python ★★★★☆"), "Ratings in words")).toMatch(/symbols/);
    expect(adviceOf(summary("I managed the reporting for my region"), 'No "I" or "my"')).toMatch(
      /without "I"/,
    );
    expect(
      adviceOf(summary("Engineer I at MyCompany, phase II of the project"), 'No "I" or "my"'),
    ).toBeNull();
  });

  it("lists suggestions by effect, and the effects add up to the score", () => {
    for (let seed = 1; seed <= 150; seed++) {
      const { score, checks, parts } = checkResume(randomResume(seed), seed % 2 ? JOBS.developer : "");
      const points = checks.map((check) => check.points);
      expect(points).toEqual([...points].sort((a, b) => b - a));
      expect(Math.abs(100 - points.reduce((sum, value) => sum + value, 0) - score)).toBeLessThan(2);
      for (const value of [score, ...Object.values(parts)]) {
        if (value !== null) expect(value >= 0 && value <= 100).toBe(true);
      }
      for (const check of checks) expect(check.advice === null).toBe(check.points === 0);
    }
  });
});
