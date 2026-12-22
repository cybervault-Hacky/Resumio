"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextAreaField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { toast } from "@/components/ui/toast";
import { AI_LIMITS, type AiSettings } from "@/lib/ai/tasks";
import { api, ApiClientError, errorMessage } from "@/lib/api-client";
import { COVER_LETTER_LIMITS, type CoverLetterDocument } from "@/lib/cover-letter/schema";
import { AiDisclosure, aiBlocker } from "@/components/editor/ai-parts";
import type { Change } from "@/components/editor/item-list";

interface LetterAiResponse {
  body: string;
  questions: string[];
  removed: number;
  remaining: number;
}

interface LetterAiDialogProps {
  letterId: string;
  open: boolean;
  onClose: () => void;
  document: CoverLetterDocument;
  change: Change<CoverLetterDocument>;
  /** The AI reads the saved letter, so unsaved changes have to go first. */
  save: () => Promise<boolean>;
  settings: AiSettings;
  onRemaining: (remaining: number) => void;
}

/** Stays mounted while closed, so a draft is still there after closing by accident. */
export function LetterAiDialog({
  letterId,
  open,
  onClose,
  document,
  change,
  save,
  settings,
  onRemaining,
}: LetterAiDialogProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [removed, setRemoved] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  const resultArea = useRef<HTMLDivElement>(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (draft !== null) resultArea.current?.focus({ preventScroll: true });
    if (draft !== null) resultArea.current?.scrollIntoView({ block: "nearest" });
  }, [draft]);

  function close() {
    request.current?.abort();
    onClose();
  }

  async function generate() {
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError(null);
    try {
      if (!(await save())) {
        throw new ApiClientError(
          0,
          "unsaved",
          "Your latest changes are not saved yet. Check the message at the top of the editor, then try again.",
        );
      }
      const response = await api<LetterAiResponse>(`/api/cover-letters/${letterId}/generate`, {
        body: {
          answers: questions
            .map((question, i) => ({ question, answer: answers[i]?.trim() ?? "" }))
            .filter(({ answer }) => answer),
        },
        signal: controller.signal,
      });
      setDraft(response.body || null);
      setQuestions(response.questions);
      setAnswers([]);
      setRemoved(response.removed);
      onRemaining(response.remaining);
    } catch (cause) {
      if (controller.signal.aborted) return;
      setError(errorMessage(cause));
      if (cause instanceof ApiClientError && cause.code === "ai_limit") onRemaining(0);
    } finally {
      setPending(false);
    }
  }

  function useDraft() {
    if (draft === null) return;
    const previous = document.body;
    const next = draft;
    change((current) => ({ ...current, body: next }));
    toast("Letter updated.", "success", {
      label: "Undo",
      run: () => change((current) => ({ ...current, body: previous })),
    });
    setDraft(null);
    onClose();
  }

  const blocker = aiBlocker(settings);
  const hasDraft = draft !== null && draft.length > 0;

  return (
    <Dialog open={open} onClose={close} title="Write the letter with AI" className="max-w-xl">
      <div className="flex flex-col gap-4">
        {blocker && draft === null ? (
          <Notice tone="warning">{blocker}</Notice>
        ) : draft === null ? (
          <>
            <AiDisclosure
              settings={settings}
              sent="the job title, company, job description and the experience you ticked"
            />
            <p className="text-sm leading-relaxed text-muted">
              A new draft replaces what is in the letter. Read it before you use it, and change anything that
              is not exactly right.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {settings.remaining} of {settings.limit} AI requests left this month
              </p>
              <Button
                onClick={() => void generate()}
                pending={pending}
                icon={<Sparkles className="size-4.5" aria-hidden="true" />}
              >
                {pending ? "Writing" : document.body ? "Write a new draft" : "Write the letter"}
              </Button>
            </div>
          </>
        ) : (
          <div
            ref={resultArea}
            tabIndex={-1}
            className="flex flex-col gap-4 border-t border-line pt-4 outline-none"
          >
            {removed > 0 && (
              <Notice>
                {removed === 1
                  ? "One sentence was left out because it had a detail you did not give."
                  : `${removed} sentences were left out because they had details you did not give.`}
              </Notice>
            )}
            {questions.length > 0 && (
              <div className="flex flex-col gap-3 rounded-lg bg-canvas p-4">
                <p className="text-sm font-medium">Answer these to make the letter stronger</p>
                {questions.map((question, i) => (
                  <TextField
                    key={question}
                    label={question}
                    value={answers[i] ?? ""}
                    maxLength={AI_LIMITS.answer}
                    onChange={(event) => {
                      const next = [...answers];
                      next[i] = event.target.value;
                      setAnswers(next);
                    }}
                  />
                ))}
              </div>
            )}
            <TextAreaField
              label="Draft"
              rows={14}
              maxLength={COVER_LETTER_LIMITS.body}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              hint="Edit it here if you like, then use it."
            />
          </div>
        )}

        {error && <Notice tone="danger">{error}</Notice>}

        {hasDraft && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => void generate()}
              pending={pending}
              className="sm:mr-auto"
            >
              {questions.some((_, i) => answers[i]?.trim()) ? "Write again with answers" : "Try again"}
            </Button>
            <Button variant="secondary" onClick={close}>
              Keep my letter
            </Button>
            <Button onClick={useDraft}>Use this draft</Button>
          </div>
        )}
        {!hasDraft && draft !== null && questions.length > 0 && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={close} className="sm:mr-auto">
              Close
            </Button>
            <Button onClick={() => void generate()} pending={pending}>
              {answers.some((answer) => answer?.trim()) ? "Write again with answers" : "Try again"}
            </Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}
