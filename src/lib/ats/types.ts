/** What the ATS checker sends to the browser. */
export const JOB_DESCRIPTION_LIMIT = 15_000;

export type CheckGroup = "keywords" | "completeness" | "formatting";

export interface AtsKeyword {
  term: string;
  /** Times the job description mentions it. */
  count: number;
}

export interface AtsCheck {
  group: CheckGroup;
  /** What was looked at, for example "Email address". */
  label: string;
  /** What to do about it. Null when nothing is wrong. */
  advice: string | null;
  /** Points of the total score that this costs. */
  points: number;
}

export type SectionStatus = "found" | "renamed" | "empty" | "hidden" | "missing";

export interface AtsSection {
  name: string;
  /** The heading as the user wrote it. */
  heading: string;
  status: SectionStatus;
}

export interface AtsReport {
  /** 0 to 100. */
  score: number;
  /** Each part from 0 to 100. Keywords are null without a job description. */
  parts: Record<CheckGroup, number | null>;
  keywords: { found: AtsKeyword[]; similar: AtsKeyword[]; missing: AtsKeyword[] } | null;
  sections: AtsSection[];
  checks: AtsCheck[];
  pages: number;
  words: number;
}
