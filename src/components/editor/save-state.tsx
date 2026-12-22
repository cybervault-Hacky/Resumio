"use client";

import { useState, type ReactNode } from "react";
import { CircleAlert, Check, CloudOff } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import type { Autosave, Snapshot } from "@/lib/autosave/engine";

interface Props<T> {
  engine: Autosave<T>;
  status: Snapshot<T>["status"];
  hasLocalCopy: boolean;
  /** "resume" or "cover letter". */
  what: string;
}

export function SaveIndicator<T>({ status }: Pick<Props<T>, "status">) {
  const [icon, label, tone] =
    status.kind === "saved"
      ? [<Check key="i" className="size-4 text-success" aria-hidden="true" />, "Saved", "text-muted"]
      : status.kind === "saving"
        ? [<Spinner key="i" className="size-4" />, "Saving", "text-muted"]
        : status.kind === "offline"
          ? [<CloudOff key="i" className="size-4" aria-hidden="true" />, "Offline", "text-warning-ink"]
          : [<CircleAlert key="i" className="size-4" aria-hidden="true" />, "Not saved", "text-danger"];
  return (
    <span role="status" className={`flex shrink-0 items-center gap-1.5 text-sm ${tone}`}>
      {icon}
      <span className="max-sm:sr-only">{label}</span>
    </span>
  );
}

function Strip({
  tone,
  children,
  action,
}: {
  tone: "warning" | "danger";
  children: ReactNode;
  action: ReactNode;
}) {
  return (
    <div
      role="alert"
      className={
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-2.5 text-sm " +
        (tone === "danger" ? "bg-danger-soft" : "bg-warning-soft")
      }
    >
      <p className="min-w-0 flex-1 basis-72 leading-relaxed">{children}</p>
      <div className="flex shrink-0 gap-2">{action}</div>
    </div>
  );
}

/** Explains what went wrong with saving, and what the user can do about it. */
export function SaveProblem<T>({ engine, status, hasLocalCopy, what }: Props<T>) {
  const [postponed, setPostponed] = useState<unknown>(null);
  const copy = hasLocalCopy
    ? "Your changes are kept in this browser."
    : "This browser cannot keep a copy, so do not close this tab.";
  const retry = (label: string) => (
    <Button variant="secondary" size="sm" onClick={() => void engine.flush()}>
      {label}
    </Button>
  );

  if (status.kind === "offline") {
    return (
      <Strip tone="warning" action={retry("Try now")}>
        Resumio cannot be reached. {copy} Saving continues when the connection is back.
      </Strip>
    );
  }
  if (status.kind === "failed") {
    return (
      <Strip tone="danger" action={retry("Try again")}>
        Not saved. {status.message} {copy}
      </Strip>
    );
  }
  if (status.kind === "signed-out") {
    return (
      <Strip
        tone="danger"
        action={
          <>
            <a href="/login?next=/dashboard" target="_blank" className={buttonClass("secondary", "sm")}>
              Log in
            </a>
            {retry("Save now")}
          </>
        }
      >
        You have been logged out. Log in again in a new tab, then come back here and save. {copy}
      </Strip>
    );
  }
  if (status.kind !== "conflict") return null;

  const { latest } = status;
  return (
    <>
      <Strip
        tone="danger"
        action={
          <Button variant="secondary" size="sm" onClick={() => setPostponed(null)}>
            Choose a version
          </Button>
        }
      >
        This {what} was changed in another tab or on another device. Saving is paused until you choose which
        version to keep.
      </Strip>
      <Dialog
        open={postponed !== latest}
        onClose={() => setPostponed(latest)}
        title={`There are two versions of this ${what}`}
      >
        <p className="leading-relaxed text-muted">
          It was changed in another tab or on another device after you opened it here. Only one version can be
          kept.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button onClick={engine.keepLocalVersion}>Keep the version on this screen</Button>
          <Button variant="secondary" onClick={engine.useServerVersion}>
            Use the other version
          </Button>
        </div>
      </Dialog>
    </>
  );
}
