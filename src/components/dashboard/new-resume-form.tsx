"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import type { TemplateInfo } from "@/config/templates";
import { api, errorMessage } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import type { TemplateId } from "@/lib/resume/schema";

interface TemplateChoice extends TemplateInfo {
  locked: boolean;
  preview: ReactNode;
}

export function NewResumeForm({ templates, initial }: { templates: TemplateChoice[]; initial: TemplateId }) {
  const router = useRouter();
  const [templateId, setTemplateId] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = String(new FormData(event.currentTarget).get("title"));
    setPending(true);
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/api/resumes", { body: { title, templateId } });
      router.push(`/editor/${id}`);
    } catch (cause) {
      setError(errorMessage(cause));
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-8">
      {error && <Notice tone="danger">{error}</Notice>}
      <TextField
        label="Name"
        name="title"
        defaultValue="My resume"
        maxLength={100}
        required
        hint="Only you see this. Use it to tell versions apart."
        className="max-w-md"
      />
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Template</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {templates.map((template) => (
            <label
              key={template.id}
              className={cn(
                "relative flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-surface has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                templateId === template.id
                  ? "border-primary ring-1 ring-primary"
                  : "border-line hover:border-field",
                template.locked && "cursor-not-allowed",
              )}
            >
              <input
                type="radio"
                name="templateId"
                value={template.id}
                checked={templateId === template.id}
                disabled={template.locked}
                onChange={() => setTemplateId(template.id)}
                className="sr-only"
              />
              <span className={cn("block bg-desk px-5 pt-5", template.locked && "opacity-60")}>
                <span className="block aspect-[4/3.6] overflow-hidden shadow-paper">{template.preview}</span>
              </span>
              <span className="block border-t border-line p-4">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{template.name}</span>
                  {template.tier === "pro" && <span className="text-sm text-muted">Pro</span>}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{template.bestFor}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">
          You can switch template at any time without losing anything.
        </p>
      </fieldset>
      <Button type="submit" pending={pending} className="w-full sm:w-auto sm:self-start">
        Create resume
      </Button>
    </form>
  );
}
