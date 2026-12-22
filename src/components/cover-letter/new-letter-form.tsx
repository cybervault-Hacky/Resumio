"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { TEMPLATES } from "@/config/templates";
import { api, errorMessage } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import type { TemplateId } from "@/lib/resume/schema";

interface NewLetterFormProps {
  resumes: { id: string; title: string }[];
  allowPro: boolean;
  initialTemplate: TemplateId;
}

export function NewLetterForm({ resumes, allowPro, initialTemplate }: NewLetterFormProps) {
  const router = useRouter();
  const [resumeId, setResumeId] = useState(resumes[0]!.id);
  const [templateId, setTemplateId] = useState(initialTemplate);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/api/cover-letters", {
        body: {
          resumeId,
          jobTitle: String(data.get("jobTitle")),
          company: String(data.get("company")),
          templateId,
        },
      });
      router.push(`/editor/cover-letters/${id}`);
    } catch (cause) {
      setError(errorMessage(cause));
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-6">
      {error && <Notice tone="danger">{error}</Notice>}
      <SelectField
        label="Resume"
        value={resumeId}
        onChange={(event) => setResumeId(event.target.value)}
        hint="The letterhead and the list of experience come from this resume."
        className="max-w-md"
      >
        {resumes.map((resume) => (
          <option key={resume.id} value={resume.id}>
            {resume.title}
          </option>
        ))}
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Job title"
          name="jobTitle"
          required
          maxLength={100}
          placeholder="Data Analyst"
          hint="As it appears in the advert."
        />
        <TextField label="Company" name="company" required maxLength={150} placeholder="Kaveri Foods" />
      </div>
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Template</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {TEMPLATES.map((template) => {
            const locked = template.tier === "pro" && !allowPro;
            return (
              <label
                key={template.id}
                className={cn(
                  "flex cursor-pointer flex-col rounded-xl border p-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary",
                  templateId === template.id
                    ? "border-primary ring-1 ring-primary"
                    : "border-line hover:border-field",
                  locked && "cursor-not-allowed",
                )}
              >
                <input
                  type="radio"
                  name="templateId"
                  value={template.id}
                  checked={templateId === template.id}
                  disabled={locked}
                  onChange={() => setTemplateId(template.id)}
                  className="sr-only"
                />
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{template.name}</span>
                  {template.tier === "pro" && <span className="text-sm text-muted">Pro</span>}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{template.bestFor}</span>
              </label>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-muted">
          The letter uses the same design as the resume, so they match. You can switch at any time.
        </p>
      </fieldset>
      <Button type="submit" pending={pending} className="w-full sm:w-auto sm:self-start">
        Create cover letter
      </Button>
    </form>
  );
}
