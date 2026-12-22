import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResumeEditor } from "@/components/editor/resume-editor";
import { getAiSettings } from "@/lib/ai/settings";
import { isUuid } from "@/lib/api";
import { getEntitlements } from "@/lib/entitlements";
import { getResume } from "@/lib/resume/repository";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Edit resume", robots: { index: false } };

export default async function EditorPage({ params }: PageProps<"/editor/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/editor/${id}`);
  const [resume, entitlements] = await Promise.all([
    isUuid(id) ? getResume(user.id, id) : null,
    getEntitlements(user.id),
  ]);
  if (!resume) notFound();
  const ai = await getAiSettings(user.id, entitlements);
  return (
    <ResumeEditor
      id={resume.id}
      version={resume.version}
      document={resume.document}
      allowPro={entitlements.limits.proTemplates}
      ai={ai}
    />
  );
}
