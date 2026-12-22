import { assertAiAllowed } from "@/lib/ai/guard";
import { runResumeTask } from "@/lib/ai/service";
import { aiRequestSchema } from "@/lib/ai/tasks";
import { json, readJson, userRoute } from "@/lib/api";
import { getEntitlements } from "@/lib/entitlements";
import { requireResume } from "@/lib/resume/repository";

/** Seconds the hosting platform should allow. The AI budget is a little shorter. */
export const maxDuration = 60;

export const POST = userRoute(async ({ request, user }) => {
  const input = await readJson(request, aiRequestSchema, 16 * 1024);
  await assertAiAllowed(request.headers, user.id);
  const [resume, entitlements] = await Promise.all([
    requireResume(user.id, input.resumeId),
    getEntitlements(user.id),
  ]);
  return json(await runResumeTask(user.id, entitlements, resume.document, input, request.signal));
});
