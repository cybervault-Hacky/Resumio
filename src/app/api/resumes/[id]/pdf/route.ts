import { parseId, userRoute } from "@/lib/api";
import { assertTemplateAccess, getEntitlements } from "@/lib/entitlements";
import { renderPdf } from "@/lib/pdf/render";
import { pdfFileName, pdfResponse } from "@/lib/pdf/response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { layoutResume } from "@/lib/resume/layout";
import { requireResume } from "@/lib/resume/repository";

export const GET = userRoute<{ id: string }>(async ({ params, user }) => {
  const [resume, entitlements] = await Promise.all([
    requireResume(user.id, parseId(params.id, "resume")),
    getEntitlements(user.id),
  ]);
  const { document } = resume;
  await assertTemplateAccess(entitlements, document.templateId);
  await enforceRateLimit(`pdf:${user.id}`, { limit: 30, windowSeconds: 60 });

  const personal = document.sections.find((section) => section.type === "personal");
  const name = (personal?.type === "personal" && personal.content.fullName.trim()) || user.name;
  const file = await renderPdf(layoutResume(document).pages, { title: `${name} – Resume`, author: name });
  return pdfResponse(file, pdfFileName([name, document.title], "Resume"));
});
