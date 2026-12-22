"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SelectField, TextAreaField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorMessage } from "@/lib/api-client";
import { JOB_DESCRIPTION_LIMIT, type AtsReport } from "@/lib/ats/types";
import { readJobDescription, writeJobDescription } from "@/lib/drafts";
import { AtsResults } from "./ats-results";

interface AtsCheckerProps {
  resumes: { id: string; title: string }[];
  initialId: string;
}

const neverChanges = () => () => {};

export function AtsChecker({ resumes, initialId }: AtsCheckerProps) {
  const [resumeId, setResumeId] = useState(initialId);
  // Kept while the tab is open, so it is still there after a trip to the editor.
  const stored = useSyncExternalStore(neverChanges, readJobDescription, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const jobDescription = typed ?? stored;
  const [result, setResult] = useState<{ report: AtsReport; id: string; title: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const results = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!result) return;
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: "start" });
  }, [result]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const report = await api<AtsReport>("/api/ats", { body: { resumeId, jobDescription } });
      const title = resumes.find(({ id }) => id === resumeId)?.title ?? "";
      setResult({ report, id: resumeId, title });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form
        method="post"
        onSubmit={submit}
        className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-5 sm:p-6"
      >
        <SelectField
          label="Resume"
          value={resumeId}
          onChange={(event) => setResumeId(event.target.value)}
          className="sm:max-w-md"
        >
          {resumes.map((resume) => (
            <option key={resume.id} value={resume.id}>
              {resume.title}
            </option>
          ))}
        </SelectField>
        <TextAreaField
          label="Job description"
          rows={8}
          maxLength={JOB_DESCRIPTION_LIMIT}
          value={jobDescription}
          onChange={(event) => {
            setTyped(event.target.value);
            writeJobDescription(event.target.value);
          }}
          hint="Paste the whole text, including the requirements. Without it, only the resume itself is checked. We do not save it, and no AI reads it."
        />
        {error && <Notice tone="danger">{error}</Notice>}
        <Button type="submit" pending={pending} className="w-full sm:w-auto sm:self-start">
          Check resume
        </Button>
      </form>
      {result && <AtsResults headingRef={results} {...result} />}
    </>
  );
}
