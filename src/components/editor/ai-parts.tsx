"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import type { AiSettings } from "@/lib/ai/tasks";
import { cn } from "@/lib/cn";

const linkClass = "font-medium underline underline-offset-2";

/** Says why AI cannot be used right now, or returns null when it can. */
export function aiBlocker(settings: AiSettings): ReactNode {
  if (settings.availability === "region") {
    return "AI suggestions are not offered in your country yet. Everything else works.";
  }
  if (settings.availability === "unavailable") {
    return "AI suggestions are not available right now. You can write, save and download without them.";
  }
  if (settings.remaining === 0) {
    return (
      <>
        You have used all {settings.limit} AI requests for this month. They start again on {settings.resetsOn}
        .
        {settings.isFree && (
          <>
            {" "}
            <Link href="/dashboard/billing" className={linkClass}>
              See upgrades
            </Link>
          </>
        )}
      </>
    );
  }
  return null;
}

export function UpgradeNotice({ children }: { children: ReactNode }) {
  return (
    <Notice>
      {children}{" "}
      <Link href="/dashboard/billing" className={linkClass}>
        See upgrades
      </Link>
    </Notice>
  );
}

/** What leaves Resumio when the button is pressed, shown where the decision is made. */
export function AiDisclosure({ settings, sent }: { settings: AiSettings; sent: string }) {
  return (
    <p className="text-sm leading-relaxed text-muted">
      Sends {sent} to Google Gemini, without your name and contact details.
      {!settings.isPaidTier &&
        " Google may review the text to improve its products, so leave out anything confidential."}{" "}
      <a href="/privacy#ai" target="_blank" className="underline underline-offset-2 hover:text-ink">
        Privacy
      </a>
    </p>
  );
}

interface ChoicesProps<T extends string> {
  legend: string;
  name: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function Choices<T extends string>({ legend, name, value, options, onChange }: ChoicesProps<T>) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="flex gap-1 rounded-lg bg-desk p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-md px-2 text-center text-sm font-medium",
              "has-focus-visible:outline-2 has-focus-visible:outline-primary",
              option.value === value ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
