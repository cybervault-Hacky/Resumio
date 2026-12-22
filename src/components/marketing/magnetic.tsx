"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Magnetic pointer-follow adapted from common/Magnetic in
 * olivierlarose/awwwards-landing-page: the element leans a third of the way
 * toward the cursor and springs back with an elastic ease on leave. The
 * original drives this with gsap.quickTo; the same numbers (0.35 follow
 * strength, a ~1s elastic settle) are reproduced here with framer-motion
 * springs so only one animation library ships. Touch devices and
 * reduced-motion users get the element unchanged.
 */
const FOLLOW = 0.35;
const SPRING = { stiffness: 150, damping: 12, mass: 0.7 };

interface MagneticProps {
  children: ReactNode;
  className?: string;
}

export function Magnetic({ children, className }: MagneticProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SPRING);
  const springY = useSpring(y, SPRING);

  useEffect(() => {
    const el = ref.current;
    // Hover only: touch devices never fire mousemove, and reduced-motion
    // users should not have content moving under the pointer.
    if (!el || reduced || !window.matchMedia("(hover: hover)").matches) return;
    const onMove = (event: MouseEvent) => {
      const { clientX, clientY } = event;
      const { height, width, left, top } = el.getBoundingClientRect();
      x.set((clientX - (left + width / 2)) * FOLLOW);
      y.set((clientY - (top + height / 2)) * FOLLOW);
    };
    const onLeave = () => {
      x.set(0);
      y.set(0);
    };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [reduced, x, y]);

  // The springs always render (identical HTML for the server and client);
  // when motion is reduced the effect simply never moves them off zero.
  return (
    <motion.div ref={ref} style={{ x: springX, y: springY }} className={cn("inline-flex", className)}>
      {children}
    </motion.div>
  );
}
