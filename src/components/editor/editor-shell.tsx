"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { useDownload } from "@/components/dashboard/use-download";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast, Toaster } from "@/components/ui/toast";
import { useMediaQuery } from "@/components/ui/use-media-query";
import type { Autosave, Snapshot } from "@/lib/autosave/engine";
import { cn } from "@/lib/cn";
import { SaveIndicator, SaveProblem } from "./save-state";

interface EditorShellProps<T> {
  engine: Autosave<T>;
  snapshot: Snapshot<T>;
  what: string;
  backHref: string;
  pdfHref: string;
  title: ReactNode;
  /** Template and spacing. In the toolbar on wide screens, above the preview on small ones. */
  controls: (align: "left" | "right") => ReactNode;
  form: ReactNode;
  preview: ReactNode;
}

/** The frame shared by the resume and cover letter editors. */
export function EditorShell<T>({
  engine,
  snapshot,
  what,
  backHref,
  pdfHref,
  title,
  controls,
  form,
  preview,
}: EditorShellProps<T>) {
  const { status, hasLocalCopy, wasRestored } = snapshot;
  const router = useRouter();
  const isWide = useMediaQuery("(min-width: 64rem)", true);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [leaving, setLeaving] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const { download } = useDownload();

  useEffect(() => {
    if (wasRestored) toast("Your unsaved changes from last time are back.");
  }, [wasRestored]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void engine.flush();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [engine]);

  async function leave(event: MouseEvent<HTMLAnchorElement>) {
    if (!engine.isDirty || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const timeout = new Promise<false>((resolve) => setTimeout(() => resolve(false), 5000));
    if (await Promise.race([engine.flush(), timeout])) router.push(backHref);
    else setLeaving(true);
  }

  async function downloadPdf() {
    setPreparing(true);
    if (await engine.flush()) await download(pdfHref);
    else toast("The PDF was not created, because your latest changes are not saved yet.", "danger");
    setPreparing(false);
  }

  const tabs = (["edit", "preview"] as const).map((name) => (
    <button
      key={name}
      type="button"
      aria-pressed={tab === name}
      onClick={() => setTab(name)}
      className={cn(
        "h-11 flex-1 border-b-2 text-[0.9375rem] font-medium",
        tab === name ? "border-primary text-ink" : "border-transparent text-muted",
      )}
    >
      {name === "edit" ? "Edit" : "Preview"}
    </button>
  ));

  return (
    <div className="flex h-dvh flex-col">
      <header className="z-20 border-b border-line bg-surface">
        <div className="flex h-15 items-center gap-1 px-2 sm:gap-3 sm:px-4">
          <Link
            href={backHref}
            onClick={leave}
            aria-label="Back to dashboard"
            title="Back to dashboard"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </Link>
          <h1 className="min-w-0">{title}</h1>
          <SaveIndicator status={status} />
          <div className="ml-auto flex items-center gap-2 pl-2">
            <div className="hidden lg:block">{controls("right")}</div>
            <Button
              size="sm"
              pending={preparing}
              onClick={downloadPdf}
              icon={<Download className="size-4" aria-hidden="true" />}
            >
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">Download PDF</span>
            </Button>
          </div>
        </div>
        <div className="flex border-t border-line lg:hidden">{tabs}</div>
      </header>

      <SaveProblem engine={engine} status={status} hasLocalCopy={hasLocalCopy} what={what} />

      <main className="min-h-0 flex-1 lg:grid lg:grid-cols-[minmax(26rem,5fr)_minmax(0,6fr)]">
        <div
          className={cn(
            "h-full overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-6 lg:block",
            tab !== "edit" && "hidden",
          )}
        >
          {form}
        </div>
        <div
          className={cn(
            "h-full overflow-y-auto overscroll-contain bg-desk px-3 py-4 sm:px-8 sm:py-8 lg:block",
            tab !== "preview" && "hidden",
          )}
          // The preview holds no focusable content of its own, so without this
          // the scroll area is unreachable by keyboard (WCAG 2.1.1).
          tabIndex={0}
          role="region"
          aria-label="Live preview"
        >
          <div className="mb-4 lg:hidden">{controls("left")}</div>
          {(isWide || tab === "preview") && preview}
        </div>
      </main>

      <Dialog open={leaving} onClose={() => setLeaving(false)} title="Leave without saving?">
        <p className="leading-relaxed text-muted">
          Your latest changes could not be saved.{" "}
          {hasLocalCopy
            ? `They are kept in this browser and come back when you open this ${what} here again.`
            : "If you leave now, they are lost."}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => router.push(backHref)}>
            Leave
          </Button>
          <Button onClick={() => setLeaving(false)}>Stay here</Button>
        </div>
      </Dialog>
      <Toaster />
    </div>
  );
}
