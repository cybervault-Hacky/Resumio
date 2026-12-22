import { z } from "zod";
import { json, readJson, userRoute } from "@/lib/api";
import { checkResume } from "@/lib/ats/check";
import { JOB_DESCRIPTION_LIMIT } from "@/lib/ats/types";
import { getEntitlements, upgradeRequired } from "@/lib/entitlements";
import { enforceRateLimit } from "@/lib/rate-limit";
import { requireResume } from "@/lib/resume/repository";
import { text } from "@/lib/resume/schema";

const schema = z.object({
  resumeId: z.uuid("Choose a resume."),
  jobDescription: text(JOB_DESCRIPTION_LIMIT).default(""),
});

/** Nothing sent here is stored, and none of it goes to the AI provider. */
export const POST = userRoute(async ({ request, user }) => {
  const { resumeId, jobDescription } = await readJson(request, schema, 64 * 1024);
  const [resume, entitlements] = await Promise.all([
    requireResume(user.id, resumeId),
    getEntitlements(user.id),
  ]);
  if (!entitlements.limits.atsChecker) throw upgradeRequired("The ATS checker is part of Pro and Lifetime.");
  await enforceRateLimit(`ats:${user.id}`, { limit: 20, windowSeconds: 60 });
  return json(checkResume(resume.document, jobDescription));
});
