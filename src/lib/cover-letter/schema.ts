import { z } from "zod";
import type { Contact } from "@/lib/resume/format";
import { TEMPLATE_IDS, text } from "@/lib/resume/schema";

/** Longest text each field accepts. The forms use the same numbers as the server. */
export const COVER_LETTER_LIMITS = {
  jobTitle: 100,
  company: 150,
  jobDescription: 8000,
  body: 6000,
  /** Entries of the source resume the letter may draw on. */
  experienceIds: 60,
} as const;

/** Name and contact lines printed at the top, copied from the resume when the letter is made. */
export interface LetterSender {
  name: string;
  headline: string;
  contacts: Contact[];
}

export interface ExperienceChoice {
  id: string;
  label: string;
}

export const letterSenderSchema = z.object({
  name: text(100),
  headline: text(120),
  contacts: z.array(z.object({ text: text(300), href: z.string().max(600).optional() })).max(8),
});

/** What the editor saves. The letterhead and the source resume are not part of it. */
export const coverLetterDocumentSchema = z.object({
  jobTitle: text(COVER_LETTER_LIMITS.jobTitle).refine((value) => value.trim(), "Give the job a title."),
  company: text(COVER_LETTER_LIMITS.company).refine((value) => value.trim(), "Name the employer."),
  jobDescription: text(COVER_LETTER_LIMITS.jobDescription).default(""),
  experienceIds: z.array(z.uuid("An entry has an invalid id.")).max(COVER_LETTER_LIMITS.experienceIds),
  templateId: z.enum(TEMPLATE_IDS, "Choose one of the available templates."),
  body: text(COVER_LETTER_LIMITS.body).default(""),
});

export type CoverLetterDocument = z.output<typeof coverLetterDocumentSchema>;
