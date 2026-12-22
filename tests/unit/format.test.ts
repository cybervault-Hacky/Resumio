import { describe, expect, it } from "vitest";
import { dateRange, displayUrl, splitSkills, toHref, toLines } from "@/lib/resume/format";

describe("dateRange", () => {
  it.each([
    ["2019", "2021", false, "2019 – 2021"],
    ["2021", "2021", false, "2021"],
    [" 2021 ", "2021", false, "2021"],
    ["Apr 2024", "", true, "Apr 2024 – Present"],
    // The end date stays stored when "I work here now" is ticked, but is not printed.
    ["Apr 2024", "May 2025", true, "Apr 2024 – Present"],
    ["2021", "", false, "2021"],
    ["", "2021", false, "2021"],
    ["", "", false, ""],
  ])("%j to %j, current: %j", (start, end, isCurrent, expected) => {
    expect(dateRange(start, end, isCurrent)).toBe(expected);
  });
});

describe("toLines", () => {
  it("drops pasted bullet characters and empty lines", () => {
    expect(toLines("• One\n\n- Two\n  * Three\n–5% churn")).toEqual(["One", "Two", "Three", "–5% churn"]);
  });
});

describe("splitSkills", () => {
  it("does not cut inside brackets", () => {
    expect(splitSkills("SQL, Python (pandas, NumPy); Excel")).toEqual([
      "SQL",
      "Python (pandas, NumPy)",
      "Excel",
    ]);
  });
});

describe("links", () => {
  it("only accepts web addresses", () => {
    expect(toHref("example.com/me")).toBe("https://example.com/me");
    expect(toHref("javascript:alert(1)")).toBeUndefined();
    expect(toHref("not a link")).toBeUndefined();
  });
  it("shortens addresses for print", () => {
    expect(displayUrl("https://www.example.com/me/")).toBe("example.com/me");
  });
});
