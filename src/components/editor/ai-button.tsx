"use client";

import { createContext, useContext, type ReactNode } from "react";
import { Sparkles } from "lucide-react";

export interface AiTarget {
  kind: "summary" | "experience" | "projects" | "skills";
  sectionId: string;
  itemId?: string;
}

/** Opens the AI dialog for one part of the resume. */
export const OpenAiContext = createContext<(target: AiTarget) => void>(() => {});

export function AiButton({ target, children }: { target: AiTarget; children: ReactNode }) {
  const open = useContext(OpenAiContext);
  return (
    <button
      type="button"
      onClick={() => open(target)}
      className="-my-1.5 -mr-2 inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-primary hover:bg-primary/8"
    >
      <Sparkles className="size-4" aria-hidden="true" />
      {children}
    </button>
  );
}
