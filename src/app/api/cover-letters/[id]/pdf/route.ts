import { parseId, userRoute } from "@/lib/api";
import { assertTemplateAccess, getEntitlements } from "@/lib/entitlements";
import { requireCoverLetter } from "@/lib/cover-letter/repository";
import { renderPdf } from "@/lib/pdf/render";
import { pdfFileName, pdfResponse } from "@/lib/pdf/response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { layoutLetter } from "@/lib/resume/layout";
import { formatDate } from "@/lib/format-date";

export const GET = userRoute<{ id: string }>(async ({ params, user }) => {
  const [letter, entitlements] = await Promise.all([
    requireCoverLetter(user.id, parseId(params.id, "cover letter")),
    getEntitlements(user.id),
  ]);
  const { document, sender } = letter;
  await assertTemplateAccess(entitlements, document.templateId);
  await enforceRateLimit(`pdf:${user.id}`, { limit: 30, windowSeconds: 60 });

  const name = sender.name.trim() || user.name;
  const layout = layoutLetter(document.templateId, {
    sender,
    opening: [formatDate(new Date())],
    body: document.body,
  });
  const file = await renderPdf(layout.pages, {
    title: `${document.jobTitle} – Cover letter`,
    author: name,
  });
  return pdfResponse(file, pdfFileName([name, document.jobTitle, document.company], "Cover-letter"));
});
