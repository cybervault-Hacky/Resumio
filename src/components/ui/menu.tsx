"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface MenuProps {
  /** Accessible name of the button. */
  label: string;
  trigger: ReactNode;
  triggerClassName?: string;
  align?: "left" | "right";
  className?: string;
  children: (close: () => void) => ReactNode;
}

/** A button that shows a short list of actions. Closes on Escape, outside clicks and blur. */
export function Menu({ label, trigger, triggerClassName, align = "right", className, children }: MenuProps) {
  const [open, setOpen] = useState(false);
  // Set when an item pick closes the menu: the picked item unmounts with the
  // list, so focus must go back to the trigger (which a dialog opened next
  // then remembers for its own close). Outside clicks and blur clear it, so
  // they never steal focus back.
  const [restoreFocus, setRestoreFocus] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    setRestoreFocus(true);
  };

  useEffect(() => {
    // Only when focus was actually lost (the picked item unmounted with the
    // list). If the action focused something itself — the rename field's
    // autoFocus, for example — leave it alone.
    if (!open && restoreFocus && (!document.activeElement || document.activeElement === document.body)) {
      button.current?.focus();
    }
  }, [open, restoreFocus]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          setRestoreFocus(false);
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          className={cn(
            "absolute top-full z-30 mt-1 min-w-48 rounded-lg border border-line bg-surface p-1 shadow-raised",
            align === "right" ? "right-0" : "left-0",
            className,
          )}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}

export const menuItemClass =
  "flex min-h-10 w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-canvas disabled:opacity-45 disabled:pointer-events-none";
