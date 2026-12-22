"use client";

import type { MouseEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowDown, ArrowUp } from "lucide-react";
import { IconButton } from "@/components/ui/button";

interface ReorderProps {
  name: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (by: -1 | 1) => void;
}

/** Up and down buttons. They work the same with a mouse, a finger and a keyboard. */
export function Reorder({ name, isFirst, isLast, onMove }: ReorderProps) {
  function move(event: MouseEvent<HTMLButtonElement>, by: -1 | 1) {
    const button = event.currentTarget;
    flushSync(() => onMove(by));
    // Moving the element drops its focus, which would send keyboard users back to the top.
    const target = button.disabled
      ? button.parentElement?.querySelector<HTMLButtonElement>("button[data-move]:not(:disabled)")
      : button;
    target?.focus();
    target?.scrollIntoView({ block: "nearest" });
  }
  return (
    <>
      <IconButton data-move label={`Move ${name} up`} disabled={isFirst} onClick={(event) => move(event, -1)}>
        <ArrowUp className="size-4.5" aria-hidden="true" />
      </IconButton>
      <IconButton data-move label={`Move ${name} down`} disabled={isLast} onClick={(event) => move(event, 1)}>
        <ArrowDown className="size-4.5" aria-hidden="true" />
      </IconButton>
    </>
  );
}
