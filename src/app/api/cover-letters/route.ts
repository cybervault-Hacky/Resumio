import { z } from "zod";
import { json, readJson, userRoute } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createCoverLetter } from "@/lib/cover-letter/repository";
import { TEMPLATE_IDS, text } from "@/lib/resume/schema";

const schema = z.object({
  resumeId: z.uuid("Choose a resume."),
  jobTitle: text(100).refine((value) => value.trim(), "Give the job a title."),
  company: text(150).refine((value) => value.trim(), "Name the employer."),
  templateId: z.enum(TEMPLATE_IDS, "Choose one of the available templates."),
});

export const POST = userRoute(async ({ request, user }) => {
  await enforceRateLimit(`cover-letter-create:${user.id}`, { limit: 30, windowSeconds: 3600 });
  const id = await createCoverLetter(user, await readJson(request, schema, 4 * 1024));
  return json({ id }, { status: 201 });
});
