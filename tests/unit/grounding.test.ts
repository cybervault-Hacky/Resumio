import { describe, expect, it } from "vitest";
import { findUnsupported } from "@/lib/ai/grounding";

const NOTES = JSON.stringify({
  jobTitle: "Support Executive",
  employer: "Kaveri Retail",
  dates: "Jun 2023 – Present",
  notes:
    "handled about 120 customer complaints a week in zoho desk, reply time went from 2 days to 6 hours. trained three new people. 15% fewer refunds. budget 6 lakh",
});

describe("findUnsupported", () => {
  it.each([
    "Handled about 120 customer complaints a week and cut reply time from 2 days to 6 hours",
    "Trained 3 new team members on Zoho Desk",
    "Trained three new colleagues",
    "Reduced refunds by 15%",
    "Reduced refunds by 15 percent",
    "Managed a budget of ₹6 lakh",
    "Managed a budget of ₹6,00,000",
    "Support Executive at Kaveri Retail since June 2023",
    "Kaveri Retail's first point of contact for complaints",
    "Resolved complaints in one working day or less",
  ])("accepts: %s", (text) => {
    expect(findUnsupported(text, NOTES)).toEqual([]);
  });

  it.each([
    ["Handled 200 complaints a week", "200"],
    ["Cut reply time by 87%", "87%"],
    // The source says 6 hours, not 6 percent.
    ["Improved satisfaction by 6%", "6%"],
    ["Trained five new people", "five"],
    ["Doubled the team's output", "Doubled"],
    ["Handled thousands of tickets", "thousands"],
    ["Answered tickets in Freshdesk", "Freshdesk"],
    ["Worked with the team at Infosys", "Infosys"],
    ["Certified support specialist", "Certified"],
    ["Won an award for service", "award"],
    ["Holds an MBA in marketing", "MBA"],
    ["AWS-trained support lead", "AWS"],
    ["Over a decade of experience", "decade"],
  ])("rejects: %s", (text, detail) => {
    expect(findUnsupported(text, NOTES)).toContain(detail);
  });

  it("lets a maker's name be added to a product the user named", () => {
    expect(findUnsupported("Built weekly reports in Microsoft Excel", "weekly reports in excel")).toEqual([]);
    expect(findUnsupported("Built weekly reports in Microsoft Excel", "weekly reports")).toContain("Excel");
  });

  it("compares whole words, not letters inside other words", () => {
    // "Mumbai" contains "mba" and "a week" contains "aw".
    expect(findUnsupported("Sales lead with an MBA", "sales lead in Mumbai")).toContain("MBA");
    expect(findUnsupported("Ran reports on AWS", "ran reports twice a week")).toContain("AWS");
    expect(findUnsupported("Built services in Go", "going to client sites")).toContain("Go");
    expect(findUnsupported("Built sites with JavaScript", "built sites with java")).toContain("JavaScript");
  });

  it("knows common short names", () => {
    expect(
      findUnsupported("Built APIs in JavaScript with PostgreSQL", "built an api in js with postgres"),
    ).toEqual([]);
  });

  it("ignores spacing and punctuation inside names", () => {
    expect(findUnsupported("Built dashboards in Power BI and Node.js", "powerbi dashboards, nodejs")).toEqual(
      [],
    );
  });

  it("reads short forms of large numbers", () => {
    expect(findUnsupported("Grew to 10,000 followers", "10k followers")).toEqual([]);
    expect(findUnsupported("Grew to 10k followers", "10,000 followers")).toEqual([]);
    expect(findUnsupported("Grew to 12,000 followers", "10k followers")).toContain("12,000");
  });
});
