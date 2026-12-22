"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { toast } from "@/components/ui/toast";
import {
  AI_LIMITS,
  type AiRequest,
  type AiResponse,
  type AiSettings,
  type AiTask,
  type ImproveGoal,
} from "@/lib/ai/tasks";
import { api, ApiClientError, errorMessage } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { addItem, editItem, editSection } from "@/lib/resume/edit";
import { splitSkills, toLines } from "@/lib/resume/format";
import { LIMITS, type ResumeDocument } from "@/lib/resume/schema";
import type { AiTarget } from "./ai-button";
import { aiBlocker, AiDisclosure, Choices, UpgradeNotice } from "./ai-parts";
import type { Change } from "./item-list";

const MODES: Record<AiTarget["kind"], { value: AiTask; label: string }[]> = {
  summary: [
    { value: "summary", label: "Write new" },
    { value: "improve", label: "Improve mine" },
  ],
  experience: [
    { value: "work", label: "Bullet points" },
    { value: "achievements", label: "Achievements" },
    { value: "improve", label: "Improve mine" },
  ],
  projects: [
    { value: "project", label: "Bullet points" },
    { value: "improve", label: "Improve mine" },
  ],
  skills: [{ value: "skills", label: "Suggest" }],
};

const GOALS: { value: ImproveGoal; label: string }[] = [
  { value: "clearer", label: "Clearer" },
  { value: "shorter", label: "Shorter" },
  { value: "grammar", label: "Fix grammar" },
];

const NOTES: Partial<Record<AiTask, { label: string; hint: string }>> = {
  summary: {
    label: "Anything to include? (optional)",
    hint: "For example, the kind of role you want. The rest comes from your resume.",
  },
  work: {
    label: "What did you do in this job?",
    hint: "Rough notes are fine: tasks, tools, numbers, what changed.",
  },
  achievements: {
    label: "What went well?",
    hint: "What was the situation, what did you do, and what changed? Add numbers if you know them.",
  },
  project: {
    label: "What did you build, and how?",
    hint: "Rough notes are fine: the goal, the tools, the result.",
  },
};

const TITLES: Record<AiTarget["kind"], string> = {
  summary: "Summary with AI",
  experience: "Describe this job with AI",
  projects: "Describe this project with AI",
  skills: "Suggest skills with AI",
};

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

interface AiDialogProps {
  resumeId: string;
  target: AiTarget;
  open: boolean;
  onClose: () => void;
  document: ResumeDocument;
  change: Change;
  /** The AI reads the saved resume, so unsaved changes have to go first. */
  save: () => Promise<boolean>;
  settings: AiSettings;
  onRemaining: (remaining: number) => void;
}

/** Stays mounted while closed, so a result is still there after closing by accident. */
export function AiDialog({
  resumeId,
  target,
  open,
  onClose,
  document,
  change,
  save,
  settings,
  onRemaining,
}: AiDialogProps) {
  const modes = MODES[target.kind];
  const [task, setTask] = useState<AiTask>(modes[0]!.value);
  const [goal, setGoal] = useState<ImproveGoal>("clearer");
  const [notes, setNotes] = useState("");
  const [answers, setAnswers] = useState<string[]>([]);
  const [result, setResult] = useState<AiResponse | null>(null);
  /** The user's lines at the time of a rewrite, to line them up with the answer. */
  const [before, setBefore] = useState<string[]>([]);
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [groupId, setGroupId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);
  const resultArea = useRef<HTMLDivElement>(null);
  const name = useId();

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (result) resultArea.current?.focus({ preventScroll: true });
    if (result) resultArea.current?.scrollIntoView({ block: "nearest" });
  }, [result]);

  const section = document.sections.find(({ id }) => id === target.sectionId);
  const item =
    section && (section.type === "experience" || section.type === "projects")
      ? section.content.items.find(({ id }) => id === target.itemId)
      : undefined;
  const text = section?.type === "summary" ? section.content.text : (item?.description ?? "");
  const groups = section?.type === "skills" ? section.content.items : [];
  const isImprove = task === "improve";
  const hasText = text.trim().length > 0;

  function close() {
    request.current?.abort();
    onClose();
  }

  function start(next: AiTask) {
    setTask(next);
    setResult(null);
    setAnswers([]);
    setError(null);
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
          "Your latest changes are not saved yet, so the AI cannot see them. Check the message at the top of the editor, then try again.",
        );
      }
      const body: AiRequest = {
        resumeId,
        task,
        sectionId: target.sectionId,
        itemId: target.itemId,
        goal: isImprove ? goal : undefined,
        notes: isImprove ? "" : notes,
        answers: (result?.questions ?? [])
          .map((question, i) => ({ question, answer: answers[i]?.trim() ?? "" }))
          .filter(({ answer }) => answer),
      };
      const response = await api<AiResponse>("/api/ai", { body, signal: controller.signal });
      const lines = toLines(text);
      setBefore(lines);
      setSelected(
        new Set(
          target.kind === "skills"
            ? []
            : target.kind === "summary"
              ? [0]
              : response.suggestions.flatMap((line, i) => (isImprove && line === lines[i] ? [] : [i])),
        ),
      );
      setAnswers([]);
      setResult(response);
      onRemaining(response.remaining);
    } catch (cause) {
      if (controller.signal.aborted) return;
      setError(errorMessage(cause));
      if (cause instanceof ApiClientError && cause.code === "ai_limit") onRemaining(0);
    } finally {
      setPending(false);
    }
  }

  function toggle(index: number) {
    setError(null);
    if (target.kind === "summary") return setSelected(new Set([index]));
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  }

  function setText(value: string) {
    change((current) =>
      target.itemId
        ? editItem(current, target.sectionId, target.itemId, { description: value })
        : editSection(current, target.sectionId, (entry) =>
            entry.type === "summary" ? { ...entry, content: { text: value } } : entry,
          ),
    );
  }

  function applyText(value: string, message: string) {
    const max =
      target.kind === "summary"
        ? LIMITS.summary
        : target.kind === "projects"
          ? LIMITS.projects.description
          : LIMITS.experience.description;
    if (value.length > max) {
      setError(
        `This would be longer than the ${max.toLocaleString("en-IN")} characters the field holds. Select less.`,
      );
      return;
    }
    const previous = text;
    setText(value);
    finish(message, () => setText(previous));
  }

  function finish(message: string, undo: () => void) {
    toast(message, "success", { label: "Undo", run: undo });
    setResult(null);
    setNotes("");
    onClose();
  }

  const chosen = (result?.suggestions ?? []).filter((_, i) => selected.has(i));

  function addSkills() {
    if (section?.type !== "skills" || !result) return;
    const picked = result.skills.filter((_, i) => selected.has(i)).map(({ name: skill }) => skill);
    const group = groups.find(({ id }) => id === groupId) ?? groups[0];
    const known = new Set(
      groups.flatMap(({ skills }) => splitSkills(skills)).map((skill) => skill.toLowerCase()),
    );
    const added = picked.filter((skill) => !known.has(skill.toLowerCase()));
    const value = [...splitSkills(group?.skills ?? ""), ...added].join(", ");
    if (value.length > LIMITS.skills.skills) {
      setError("This group is full. Add another skill group first, or select fewer skills.");
      return;
    }
    const message = `${count(added.length, "skill")} added.`;
    if (group) {
      const previous = group.skills;
      change((current) => editItem(current, section.id, group.id, { skills: value }));
      finish(message, () =>
        change((current) => editItem(current, section.id, group.id, { skills: previous })),
      );
      return;
    }
    let created = "";
    change((current) => {
      const next = addItem(current, section);
      created = next.item.id;
      return editItem(next.document, section.id, created, { skills: value });
    });
    finish(message, () => change((current) => editItem(current, section.id, created, { skills: "" })));
  }

  const blocker = aiBlocker(settings);
  const locked = isImprove && !settings.canImprove;
  const notesField = NOTES[task];
  const what = item && ("company" in item ? item.role || item.company : item.name);
  const sent =
    target.kind === "summary" && isImprove
      ? "your summary"
      : target.kind === "experience"
        ? "this job entry and your notes"
        : target.kind === "projects"
          ? "this project entry and your notes"
          : "the text of your resume";

  return (
    <Dialog open={open} onClose={close} title={TITLES[target.kind]} className="max-w-xl">
      <div className="flex flex-col gap-4">
        {what && <p className="-mt-2 truncate text-sm text-muted">{what}</p>}

        {blocker && !result ? (
          <Notice tone="warning">{blocker}</Notice>
        ) : (
          <>
            {modes.length > 1 && (
              <Choices
                legend="What to write"
                name={`${name}-mode`}
                value={task}
                options={modes}
                onChange={start}
              />
            )}
            {locked ? (
              <UpgradeNotice>Rewriting your own text with AI is part of Pro and Lifetime.</UpgradeNotice>
            ) : isImprove && text.trim().length < 20 ? (
              <Notice>Write a sentence or two in the editor first. Then the AI can improve it.</Notice>
            ) : (
              <>
                {isImprove && (
                  <Choices
                    legend="How to improve it"
                    name={`${name}-goal`}
                    value={goal}
                    options={GOALS}
                    onChange={(value) => {
                      setGoal(value);
                      setResult(null);
                    }}
                  />
                )}
                {notesField && (
                  <TextAreaField
                    label={
                      hasText && target.kind !== "summary" ? "Anything to add? (optional)" : notesField.label
                    }
                    hint={notesField.hint}
                    value={notes}
                    maxLength={AI_LIMITS.notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                )}
                {!result && (
                  <>
                    <AiDisclosure settings={settings} sent={sent} />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-muted">
                        {settings.remaining} of {settings.limit} AI requests left this month
                      </p>
                      <Button
                        onClick={generate}
                        pending={pending}
                        icon={<Sparkles className="size-4.5" aria-hidden="true" />}
                      >
                        {pending
                          ? "Writing"
                          : isImprove
                            ? "Improve"
                            : target.kind === "skills"
                              ? "Suggest skills"
                              : "Write"}
                      </Button>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}

        {result && (
          <div
            ref={resultArea}
            tabIndex={-1}
            className="flex flex-col gap-4 border-t border-line pt-4 outline-none"
          >
            <Results
              name={`${name}-result`}
              result={result}
              kind={target.kind}
              before={isImprove && target.kind !== "summary" ? before : null}
              selected={selected}
              onToggle={toggle}
            />
            {groups.length > 1 && result.skills.length > 0 && (
              <SelectField
                label="Add to"
                value={groupId || groups[0]!.id}
                onChange={(event) => setGroupId(event.target.value)}
              >
                {groups.map((group, i) => (
                  <option key={group.id} value={group.id}>
                    {group.name.trim() || `Group ${i + 1}`}
                  </option>
                ))}
              </SelectField>
            )}
            {result.questions.length > 0 && (
              <div className="flex flex-col gap-3 rounded-lg bg-canvas p-4">
                <p className="text-sm font-medium">
                  {result.suggestions.length + result.skills.length > 0
                    ? "Answers to these would make it stronger"
                    : "The AI needs a little more from you first"}
                </p>
                {result.questions.map((question, i) => (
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
          </div>
        )}

        {error && <Notice tone="danger">{error}</Notice>}

        {result && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            {!blocker && !locked && (
              <Button variant="secondary" onClick={generate} pending={pending} className="sm:mr-auto">
                {answers.some((answer) => answer?.trim()) ? "Write again with answers" : "Try again"}
              </Button>
            )}
            {result.skills.length > 0 && (
              <Button onClick={addSkills} disabled={selected.size === 0 || pending}>
                {selected.size > 0 ? `Add ${count(selected.size, "skill")}` : "Add skills"}
              </Button>
            )}
            {target.kind === "summary" && chosen.length > 0 && (
              <Button onClick={() => applyText(chosen[0]!, "Summary updated.")} disabled={pending}>
                {hasText ? "Replace my summary" : "Use this summary"}
              </Button>
            )}
            {target.kind !== "summary" && isImprove && selected.size > 0 && (
              <Button
                disabled={pending}
                onClick={() =>
                  applyText(
                    before.map((line, i) => (selected.has(i) ? result.suggestions[i]! : line)).join("\n"),
                    "Text updated.",
                  )
                }
              >
                Replace {count(selected.size, "line")}
              </Button>
            )}
            {target.kind !== "summary" && !isImprove && chosen.length > 0 && (
              <>
                {hasText && (
                  <Button
                    variant="secondary"
                    disabled={pending}
                    onClick={() => applyText(chosen.join("\n"), "Text replaced.")}
                  >
                    Replace my text
                  </Button>
                )}
                <Button
                  disabled={pending}
                  onClick={() =>
                    applyText(
                      [...(hasText ? [text.trimEnd()] : []), ...chosen].join("\n"),
                      `${count(chosen.length, "bullet")} added.`,
                    )
                  }
                >
                  Add {count(chosen.length, "bullet")}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}

interface ResultsProps {
  name: string;
  result: AiResponse;
  kind: AiTarget["kind"];
  /** Original lines, when the suggestions are rewrites of them. */
  before: string[] | null;
  selected: ReadonlySet<number>;
  onToggle: (index: number) => void;
}

function Results({ name, result, kind, before, selected, onToggle }: ResultsProps) {
  const isSkills = kind === "skills";
  const entries = isSkills
    ? result.skills.map((skill, index) => ({
        index,
        text: skill.name,
        note: skill.basis && `From: ${skill.basis}`,
      }))
    : result.suggestions
        .map((text, index) => ({ index, text, note: before ? `Now: ${before[index] ?? ""}` : "" }))
        .filter(({ index, text }) => !before || text !== before[index]);

  return (
    <>
      {entries.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            {isSkills
              ? "Tick only the skills you really have"
              : kind === "summary" && entries.length > 1
                ? "Pick one, and check that every word is true"
                : "Check that everything is true before you use it"}
          </legend>
          <ul className={cn("flex flex-col gap-2", isSkills && "sm:grid sm:grid-cols-2")}>
            {entries.map(({ index, text, note }) => (
              <li key={index}>
                <label
                  className={cn(
                    "flex h-full cursor-pointer items-start gap-3 rounded-lg border p-3 text-[0.9375rem] leading-relaxed",
                    selected.has(index) ? "border-primary bg-primary/4" : "border-line hover:border-field",
                  )}
                >
                  <input
                    type={kind === "summary" ? "radio" : "checkbox"}
                    name={name}
                    checked={selected.has(index)}
                    onChange={() => onToggle(index)}
                    className="mt-1 size-4.5 shrink-0 cursor-pointer accent-primary"
                  />
                  <span className="min-w-0">
                    {text}
                    {note && <span className="mt-0.5 block text-sm text-muted">{note}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
      {entries.length === 0 && before && <p className="text-[0.9375rem]">The AI found nothing to change.</p>}
      {result.removed > 0 && (
        <p className="text-sm leading-relaxed text-muted">
          {before
            ? `${count(result.removed, "line")} stayed as you wrote ${result.removed === 1 ? "it" : "them"}, because the rewrite had details that are not in your text.`
            : `${count(result.removed, "suggestion")} left out because of details you did not give.`}
        </p>
      )}
    </>
  );
}
