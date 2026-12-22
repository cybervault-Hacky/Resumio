import type { ReactNode } from "react";

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-5 rounded-xl border border-dashed border-field bg-surface p-6 sm:p-10">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1.5 max-w-xl leading-relaxed text-muted">{children}</p>
      </div>
      {action}
    </div>
  );
}
