"use client";

import { MotionConfig, motion, useInView, type Variants } from "framer-motion";
import { Fragment, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Text reveals adapted from the framer-motion animation in
 * olivierlarose/awwwards-landing-page (Description component): every word
 * sits in an overflow-hidden mask and slides up with a 0.01s-per-word
 * stagger when the block enters the viewport, while the supporting
 * paragraph fades in beside it. The timing values are the original's. The
 * source repository carries no license, so this is an original
 * TypeScript/Tailwind adaptation of its logic rather than a copy of its
 * code or stylesheet. MotionConfig(reducedMotion="user") keeps the DOM the
 * same for everyone and drops the movement for reduced-motion users.
 */

/** Slides a word up from below its mask; the `custom` index staggers words. */
const slideUp: Variants = {
  initial: { y: "100%" },
  open: (i: number) => ({ y: "0%", transition: { duration: 0.5, delay: 0.01 * i } }),
};

/** Fades the supporting paragraph in over half a second. */
const opacity: Variants = {
  initial: { opacity: 0 },
  open: { opacity: 1, transition: { duration: 0.5 } },
};

interface WordRevealProps {
  /** One string per visual line; the word stagger continues across lines. */
  lines: string[];
  className?: string;
}

/**
 * Reveals its text word by word. Renders spans only, so it can sit inside
 * any heading element, and the wording stays readable to assistive tech
 * throughout.
 */
export function WordReveal({ lines, className }: WordRevealProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });

  let wordIndex = 0;
  return (
    <MotionConfig reducedMotion="user">
      <span ref={ref} className={cn("block", className)}>
        {lines.map((line, lineIndex) => (
          <span key={lineIndex} className="block">
            {lineIndex > 0 && " "}
            {line.split(" ").map((word, i) => (
              <Fragment key={`${lineIndex}-${i}`}>
                {i > 0 && " "}
                <span
                  // The mask clips the word while it slides. Its padding and
                  // matching negative margin keep descenders visible at rest
                  // without changing the line box. Real spaces sit between
                  // the masks so the text stays readable to assistive tech.
                  className="reveal-mask inline-flex overflow-hidden pt-[0.06em] -mt-[0.06em] pb-[0.12em] -mb-[0.12em] align-bottom"
                >
                  <motion.span
                    variants={slideUp}
                    custom={wordIndex++}
                    initial="initial"
                    animate={inView ? "open" : "closed"}
                  >
                    {word}
                  </motion.span>
                </span>
              </Fragment>
            ))}
          </span>
        ))}
      </span>
    </MotionConfig>
  );
}

interface FadeRevealProps {
  children: ReactNode;
  className?: string;
}

/** Fades a supporting paragraph in when it enters the viewport, once. */
export function FadeReveal({ children, className }: FadeRevealProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  return (
    <MotionConfig reducedMotion="user">
      <motion.p
        ref={ref}
        className={cn("reveal-fade", className)}
        variants={opacity}
        initial="initial"
        animate={inView ? "open" : "closed"}
      >
        {children}
      </motion.p>
    </MotionConfig>
  );
}
