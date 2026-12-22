"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A magnetic call-to-action written for Resumio from scratch.
 *
 * While the pointer is close to the button — even before it arrives, within
 * `FIELD` pixels of the edge — the shell leans toward it. The label inside
 * leans a little less, so the two layers slide a couple of pixels against
 * each other and the button reads as an object with depth. When the pointer
 * drifts away, both layers ease back with a soft overshoot, like a spring
 * letting go. The movement is plain CSS transforms updated from pointer
 * position; no animation library is involved.
 *
 * The effect arms only on hover-capable devices with a fine pointer, and
 * never for people who prefer reduced motion — everyone else gets a normal,
 * static button that behaves exactly as it always did.
 */

/** How far outside the button the pull starts, in pixels. */
const FIELD = 48;

/** Shell lean: fraction of the pointer's distance from the centre, capped in px. */
const SHELL_PULL = 0.14;
const SHELL_MAX = 8;

/** The label trails the shell; the difference between them is the depth. */
const LABEL_PULL = 0.09;
const LABEL_MAX = 5;

/** Tracking keeps up quickly, release settles back slowly and softly. */
const TRACKING_EASE = "transform 260ms cubic-bezier(0.32, 0.72, 0.28, 1)";
const RELEASE_EASE = "transform 700ms cubic-bezier(0.34, 1.4, 0.5, 1)";

interface Point {
  x: number;
  y: number;
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Offset that leans toward `pointer` from the centre of `rect`: zero when the
 * pointer is further than `field` pixels from the box, otherwise the pointer's
 * offset from the centre scaled by `pull` and never longer than `max`.
 * Exported for the unit tests.
 */
export function magnetPull(pointer: Point, rect: Box, pull: number, max: number, field: number): Point {
  const near =
    pointer.x >= rect.left - field &&
    pointer.x <= rect.left + rect.width + field &&
    pointer.y >= rect.top - field &&
    pointer.y <= rect.top + rect.height + field;
  if (!near) return { x: 0, y: 0 };

  const x = (pointer.x - (rect.left + rect.width / 2)) * pull;
  const y = (pointer.y - (rect.top + rect.height / 2)) * pull;
  const length = Math.hypot(x, y);
  if (length <= max) return { x, y };
  return { x: (x / length) * max, y: (y / length) * max };
}

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
}

export function MagneticButton({ children, className }: MagneticButtonProps) {
  const shellRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const shell = shellRef.current;
    const label = labelRef.current;
    if (!shell || !label) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let detach: (() => void) | undefined;

    const attach = () => {
      detach?.();
      detach = undefined;
      // Touch devices never aim a pointer, and reduced-motion users should
      // not have content moving under it.
      if (!finePointer.matches || reduceMotion.matches) return;

      let tracking = false;
      let pointer: Point | undefined;

      const release = () => {
        pointer = undefined;
        if (!tracking) return;
        tracking = false;
        shell.style.transition = RELEASE_EASE;
        label.style.transition = RELEASE_EASE;
        shell.style.transform = "translate3d(0, 0, 0)";
        label.style.transform = "translate3d(0, 0, 0)";
      };

      const track = (x: number, y: number) => {
        pointer = { x, y };
        const rect = shell.getBoundingClientRect();
        const shellTo = magnetPull(pointer, rect, SHELL_PULL, SHELL_MAX, FIELD);
        const labelTo = magnetPull(pointer, rect, LABEL_PULL, LABEL_MAX, FIELD);
        if (shellTo.x === 0 && shellTo.y === 0) {
          release();
          return;
        }
        if (!tracking) {
          tracking = true;
          shell.style.transition = TRACKING_EASE;
          label.style.transition = TRACKING_EASE;
        }
        shell.style.transform = `translate3d(${shellTo.x}px, ${shellTo.y}px, 0)`;
        label.style.transform = `translate3d(${labelTo.x}px, ${labelTo.y}px, 0)`;
      };

      const onMove = (event: PointerEvent) => track(event.clientX, event.clientY);
      const onOut = (event: PointerEvent) => {
        // The pointer left the window entirely; there is nothing to follow.
        if (event.relatedTarget === null) release();
      };
      const onReaim = () => {
        // The page moved under a still pointer: aim again without waiting for it.
        if (pointer) track(pointer.x, pointer.y);
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerout", onOut);
      window.addEventListener("blur", release);
      window.addEventListener("scroll", onReaim, { passive: true });
      window.addEventListener("resize", onReaim);
      detach = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerout", onOut);
        window.removeEventListener("blur", release);
        window.removeEventListener("scroll", onReaim);
        window.removeEventListener("resize", onReaim);
        release();
      };
    };

    attach();
    finePointer.addEventListener("change", attach);
    reduceMotion.addEventListener("change", attach);
    return () => {
      finePointer.removeEventListener("change", attach);
      reduceMotion.removeEventListener("change", attach);
      detach?.();
      detach = undefined;
    };
  }, []);

  // Both transitions and will-change render identically on the server and the
  // client; the transforms themselves are only ever written from the pointer.
  return (
    <span
      ref={shellRef}
      className={cn("inline-flex", className)}
      style={{ transition: TRACKING_EASE, willChange: "transform" }}
    >
      <span ref={labelRef} className="flex-1" style={{ transition: TRACKING_EASE, willChange: "transform" }}>
        {children}
      </span>
    </span>
  );
}
