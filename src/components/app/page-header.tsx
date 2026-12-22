import type { ReactNode } from "react";

export function PageHeader({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-[-0.025em] break-words sm:text-[1.75rem]">{title}</h1>
        {children && <p className="mt-1.5 max-w-2xl leading-relaxed text-muted">{children}</p>}
      </div>
      {action}
    </div>
  );
}
