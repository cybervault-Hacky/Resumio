import "server-only";
import {
  ApiError as GeminiError,
  GoogleGenAI,
  ThinkingLevel,
  type GenerateContentResponse,
} from "@google/genai";
import { z } from "zod";
import { env } from "@/lib/env";

const ATTEMPT_TIMEOUT_MS = 25_000;
/** Waiting longer than this for a free slot is worse than telling the user to come back. */
const MAX_WAIT_MS = 6_000;
/** Includes the tokens the model spends on thinking. */
const MAX_OUTPUT_TOKENS = 8_192;

export type AiFailure = "unavailable" | "quota" | "timeout" | "blocked" | "invalid" | "cancelled";

export class AiProviderError extends Error {
  constructor(
    readonly failure: AiFailure,
    /** For the server log only. Never contains the user's text. */
    readonly detail: string,
  ) {
    super(detail);
    this.name = "AiProviderError";
  }
}

export interface AiMeter {
  calls: number;
  inputTokens: number;
  outputTokens: number;
}

export interface AiRun {
  meter: AiMeter;
  /** Aborted when the visitor closes the dialog or the page. */
  signal: AbortSignal;
  /** When the whole request must be done, in milliseconds since 1970. */
  deadline: number;
}

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!env.gemini.apiKey) throw new AiProviderError("unavailable", "GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey: env.gemini.apiKey });
  return client;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Google says how long to wait in a field such as "retryDelay": "12s". */
function suggestedDelay(message: string): number | null {
  const seconds = /"retryDelay"\s*:\s*"([\d.]+)s"/.exec(message)?.[1];
  return seconds ? Number(seconds) * 1000 : null;
}

function readResponse(response: GenerateContentResponse): string {
  if (response.promptFeedback?.blockReason) {
    throw new AiProviderError("blocked", `prompt blocked: ${response.promptFeedback.blockReason}`);
  }
  const reason = response.candidates?.[0]?.finishReason;
  if (reason && /SAFETY|BLOCKLIST|PROHIBITED|SPII|RECITATION/.test(reason)) {
    throw new AiProviderError("blocked", `answer blocked: ${reason}`);
  }
  if (reason && reason !== "STOP") throw new AiProviderError("invalid", `finish reason ${reason}`);
  const text = response.text;
  if (!text) throw new AiProviderError("invalid", "empty answer");
  return text;
}

async function callOnce(
  system: string,
  prompt: string,
  jsonSchema: unknown,
  { meter, signal, deadline }: AiRun,
): Promise<string> {
  if (signal.aborted) throw new AiProviderError("cancelled", "visitor left");
  const timeout = Math.min(ATTEMPT_TIMEOUT_MS, deadline - Date.now());
  if (timeout < 1_000) throw new AiProviderError("timeout", "no time left");
  meter.calls++;
  const response = await getClient().models.generateContent({
    model: env.gemini.model,
    contents: prompt,
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      responseJsonSchema: jsonSchema,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      abortSignal: AbortSignal.any([AbortSignal.timeout(timeout), signal]),
    },
  });
  meter.inputTokens += response.usageMetadata?.promptTokenCount ?? 0;
  meter.outputTokens +=
    (response.usageMetadata?.candidatesTokenCount ?? 0) + (response.usageMetadata?.thoughtsTokenCount ?? 0);
  return readResponse(response);
}

/** Decides whether to try again. Returns the pause in milliseconds, or throws. */
function pauseBeforeRetry(error: unknown, attempt: number, { signal, deadline }: AiRun): number {
  if (signal.aborted) throw new AiProviderError("cancelled", "visitor left");
  let failure: AiFailure;
  let detail: string;
  let pause = 800 * 2 ** attempt + Math.random() * 400;

  if (error instanceof AiProviderError) throw error;
  if (error instanceof GeminiError) {
    // Google's own code, such as PERMISSION_DENIED. The rest of the message may quote the prompt.
    const reason = /"status"\s*:\s*"([A-Z_]+)"/.exec(error.message)?.[1] ?? "";
    detail = `HTTP ${error.status} ${reason}`.trim();
    if (error.status === 429) {
      failure = "quota";
      pause = suggestedDelay(error.message) ?? 3_000;
    } else if (error.status === 408 || error.status === 504) failure = "timeout";
    else if (error.status >= 500) failure = "unavailable";
    // A wrong key, model or region does not get better by trying again.
    else throw new AiProviderError("unavailable", detail);
  } else {
    const { name, message } = error as Error;
    failure = name === "TimeoutError" || name === "AbortError" ? "timeout" : "unavailable";
    detail = `${name}: ${message.slice(0, 120)}`;
  }

  const lastAttempt = failure === "unavailable" ? 2 : 1;
  if (attempt >= lastAttempt || pause > MAX_WAIT_MS || Date.now() + pause > deadline - 2_000) {
    throw new AiProviderError(failure, detail);
  }
  return pause;
}

/** Asks Gemini for an answer in the given shape and checks that it has that shape. */
export async function generateJson<T extends z.ZodType>(options: {
  system: string;
  prompt: string;
  schema: T;
  run: AiRun;
}): Promise<z.output<T>> {
  const { system, prompt, schema, run } = options;
  const jsonSchema = z.toJSONSchema(schema);
  delete jsonSchema.$schema;

  for (let attempt = 0; ; attempt++) {
    let answer: string;
    try {
      answer = await callOnce(system, prompt, jsonSchema, run);
    } catch (error) {
      await sleep(pauseBeforeRetry(error, attempt, run));
      continue;
    }
    let value: unknown;
    try {
      value = JSON.parse(answer);
    } catch {
      throw new AiProviderError("invalid", "answer is not JSON");
    }
    const result = schema.safeParse(value);
    if (!result.success) {
      throw new AiProviderError(
        "invalid",
        `answer has the wrong shape at ${result.error.issues[0]?.path.join(".")}`,
      );
    }
    return result.data;
  }
}
