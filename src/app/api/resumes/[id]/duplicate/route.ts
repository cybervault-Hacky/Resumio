import { json, parseId, userRoute } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { duplicateResume } from "@/lib/resume/repository";

export const POST = userRoute<{ id: string }>(async ({ user, params }) => {
  await enforceRateLimit(`resume-create:${user.id}`, { limit: 30, windowSeconds: 3600 });
  const id = await duplicateResume(user.id, parseId(params.id, "resume"));
  return json({ id }, { status: 201 });
});
