import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";

const TONES = {
  info: { icon: Info, className: "bg-primary-soft text-ink", iconClass: "text-primary" },
  success: { icon: CircleCheck, className: "bg-success-soft text-ink", iconClass: "text-success-ink" },
  warning: { icon: TriangleAlert, className: "bg-warning-soft text-ink", iconClass: "text-warning-ink" },
  danger: { icon: CircleAlert, className: "bg-danger-soft text-ink", iconClass: "text-danger" },
};

interface NoticeProps {
  tone?: keyof typeof TONES;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function Notice({ tone = "info", children, action, className }: NoticeProps) {
  const { icon: Icon, className: toneClass, iconClass } = TONES[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg px-3.5 py-3 text-sm leading-relaxed",
        toneClass,
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 basis-60 items-start gap-2.5">
        <Icon className={cn("mt-0.5 size-4.5 shrink-0", iconClass)} aria-hidden="true" />
        <div className="min-w-0">{children}</div>
      </div>
      {action}
    </div>
  );
}
