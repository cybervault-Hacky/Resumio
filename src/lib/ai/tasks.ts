import { z } from "zod";
import { text } from "@/lib/resume/schema";

/** What the browser may ask for. Shared by the API route and the editor. */
export const AI_TASKS = ["summary", "work", "achievements", "project", "skills", "improve"] as const;
export type AiTask = (typeof AI_TASKS)[number];

export const IMPROVE_GOALS = ["clearer", "shorter", "grammar"] as const;
export type ImproveGoal = (typeof IMPROVE_GOALS)[number];

export const AI_LIMITS = { notes: 2000, answer: 400, questions: 3 } as const;

const answers = z
  .array(z.object({ question: text(300), answer: text(AI_LIMITS.answer) }))
  .max(AI_LIMITS.questions);

export const aiRequestSchema = z.object({
  resumeId: z.uuid(),
  task: z.enum(AI_TASKS),
  sectionId: z.uuid(),
  /** The job or project the text is for. Not used for summaries and skills. */
  itemId: z.uuid().optional(),
  goal: z.enum(IMPROVE_GOALS).optional(),
  notes: text(AI_LIMITS.notes).default(""),
  answers: answers.default([]),
});
export type AiRequest = z.input<typeof aiRequestSchema>;

export type AiAvailability = "available" | "unavailable" | "region";

/** What the editor needs to know before it offers AI. */
export interface AiSettings {
  availability: AiAvailability;
  limit: number;
  remaining: number;
  /** Day the monthly allowance starts again, ready to show. */
  resetsOn: string;
  canImprove: boolean;
  isFree: boolean;
  /** False when Google may use the text to improve its products. */
  isPaidTier: boolean;
}

export interface SkillSuggestion {
  name: string;
  /** The part of the resume it is based on. */
  basis: string;
}

export interface AiResponse {
  /** Alternatives for a summary, or separate bullet points for everything else. */
  suggestions: string[];
  skills: SkillSuggestion[];
  /** Details the AI needs and will not make up. */
  questions: string[];
  /** Suggestions dropped because they contained details the user never gave. */
  removed: number;
  remaining: number;
}
