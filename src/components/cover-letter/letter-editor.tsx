"use client";

import { useCallback, useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TEMPLATES } from "@/config/templates";
import type { AiSettings } from "@/lib/ai/tasks";
import type { Stored } from "@/lib/autosave/engine";
import { useAutosave } from "@/lib/autosave/use-autosave";
import {
  coverLetterDocumentSchema,
  type CoverLetterDocument,
  type ExperienceChoice,
} from "@/lib/cover-letter/schema";
import { formatDate } from "@/lib/format-date";
import { layoutLetter } from "@/lib/resume/layout";
import { TemplateMenu } from "@/components/editor/design-controls";
import { EditorShell } from "@/components/editor/editor-shell";
import { DocumentPreview } from "@/components/editor/document-preview";
import { LetterAiDialog } from "./letter-ai-dialog";
import { CheckboxField, TextAreaField, TextField } from "@/components/ui/field";

function parseDraft(value: unknown): CoverLetterDocument | null {
  const result = coverLetterDocumentSchema.safeParse(value);
  return result.success ? result.data : null;
}

interface LetterEditorProps extends Stored<CoverLetterDocument> {
  id: string;
  sender: { name: string; headline: string; contacts: { text: string; href?: string }[] };
  /** Title of the source resume, or null when it has been deleted. */
  sourceTitle: string | null;
  choices: ExperienceChoice[];
  allowPro: boolean;
  ai: AiSettings;
}

export function LetterEditor({
  id,
  version,
  document: initial,
  sender,
  sourceTitle,
  choices,
  allowPro,
  ai,
}: LetterEditorProps) {
  const { engine, ...snapshot } = useAutosave<CoverLetterDocument>({
    id,
    url: `/api/cover-letters/${id}`,
    version,
    document: initial,
    parse: parseDraft,
  });
  const { document } = snapshot;
  const { change } = engine;

  const [isAiOpen, setAiOpen] = useState(false);
  const [remaining, setRemaining] = useState(ai.remaining);

  const forPreview = useDeferredValue(document);
  const opening = useMemo(() => [formatDate(new Date())], []);
  const layout = useMemo(
    () => layoutLetter(forPreview.templateId, { sender, opening, body: forPreview.body }),
    [forPreview.templateId, forPreview.body, sender, opening],
  );
  const previews = useMemo(
    () =>
      TEMPLATES.map(
        (template) => layoutLetter(template.id, { sender, opening: [], body: document.body }).pages[0]!,
      ),
    [document.body, sender],
  );

  const toggleExperience = useCallback(
    (entryId: string, checked: boolean) => {
      change((current) => ({
        ...current,
        experienceIds: checked
          ? [...current.experienceIds, entryId]
          : current.experienceIds.filter((value) => value !== entryId),
      }));
    },
    [change],
  );

  const needsUpgrade =
    !allowPro && TEMPLATES.find((template) => template.id === document.templateId)?.tier === "pro";
  const canGenerate = sourceTitle !== null;
  const hasExperience = choices.length > 0;

  return (
    <>
      <EditorShell
        engine={engine}
        snapshot={snapshot}
        what="cover letter"
        backHref="/dashboard/cover-letters"
        pdfHref={`/api/cover-letters/${id}/pdf`}
        title={
          <span className="block truncate">
            {document.jobTitle || "Cover letter"}
            {document.company ? ` at ${document.company}` : ""}
          </span>
        }
        controls={(align) => (
          <TemplateMenu
            pages={previews}
            current={document.templateId}
            allowPro={allowPro}
            align={align}
            onChoose={(templateId) => change((current) => ({ ...current, templateId }))}
          />
        )}
        form={
          <div className="mx-auto flex max-w-2xl flex-col gap-5 pb-16">
            {needsUpgrade && (
              <Notice tone="warning">
                Executive Professional is part of Pro and Lifetime. To download this letter, switch to a free
                template or{" "}
                <Link href="/dashboard/billing" className="font-medium underline underline-offset-2">
                  upgrade
                </Link>
                .
              </Notice>
            )}
            {!canGenerate && (
              <Notice tone="warning">
                The resume this letter was created from has been deleted. The letterhead stays, but there is
                no experience left to draw on, so write the letter yourself.
              </Notice>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Job title"
                value={document.jobTitle}
                maxLength={100}
                onChange={(event) => change((current) => ({ ...current, jobTitle: event.target.value }))}
              />
              <TextField
                label="Company"
                value={document.company}
                maxLength={150}
                onChange={(event) => change((current) => ({ ...current, company: event.target.value }))}
              />
            </div>
            <TextAreaField
              label="Job description"
              rows={6}
              maxLength={8000}
              value={document.jobDescription}
              onChange={(event) => change((current) => ({ ...current, jobDescription: event.target.value }))}
              hint="Paste the whole advert. It is used to write the draft and is stored with this letter."
            />
            <fieldset>
              <legend className="mb-1 text-sm font-medium">Experience to draw on</legend>
              <p className="mb-3 text-sm text-muted">
                {hasExperience
                  ? "The AI uses only these. Untick anything that is not relevant to this job."
                  : "This resume has no jobs or projects yet, so the AI has nothing to draw on."}
              </p>
              {hasExperience && (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {choices.map((choice) => (
                    <li key={choice.id}>
                      <CheckboxField
                        label={<span className="break-words">{choice.label}</span>}
                        checked={document.experienceIds.includes(choice.id)}
                        onChange={(event) => toggleExperience(choice.id, event.target.checked)}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {document.experienceIds.length === 0 && hasExperience && (
                <p className="mt-2 text-sm text-warning-ink">
                  Nothing is ticked, so the AI has no experience to write from.
                </p>
              )}
            </fieldset>
            <TextAreaField
              label="Letter"
              rows={16}
              maxLength={6000}
              value={document.body}
              onChange={(event) => change((current) => ({ ...current, body: event.target.value }))}
              hint="Paragraphs are separated by a blank line. The date and letterhead are printed for you."
              action={
                canGenerate && hasExperience ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={document.experienceIds.length === 0}
                    onClick={() => setAiOpen(true)}
                    icon={<Sparkles className="size-4" aria-hidden="true" />}
                  >
                    Write with AI
                  </Button>
                ) : undefined
              }
            />
            {ai.remaining === 0 && (
              <p className="text-sm text-muted">
                {ai.limit} of {ai.limit} AI requests used this month. They start again on {ai.resetsOn}.
              </p>
            )}
          </div>
        }
        preview={<DocumentPreview layout={layout} />}
      />
      <LetterAiDialog
        letterId={id}
        open={isAiOpen}
        onClose={() => setAiOpen(false)}
        document={document}
        change={change}
        save={engine.flush}
        settings={{ ...ai, remaining }}
        onRemaining={setRemaining}
      />
    </>
  );
}
