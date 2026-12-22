import "server-only";
import { z } from "zod";
import { ApiError } from "@/lib/api-error";
import type { Entitlements } from "@/lib/entitlements";
import type { CoverLetterDocument } from "@/lib/cover-letter/schema";
import type { ResumeDocument } from "@/lib/resume/schema";
import { AiProviderError, generateJson, type AiRun } from "./gemini";
import { findUnsupported } from "./grounding";
import { buildPrompt, LETTER_SYSTEM, LETTER_TASK, resumeFacts } from "./prompts";
import { AI_LIMITS } from "./tasks";
import { runMetered } from "./service";

/** The employer's name and role, plus everything the resume says about the chosen entries. */
function letterData(
  resume: ResumeDocument,
  letter: CoverLetterDocument,
): { data: Record<string, unknown>; source: string } {
  const selected = new Set(letter.experienceIds);
  const facts = resumeFacts(resume, 2_500, selected);
  const data: Record<string, unknown> = {
    applyingFor: letter.jobTitle.trim(),
    employer: letter.company.trim(),
    ...facts,
  };
  if (letter.jobDescription.trim()) {
    data.jobDescription = letter.jobDescription.trim().slice(0, 4_000);
  }
  return { data, source: JSON.stringify(data) };
}

/** Removes Markdown and tidies the lines, keeping the blank line between paragraphs. */
export function tidyLetter(value: string): string {
  const text = value
    .replace(/\r\n?/g, "\n")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/^[ \t]*[•◦▪●‣∙·*–—-][ \t]+/gm, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  // A model that wraps the whole letter in quotation marks gets them taken off.
  return text.replace(/^[\u201c"]([\s\S]*)[\u201d"]$/u, "$1");
}

/** Keeps the greeting, which is standard wording rather than a claim about the person. */
const isGreeting = (paragraph: string) => /^dear\b/i.test(paragraph.trim());

/** A letter is written in the first person, so these are never details to check. */
const PRONOUN = /^(?:i|i['’](?:m|ve|d|ll))$/i;

const detailsOf = (sentence: string, source: string) =>
  findUnsupported(sentence, source).filter((detail) => !PRONOUN.test(detail));

interface Answer {
  body: string;
  questions: string[];
  /** Sentences dropped because they contained details the data does not support. */
  removed: number;
  problems: string[];
}

const LETTER_SCHEMA = z.object({
  body: z.string().max(6_000),
  questions: z.array(z.string()).max(AI_LIMITS.questions),
});

/** The shortest body worth showing. Anything shorter is treated as no answer at all. */
const USABLE_CHARS = 150;

function tidyQuestion(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/^[\"“]|[\"”]$/g, "")
    .trim()
    .slice(0, 300);
}

/** Drops the sentences that add details the user never gave, and says which ones. */
function filterBody(body: string, source: string): { body: string; removed: number; problems: string[] } {
  const problems = new Set<string>();
  let removed = 0;
  const paragraphs = tidyLetter(body)
    .split(/\n\s*\n/)
    .map((paragraph) => {
      if (isGreeting(paragraph)) return paragraph;
      const kept = paragraph.split(/(?<=[.!?])\s+/).filter((sentence) => {
        const unsupported = detailsOf(sentence, source);
        if (unsupported.length === 0) return true;
        unsupported.forEach((detail) => problems.add(detail));
        removed++;
        return false;
      });
      return kept.join(" ");
    })
    .filter((paragraph) => paragraph.trim());
  return { body: paragraphs.join("\n\n"), removed, problems: [...problems] };
}

async function ask(
  data: Record<string, unknown>,
  source: string,
  run: AiRun,
  problem?: string,
): Promise<Answer> {
  const answer = await generateJson({
    system: LETTER_SYSTEM,
    prompt: buildPrompt(LETTER_TASK, data, problem),
    schema: LETTER_SCHEMA,
    run,
  });
  const { body, removed, problems } = filterBody(answer.body, source);
  const questions = [...new Set(answer.questions.map(tidyQuestion).filter(Boolean))].slice(
    0,
    AI_LIMITS.questions,
  );
  return { body, questions, removed, problems };
}

export interface LetterResult {
  body: string;
  questions: string[];
  removed: number;
  remaining: number;
}

/**
 * Writes one cover letter for a letter the caller has already checked access to. The answer
 * is checked against the same facts, so invented details never reach the editor.
 */
export async function runCoverLetterTask(
  userId: string,
  entitlements: Entitlements,
  resume: ResumeDocument,
  letter: CoverLetterDocument,
  answers: { question: string; answer: string }[],
  signal: AbortSignal,
): Promise<LetterResult> {
  const built = letterData(resume, letter);
  const { data } = built;
  let { source } = built;
  if (answers.length > 0) {
    data.answers = answers
      .filter(({ answer }) => answer.trim())
      .map(({ question, answer }) => `${question.trim()} ${answer.trim()}`)
      .join("\n");
    if (data.answers) source = JSON.stringify(data);
  }

  return runMetered(userId, entitlements, "cover-letter", signal, async (run) => {
    let answer = await ask(data, source, run);
    // One more try when everything was dropped for details the data does not support.
    if (answer.body.length < USABLE_CHARS && answer.removed > 0 && answer.problems.length > 0) {
      answer = await ask(
        data,
        source,
        run,
        `it contained details that are not in the data (${answer.problems.slice(0, 5).join(", ")}). Write it again without them.`,
      );
    }
    const counts = answer.body.length >= USABLE_CHARS;
    if (!counts && answer.questions.length === 0) {
      throw new AiProviderError("invalid", "no usable letter in two answers");
    }
    return {
      result: { body: answer.body, questions: answer.questions, removed: answer.removed },
      counts,
    };
  });
}

/** Refuses a letter whose source resume is gone: there would be nothing to draw on. */
export function assertLetterSource(resumeId: string | null): asserts resumeId is string {
  if (!resumeId) {
    throw new ApiError(
      400,
      "invalid_input",
      "The resume this letter was created from has been deleted, so there is no experience to draw on. Write the letter yourself, or start again from a resume.",
    );
  }
}
