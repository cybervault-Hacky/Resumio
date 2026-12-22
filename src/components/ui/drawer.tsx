"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { IconButton } from "./button";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  label: string;
  header: ReactNode;
  children: ReactNode;
  /** Id of the panel, so a trigger button can point at it with aria-controls. */
  id?: string;
}

/**
 * Side panel for navigation on small screens. It stays mounted and slides
 * in and out with CSS, so the close animation has something to come back
 * from; while it is closed the wrapper is inert, which keeps it out of the
 * tab order and out of screen readers. Open, it behaves like a modal
 * dialog: background scrolling stops, Tab cycles inside the panel, Escape
 * closes it, and focus returns to whatever opened it. It also closes
 * itself when the page changes.
 */
export function Drawer({ open, onClose, label, header, children, id }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const lastPath = useRef(pathname);

  // Navigation from inside the menu closes it.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    onClose();
  }, [pathname, onClose]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel?.focus();

    const overflow = document.body.style.overflow;
    const padding = document.body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    // Stops the page from shifting sideways when the scrollbar disappears.
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      // The rest of the page is not inert, so Tab has to be kept inside.
      const items = Array.from(panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"));
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      const inside = active instanceof Node && panel.contains(active);
      if (event.shiftKey) {
        if (!inside || active === first || active === panel) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = padding;
      returnFocus.current?.focus();
      returnFocus.current = null;
    };
  }, [open, onClose]);

  return (
    <div inert={!open} className={cn("fixed inset-0 z-50 overflow-hidden", !open && "pointer-events-none")}>
      {/* Overlay: fades with the panel and closes the menu on a click. */}
      <div
        aria-hidden="true"
        onMouseDown={onClose}
        className={cn(
          "absolute inset-0 bg-ink/45 transition-opacity duration-300 ease-out",
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn(
          "absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col overflow-y-auto bg-surface p-4 text-ink",
          "transition-transform duration-[450ms] ease-[cubic-bezier(0.32,0.72,0.28,1)]",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          {header}
          <IconButton label="Close menu" onClick={onClose}>
            <X className="size-5" aria-hidden="true" />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}
