"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Check, ChevronDown, LayoutTemplate, Lock } from "lucide-react";
import { PageSvg } from "@/components/resume/page-svg";
import { buttonClass } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { TEMPLATES, templateName } from "@/config/templates";
import { cn } from "@/lib/cn";
import { layoutResume } from "@/lib/resume/layout";
import type { Page } from "@/lib/resume/layout";
import type { Density, ResumeDocument, TemplateId } from "@/lib/resume/schema";
import type { Change } from "./item-list";

const DENSITY_LABELS: Record<Density, string> = {
  compact: "Compact",
  standard: "Standard",
  relaxed: "Relaxed",
};

interface TemplateChoicesProps {
  /** One first page per template, in the order of `TEMPLATES`. */
  pages: Page[];
  current: TemplateId;
  allowPro: boolean;
  onChoose: (id: TemplateId) => void;
}

/** Shows the user's own first page in each design. */
export function TemplateChoices({ pages, current, allowPro, onChoose }: TemplateChoicesProps) {
  return (
    <div className="grid grid-cols-3 items-start gap-3">
      {TEMPLATES.map((template, i) => {
        const isCurrent = current === template.id;
        const isLocked = template.tier === "pro" && !allowPro;
        return (
          <button
            key={template.id}
            type="button"
            aria-pressed={isCurrent}
            disabled={isLocked}
            onClick={() => onChoose(template.id)}
            className="group rounded-lg text-left"
          >
            <span
              className={cn(
                "block overflow-hidden rounded-md border-2 bg-white",
                isCurrent ? "border-primary" : "border-line group-hover:border-field",
                isLocked && "opacity-55",
              )}
            >
              <PageSvg page={pages[i]!} />
            </span>
            <span className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug font-medium">
              {isCurrent && <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />}
              {isLocked && <Lock className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden="true" />}
              <span className={cn(isLocked && "text-muted")}>
                {template.name}
                {isLocked && <span className="sr-only"> (Pro)</span>}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface TemplateMenuProps extends TemplateChoicesProps {
  align?: "left" | "right";
}

/** The template picker, shared by the resume and cover letter editors. */
export function TemplateMenu({ pages, current, allowPro, onChoose, align = "right" }: TemplateMenuProps) {
  return (
    <Menu
      label={`Template: ${templateName(current)}`}
      align={align}
      className="w-[min(30rem,calc(100vw-1.5rem))] p-3"
      triggerClassName={buttonClass("secondary", "sm")}
      trigger={
        <>
          <LayoutTemplate className="size-4 text-muted" aria-hidden="true" />
          {templateName(current)}
          <ChevronDown className="size-4 text-muted" aria-hidden="true" />
        </>
      }
    >
      {(close) => (
        <>
          <TemplateChoices
            pages={pages}
            current={current}
            allowPro={allowPro}
            onChoose={(id) => {
              onChoose(id);
              close();
            }}
          />
          {!allowPro && (
            <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
              Executive Professional is part of Pro and Lifetime.{" "}
              <Link href="/dashboard/billing" className="font-medium text-primary hover:underline">
                See upgrades
              </Link>
            </p>
          )}
        </>
      )}
    </Menu>
  );
}

interface DesignControlsProps {
  document: ResumeDocument;
  allowPro: boolean;
  change: Change;
  align: "left" | "right";
}

export function DesignControls({ document, allowPro, change, align }: DesignControlsProps) {
  const pages = useMemo(
    () => TEMPLATES.map((template) => layoutResume({ ...document, templateId: template.id }).pages[0]!),
    [document],
  );
  return (
    <div className="flex items-center gap-2">
      <TemplateMenu
        pages={pages}
        current={document.templateId}
        allowPro={allowPro}
        align={align}
        onChoose={(templateId) => change((current) => ({ ...current, templateId }))}
      />
      <div className="relative">
        <select
          aria-label="Spacing"
          value={document.density}
          onChange={(event) => {
            const density = event.target.value as Density;
            change((current) => ({ ...current, density }));
          }}
          className={buttonClass("secondary", "sm", "appearance-none pr-8")}
        >
          {Object.entries(DENSITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
