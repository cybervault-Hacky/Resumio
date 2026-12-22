import { z } from "zod";
import { json, parseId, readJson, userRoute } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { deleteResume, requireResume, saveResume } from "@/lib/resume/repository";
import { resumeDocumentSchema } from "@/lib/resume/schema";

type Params = { id: string };

const saveSchema = z.object({ version: z.int().positive(), document: resumeDocumentSchema });

export const GET = userRoute<Params>(async ({ user, params }) => {
  const resume = await requireResume(user.id, parseId(params.id, "resume"));
  return json({ version: resume.version, updatedAt: resume.updatedAt, document: resume.document });
});

export const PUT = userRoute<Params>(async ({ request, user, params }) => {
  const id = parseId(params.id, "resume");
  await enforceRateLimit(`save:${user.id}`, { limit: 120, windowSeconds: 60 });
  const { version, document } = await readJson(request, saveSchema);
  return json(await saveResume(user.id, id, version, document));
});

export const DELETE = userRoute<Params>(async ({ user, params }) => {
  await deleteResume(user.id, parseId(params.id, "resume"));
  return json({ ok: true });
});
