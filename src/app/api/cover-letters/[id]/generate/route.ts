import { z } from "zod";
import { assertAiAllowed } from "@/lib/ai/guard";
import { assertLetterSource, runCoverLetterTask } from "@/lib/ai/letter";
import { AI_LIMITS } from "@/lib/ai/tasks";
import { json, parseId, readJson, userRoute } from "@/lib/api";
import { requireCoverLetter } from "@/lib/cover-letter/repository";
import { getEntitlements } from "@/lib/entitlements";
import { requireResume } from "@/lib/resume/repository";
import { text } from "@/lib/resume/schema";

type Params = { id: string };

const schema = z.object({
  answers: z
    .array(z.object({ question: text(300), answer: text(AI_LIMITS.answer) }))
    .max(AI_LIMITS.questions)
    .default([]),
});

/** Seconds the hosting platform should allow. The AI budget is a little shorter. */
export const maxDuration = 60;

export const POST = userRoute<Params>(async ({ request, user, params }) => {
  const id = parseId(params.id, "cover letter");
  const { answers } = await readJson(request, schema, 8 * 1024);
  await assertAiAllowed(request.headers, user.id);
  const [letter, entitlements] = await Promise.all([
    requireCoverLetter(user.id, id),
    getEntitlements(user.id),
  ]);
  assertLetterSource(letter.resumeId);
  const resume = await requireResume(user.id, letter.resumeId);
  return json(
    await runCoverLetterTask(
      user.id,
      entitlements,
      resume.document,
      letter.document,
      answers,
      request.signal,
    ),
  );
});
