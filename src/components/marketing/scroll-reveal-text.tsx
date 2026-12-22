import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/** Percent of the paragraph's view timeline where the first word starts. */
export const REVEAL_START = 6;
/** Percent of the timeline each word takes to reach full opacity. */
export const REVEAL_DURATION = 22;
/** Percent of the timeline shared by the whole stagger. The last word always
 * starts at REVEAL_START + REVEAL_SPREAD, whatever the paragraph's length. */
export const REVEAL_SPREAD = 44;

export interface RevealWord {
  word: string;
  /** Timeline position where this word begins to brighten, e.g. "12.4%". */
  start: string;
}

/**
 * Splits a paragraph into words and works out when each one brightens: the
 * first at REVEAL_START, the last at REVEAL_START + REVEAL_SPREAD, evenly
 * spaced, so short and long paragraphs finish at the same moment. Exported
 * for the unit tests.
 */
export function revealWords(text: string): RevealWord[] {
  const words = text.split(" ");
  const step = REVEAL_SPREAD / Math.max(words.length - 1, 1);
  return words.map((word, index) => ({ word, start: `${REVEAL_START + index * step}%` }));
}

interface ScrollRevealTextProps {
  text: string;
  className?: string;
}

/**
 * A paragraph whose words brighten one after another as it scrolls up the
 * page. Each word's start comes from an inline `--reveal-start` custom
 * property; the interpolation itself is a CSS `view()` scroll timeline
 * defined in globals.css, so there is no JavaScript at all — no scroll
 * listener, no client component and nothing to hydrate. The words ship in
 * the DOM as plain text for readers and search engines, and browsers
 * without scroll-driven animations, or visitors who prefer reduced motion,
 * simply see the paragraph fully visible.
 */
export function ScrollRevealText({ text, className }: ScrollRevealTextProps) {
  const words = revealWords(text);

  return (
    <p className={cn("scroll-reveal", className)}>
      {words.map(({ word, start }, index) => (
        <span
          key={index}
          className="scroll-reveal-word"
          style={{ "--reveal-start": start } as CSSProperties}
        >
          {word}
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
