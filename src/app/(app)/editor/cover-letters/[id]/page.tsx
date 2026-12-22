import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LetterEditor } from "@/components/cover-letter/letter-editor";
import { getAiSettings } from "@/lib/ai/settings";
import { isUuid } from "@/lib/api";
import { requireCoverLetter } from "@/lib/cover-letter/repository";
import type { ExperienceChoice } from "@/lib/cover-letter/schema";
import { getEntitlements } from "@/lib/entitlements";
import { dateRange } from "@/lib/resume/format";
import { getResume } from "@/lib/resume/repository";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Edit cover letter", robots: { index: false } };

function choicesOf(resume: NonNullable<Awaited<ReturnType<typeof getResume>>>): ExperienceChoice[] {
  const list: ExperienceChoice[] = [];
  for (const section of resume.document.sections) {
    if (!section.isVisible) continue;
    if (section.type === "experience") {
      for (const item of section.content.items) {
        const place = [item.role, item.company].filter(Boolean).join(" at ");
        const dates = dateRange(item.startDate, item.endDate, item.isCurrent);
        list.push({ id: item.id, label: `${place || "Untitled job"}${dates ? ` (${dates})` : ""}` });
      }
    } else if (section.type === "projects") {
      for (const item of section.content.items) {
        const dates = dateRange(item.startDate, item.endDate);
        list.push({ id: item.id, label: `${item.name || "Untitled project"}${dates ? ` (${dates})` : ""}` });
      }
    }
  }
  return list;
}

export default async function LetterEditorPage({ params }: PageProps<"/editor/cover-letters/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/editor/cover-letters/${id}`);
  const [letter, entitlements] = await Promise.all([
    isUuid(id) ? requireCoverLetter(user.id, id).catch(() => null) : null,
    getEntitlements(user.id),
  ]);
  if (!letter) notFound();
  const ai = await getAiSettings(user.id, entitlements);
  const resume = letter.resumeId ? await getResume(user.id, letter.resumeId) : null;

  return (
    <LetterEditor
      id={letter.id}
      version={letter.version}
      document={letter.document}
      sender={letter.sender}
      sourceTitle={resume?.document.title ?? null}
      choices={resume ? choicesOf(resume) : []}
      allowPro={entitlements.limits.proTemplates}
      ai={ai}
    />
  );
}
