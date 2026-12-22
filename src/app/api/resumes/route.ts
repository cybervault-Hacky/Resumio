import { z } from "zod";
import { json, readJson, userRoute } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createResume } from "@/lib/resume/repository";
import { TEMPLATE_IDS, text } from "@/lib/resume/schema";

const schema = z.object({
  title: text(100).refine((value) => value.trim(), "Give this resume a name."),
  templateId: z.enum(TEMPLATE_IDS, "Choose one of the available templates."),
});

export const POST = userRoute(async ({ request, user }) => {
  await enforceRateLimit(`resume-create:${user.id}`, { limit: 30, windowSeconds: 3600 });
  const id = await createResume(user, await readJson(request, schema, 4 * 1024));
  return json({ id }, { status: 201 });
});
