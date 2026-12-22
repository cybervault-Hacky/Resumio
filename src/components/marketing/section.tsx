import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { FadeReveal, WordReveal } from "./reveal";

export function Section({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24", className)}>
      {children}
    </section>
  );
}

export function SectionHeading({
  title,
  children,
  className,
}: {
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <h2 className="text-3xl leading-[1.15] font-bold tracking-[-0.025em] sm:text-4xl">
        <WordReveal lines={[title]} />
      </h2>
      {children && <FadeReveal className="mt-4 text-lg leading-relaxed text-muted">{children}</FadeReveal>}
    </div>
  );
}

/** Title block at the top of the inner public pages. */
export function PageIntro({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
      <h1 className="max-w-3xl text-4xl leading-[1.08] font-bold tracking-[-0.03em] sm:text-5xl">
        <WordReveal lines={[title]} />
      </h1>
      {children && (
        <FadeReveal className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{children}</FadeReveal>
      )}
    </div>
  );
}
