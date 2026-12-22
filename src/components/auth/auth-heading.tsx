import type { ReactNode } from "react";

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-[-0.02em]">{title}</h1>
      {children && <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{children}</p>}
    </div>
  );
}
