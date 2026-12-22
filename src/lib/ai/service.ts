import "server-only";
import type { z } from "zod";
import { ApiError } from "@/lib/api-error";
import { upgradeRequired, type Entitlements } from "@/lib/entitlements";
import { toLines } from "@/lib/resume/format";
import type { ResumeDocument } from "@/lib/resume/schema";
import { AiProviderError, generateJson, type AiFailure, type AiMeter, type AiRun } from "./gemini";
import { findUnsupported } from "./grounding";
import { buildPrompt, INSTRUCTIONS, jobFacts, projectFacts, resumeFacts, SCHEMAS, SYSTEM } from "./prompts";
import { AI_LIMITS, type AiResponse, type aiRequestSchema } from "./tasks";
import { reserveRequest, settleRequest } from "./usage";

/** Time for the whole request, including retries. */
const BUDGET_MS = 50_000;

const FAILURES: Record<AiFailure, { status: number; code: string; message: string }> = {
  unavailable: {
    status: 503,
    code: "ai_unavailable",
    message:
      "The AI service cannot be reached right now. Nothing was generated, and this did not use up a request. Please try again in a few minutes.",
  },
  quota: {
    status: 503,
    code: "ai_quota",
    message:
      "The AI service is at its limit right now. Nothing was generated, and this did not use up a request. Please try again later.",
  },
  timeout: {
    status: 504,
    code: "ai_timeout",
    message:
      "The AI took too long to answer. Nothing was generated, and this did not use up a request. Please try again.",
  },
  blocked: {
    status: 422,
    code: "ai_blocked",
    message:
      "The AI could not work with this text. Try describing it in a different way. This did not use up a request.",
  },
  cancelled: { status: 499, code: "ai_cancelled", message: "Cancelled." },
  invalid: {
    status: 502,
    code: "ai_invalid",
    message:
      "The AI returned an answer that could not be used. This did not use up a request. Please try again.",
  },
};

type Input = z.output<typeof aiRequestSchema>;

interface Job {
  instruction: string;
  data: Record<string, unknown>;
  /** Everything the answer may refer to. */
  source: string;
  maxLength: number;
  kind: "text" | "skills";
  /** Lines to rewrite one by one. The answer must have an entry for each. */
  lines?: string[];
}

const needMore = (message: string) => new ApiError(400, "invalid_input", message);

function describeAnswers(answers: Input["answers"]): string {
  return answers
    .filter(({ answer }) => answer.trim())
    .map(({ question, answer }) => `${question.trim()} ${answer.trim()}`)
    .join("\n");
}

/** Collects the facts for one request and refuses requests that have nothing to work with. */
function prepare(document: ResumeDocument, input: Input): Job {
  const section = document.sections.find(({ id }) => id === input.sectionId);
  if (!section) throw needMore("This section is no longer part of the resume.");
  const notes = input.notes.trim();
  const answers = describeAnswers(input.answers);
  const extra = { ...(notes && { notes }), ...(answers && { answers }) };
  const job = (instruction: string, facts: Record<string, unknown>, options: Partial<Job> = {}): Job => {
    const data = { ...facts, ...extra };
    return { instruction, data, source: JSON.stringify(data), maxLength: 400, kind: "text", ...options };
  };

  if (input.task === "summary") {
    const facts = resumeFacts(document);
    if (Object.keys(facts).length === 0 && !notes) {
      throw needMore("Add a job, a course or a project first, or describe yourself in the notes.");
    }
    return job(INSTRUCTIONS.summary, facts, { maxLength: 900 });
  }

  if (input.task === "skills") {
    const facts = resumeFacts(document);
    const hasBasis = ["experience", "projects", "education", "certifications"].some((key) => key in facts);
    if (!hasBasis && !notes)
      throw needMore("Add a job, a course or a project first. Skills are suggested from those.");
    return job(INSTRUCTIONS.skills, facts, { kind: "skills", maxLength: 60 });
  }

  if (section.type === "summary") {
    if (input.task !== "improve") throw needMore("This action is not available here.");
    const text = section.content.text.trim();
    if (text.length < 20) throw needMore("Write a sentence or two first. There is nothing to improve yet.");
    // The rest of the resume is not sent: the rewrite may only use what the summary says.
    return job(INSTRUCTIONS.improveSummary(input.goal ?? "clearer"), { text }, { maxLength: 1200 });
  }

  const isJob = section.type === "experience";
  if (!isJob && section.type !== "projects") throw needMore("This action is not available here.");
  const item = section.content.items.find(({ id }) => id === input.itemId);
  if (!item) throw needMore("This entry is no longer part of the resume.");
  const description = item.description.trim();

  if (input.task === "improve") {
    const text = toLines(description);
    if (text.join(" ").length < 20)
      throw needMore("Write a line or two first. There is nothing to improve yet.");
    const current = "isCurrent" in item && item.isCurrent;
    return job(
      INSTRUCTIONS.improveBullets(input.goal ?? "clearer"),
      { text, ...(current && { current }) },
      { lines: text, maxLength: 600 },
    );
  }

  if (!description && !notes && !answers) {
    throw needMore("Write a few rough notes about what you did. The AI works from those.");
  }
  if ("company" in item) {
    if (input.task === "project") throw needMore("This action is not available here.");
    return job(
      input.task === "achievements" ? INSTRUCTIONS.achievements : INSTRUCTIONS.work,
      jobFacts(item) ?? {},
    );
  }
  if (input.task !== "project") throw needMore("This action is not available here.");
  return job(INSTRUCTIONS.project, projectFacts(item) ?? {});
}

function tidy(value: string, maxLength: number): string {
  const text = value
    .replace(/[*_`#]{2,}|^\s*[•*–-]\s+/g, "")
    .replace(/\s+/g, " ")
    .replace(/^["“](.*)["”]$/, "$1")
    .trim();
  return text.length <= maxLength ? text : "";
}

const unique = <T>(list: T[], key: (entry: T) => string) => [
  ...new Map(list.map((entry) => [key(entry).toLowerCase(), entry])).values(),
];

type Answer = Pick<AiResponse, "suggestions" | "skills" | "questions" | "removed"> & { problems: string[] };

async function ask(job: Job, run: AiRun, problem?: string): Promise<Answer> {
  const request = { system: SYSTEM, prompt: buildPrompt(job.instruction, job.data, problem), run };
  const cleanQuestions = (questions: string[]) =>
    unique(questions.map((question) => tidy(question, 300)).filter(Boolean), String).slice(
      0,
      AI_LIMITS.questions,
    );

  if (job.kind === "skills") {
    const answer = await generateJson({ ...request, schema: SCHEMAS.skills });
    const skills = answer.skills
      .map(({ name, basis }) => ({ name: tidy(name, job.maxLength), basis: tidy(basis, 120) }))
      .filter(({ name }) => name)
      // Skills are proposals to confirm, so they may be new. Their stated basis may not be.
      .map((skill) =>
        findUnsupported(skill.basis, job.source).length > 0 ? { ...skill, basis: "" } : skill,
      );
    return {
      suggestions: [],
      skills: unique(skills, ({ name }) => name).slice(0, 12),
      questions: cleanQuestions(answer.questions),
      removed: 0,
      problems: [],
    };
  }

  const answer = await generateJson({ ...request, schema: SCHEMAS.text });

  if (job.lines) {
    if (answer.suggestions.length !== job.lines.length) {
      return {
        suggestions: [],
        skills: [],
        questions: [],
        removed: job.lines.length,
        problems: [`${answer.suggestions.length} entries instead of ${job.lines.length}`],
      };
    }
    // A rewrite that adds something is replaced by the user's own line, so no fact gets lost.
    let removed = 0;
    const suggestions = answer.suggestions.map((entry, i) => {
      const line = tidy(entry, job.maxLength);
      if (line && findUnsupported(line, job.source).length === 0) return line;
      removed++;
      return job.lines![i]!;
    });
    return { suggestions, skills: [], questions: [], removed, problems: [] };
  }

  const candidates = unique(
    answer.suggestions.map((entry) => tidy(entry, job.maxLength)).filter(Boolean),
    String,
  );
  const problems = new Set<string>();
  const suggestions = candidates.filter((candidate) => {
    const unsupported = findUnsupported(candidate, job.source);
    unsupported.forEach((detail) => problems.add(detail));
    return unsupported.length === 0;
  });
  return {
    suggestions,
    skills: [],
    questions: cleanQuestions(answer.questions),
    removed: candidates.length - suggestions.length,
    problems: [...problems],
  };
}

/** Runs one AI request for a resume the caller has already checked access to. */
export async function runResumeTask(
  userId: string,
  entitlements: Entitlements,
  document: ResumeDocument,
  input: Input,
  signal: AbortSignal,
): Promise<AiResponse> {
  if (input.task === "improve" && !entitlements.limits.aiImprove) {
    throw upgradeRequired("Rewriting your own text with AI is part of Pro and Lifetime.");
  }
  const job = prepare(document, input);
  return runMetered(userId, entitlements, input.task, signal, async (run) => {
    let answer = await ask(job, run);
    const isEmpty = (value: Answer) => value.suggestions.length + value.skills.length === 0;
    // One more try when every suggestion was dropped for details the user never gave.
    if (isEmpty(answer) && answer.removed > 0) {
      const details = answer.problems.slice(0, 5).join(", ");
      const problem = job.lines
        ? `it had ${details}.`
        : `it contained details that are not in the data (${details}).`;
      answer = await ask(job, run, problem);
      if (isEmpty(answer) && answer.questions.length === 0) {
        throw new AiProviderError("invalid", "no usable suggestion in two answers");
      }
    } else if (isEmpty(answer) && answer.questions.length === 0) {
      throw new AiProviderError("invalid", "no suggestions and no questions");
    }
    const { suggestions, skills, questions, removed } = answer;
    return { result: { suggestions, skills, questions, removed }, counts: !isEmpty(answer) };
  });
}

/** Reserves a request, runs it, and records the outcome. Shared with cover letters. */
export async function runMetered<T extends object>(
  userId: string,
  entitlements: Entitlements,
  feature: string,
  signal: AbortSignal,
  run: (limits: AiRun) => Promise<{ result: T; counts: boolean }>,
): Promise<T & { remaining: number }> {
  const startedAt = Date.now();
  const { usageId, remaining } = await reserveRequest(userId, entitlements, feature);
  const meter: AiMeter = { calls: 0, inputTokens: 0, outputTokens: 0 };
  try {
    const { result, counts } = await run({ meter, signal, deadline: startedAt + BUDGET_MS });
    await settleRequest(usageId, {
      counts,
      errorCode: counts ? undefined : "questions_only",
      meter,
      startedAt,
    });
    return { ...result, remaining: counts ? remaining : remaining + 1 };
  } catch (error) {
    const failure = error instanceof AiProviderError ? error.failure : "error";
    await settleRequest(usageId, { counts: false, errorCode: failure, meter, startedAt });
    if (!(error instanceof AiProviderError)) throw error;
    if (error.failure !== "cancelled") {
      console.error(
        `[ai] ${feature} failed: ${error.failure} (${error.detail}) after ${meter.calls} call(s)`,
      );
    }
    const { status, code, message } = FAILURES[error.failure];
    throw new ApiError(status, code, message);
  }
}
