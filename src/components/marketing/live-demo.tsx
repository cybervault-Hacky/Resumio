"use client";

import { lazy, Suspense, useState, type ReactNode } from "react";
import { TextAreaField, TextField } from "@/components/ui/field";
import { TEMPLATES } from "@/config/templates";
import { cn } from "@/lib/cn";
import type { TemplateId } from "@/lib/resume/schema";

// Loaded on the first change, so visitors who only read the page do not download it.
const DemoPage = lazy(() => import("./demo-page"));

export interface DemoValues {
  fullName: string;
  headline: string;
  description: string;
  templateId: TemplateId;
}

export function LiveDemo({ initial, children }: { initial: DemoValues; children: ReactNode }) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState(false);

  function change(patch: Partial<DemoValues>) {
    setTouched(true);
    setValues((current) => ({ ...current, ...patch }));
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)] lg:gap-12">
      <div className="flex flex-col gap-5">
        <TextField
          label="Full name"
          value={values.fullName}
          maxLength={60}
          autoComplete="off"
          onChange={(event) => change({ fullName: event.target.value })}
        />
        <TextField
          label="Job title"
          value={values.headline}
          maxLength={80}
          autoComplete="off"
          onChange={(event) => change({ headline: event.target.value })}
        />
        <TextAreaField
          label="What did you do in your last job?"
          hint="Each line becomes a bullet point. Nothing you type here is saved."
          value={values.description}
          maxLength={900}
          onChange={(event) => change({ description: event.target.value })}
        />
      </div>

      <div className="min-w-0">
        <div role="group" aria-label="Template" className="mb-4 flex flex-wrap gap-1.5">
          {TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              aria-pressed={values.templateId === template.id}
              onClick={() => change({ templateId: template.id })}
              className={cn(
                "h-10 rounded-lg px-3.5 text-sm font-medium transition-colors",
                values.templateId === template.id
                  ? "bg-ink text-white"
                  : "text-muted hover:bg-ink/5 hover:text-ink",
              )}
            >
              {template.name}
            </button>
          ))}
        </div>
        <div className="aspect-[595/700] overflow-hidden bg-white shadow-paper">
          {touched ? (
            <Suspense fallback={children}>
              <DemoPage values={values} />
            </Suspense>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
