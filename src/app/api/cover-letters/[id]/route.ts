import { z } from "zod";
import { json, parseId, readJson, userRoute } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { deleteCoverLetter, requireCoverLetter, saveCoverLetter } from "@/lib/cover-letter/repository";
import { coverLetterDocumentSchema } from "@/lib/cover-letter/schema";

type Params = { id: string };

const saveSchema = z.object({ version: z.int().positive(), document: coverLetterDocumentSchema });

export const GET = userRoute<Params>(async ({ user, params }) => {
  const letter = await requireCoverLetter(user.id, parseId(params.id, "cover letter"));
  return json({ version: letter.version, updatedAt: letter.updatedAt, document: letter.document });
});

export const PUT = userRoute<Params>(async ({ request, user, params }) => {
  const id = parseId(params.id, "cover letter");
  await enforceRateLimit(`cover-letter-save:${user.id}`, { limit: 120, windowSeconds: 60 });
  const { version, document } = await readJson(request, saveSchema);
  return json(await saveCoverLetter(user.id, id, version, document));
});

export const DELETE = userRoute<Params>(async ({ user, params }) => {
  await deleteCoverLetter(user.id, parseId(params.id, "cover letter"));
  return json({ ok: true });
});
