"use client";

import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Menu, menuItemClass } from "@/components/ui/menu";
import { Notice } from "@/components/ui/notice";
import { TEMPLATES } from "@/config/templates";
import type { AiSettings } from "@/lib/ai/tasks";
import type { Stored } from "@/lib/autosave/engine";
import { useAutosave } from "@/lib/autosave/use-autosave";
import { SECTION_TITLES } from "@/lib/resume/defaults";
import { addableSections, addSection } from "@/lib/resume/edit";
import { layoutResume } from "@/lib/resume/layout";
import { LIMITS, resumeDocumentSchema, type ResumeDocument, type SectionType } from "@/lib/resume/schema";
import { OpenAiContext, type AiTarget } from "./ai-button";
import { AiDialog } from "./ai-dialog";
import { DesignControls } from "./design-controls";
import { DocumentPreview } from "./document-preview";
import { EditorShell } from "./editor-shell";
import { SectionCard } from "./section-card";
import { TitleInput } from "./title-input";

interface ResumeEditorProps extends Stored<ResumeDocument> {
  id: string;
  allowPro: boolean;
  ai: AiSettings;
}

function parseDraft(value: unknown): ResumeDocument | null {
  const result = resumeDocumentSchema.safeParse(value);
  return result.success ? result.data : null;
}

export function ResumeEditor({ id, version, document: initial, allowPro, ai }: ResumeEditorProps) {
  const { engine, ...snapshot } = useAutosave<ResumeDocument>({
    id,
    url: `/api/resumes/${id}`,
    version,
    document: initial,
    parse: parseDraft,
  });
  const { document } = snapshot;
  const { change } = engine;

  const forPreview = useDeferredValue(document);
  const layout = useMemo(() => layoutResume(forPreview), [forPreview]);

  const list = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => {
    const [personal] = initial.sections;
    const isNew = personal?.type === "personal" && !personal.content.phone && !personal.content.headline;
    return new Set(isNew ? [personal.id] : []);
  });
  const toggle = useCallback((sectionId: string) => {
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(sectionId)) next.add(sectionId);
      return next;
    });
  }, []);

  const [aiTarget, setAiTarget] = useState<AiTarget | null>(null);
  const [isAiOpen, setAiOpen] = useState(false);
  const [remaining, setRemaining] = useState(ai.remaining);
  const openAi = useCallback((target: AiTarget) => {
    setAiTarget(target);
    setAiOpen(true);
  }, []);

  function add(type: SectionType) {
    const result = addSection(document, type);
    change(() => result.document);
    toggle(result.section.id);
    requestAnimationFrame(() => {
      const element = list.current?.querySelector(`[data-section="${result.section.id}"]`);
      element?.scrollIntoView({ block: "start", behavior: "smooth" });
      element?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    });
  }

  const addable = addableSections(document);
  const needsUpgrade =
    !allowPro && TEMPLATES.find((template) => template.id === document.templateId)?.tier === "pro";

  return (
    <OpenAiContext value={openAi}>
      <EditorShell
        engine={engine}
        snapshot={snapshot}
        what="resume"
        backHref="/dashboard/resumes"
        pdfHref={`/api/resumes/${id}/pdf`}
        title={
          <TitleInput
            label="Resume name"
            value={document.title}
            maxLength={LIMITS.title}
            onChange={(title) => change((current) => ({ ...current, title }))}
          />
        }
        controls={(align) => (
          <DesignControls document={document} allowPro={allowPro} change={change} align={align} />
        )}
        form={
          <div className="mx-auto flex max-w-2xl flex-col gap-3 pb-16">
            {needsUpgrade && (
              <Notice tone="warning">
                Executive Professional is part of Pro and Lifetime. To download this resume, switch to a free
                template or{" "}
                <Link href="/dashboard/billing" className="font-medium underline underline-offset-2">
                  upgrade
                </Link>
                .
              </Notice>
            )}
            <ol ref={list} className="flex flex-col gap-3">
              {document.sections.map((section, index) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  index={index}
                  count={document.sections.length}
                  isOpen={open.has(section.id)}
                  onToggle={toggle}
                  change={change}
                />
              ))}
            </ol>
            {addable.length > 0 && (
              <div className="self-start">
                <Menu
                  label="Add section"
                  align="left"
                  triggerClassName={buttonClass("ghost", "md", "text-primary")}
                  trigger={
                    <>
                      <Plus className="size-5" aria-hidden="true" />
                      Add section
                    </>
                  }
                >
                  {(close) =>
                    addable.map((type) => (
                      <button
                        key={type}
                        type="button"
                        className={menuItemClass}
                        onClick={() => {
                          close();
                          add(type);
                        }}
                      >
                        {SECTION_TITLES[type]}
                      </button>
                    ))
                  }
                </Menu>
              </div>
            )}
          </div>
        }
        preview={<DocumentPreview layout={layout} />}
      />
      {aiTarget && (
        <AiDialog
          key={`${aiTarget.sectionId}:${aiTarget.itemId}`}
          resumeId={id}
          target={aiTarget}
          open={isAiOpen}
          onClose={() => setAiOpen(false)}
          document={document}
          change={change}
          save={engine.flush}
          settings={{ ...ai, remaining }}
          onRemaining={setRemaining}
        />
      )}
    </OpenAiContext>
  );
}
