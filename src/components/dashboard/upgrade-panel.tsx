import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

interface UpgradePanelProps {
  title: string;
  children: ReactNode;
  points: string[];
}

/** Shown on the page of a paid feature instead of controls that would be refused. */
export function UpgradePanel({ title, children, points }: UpgradePanelProps) {
  return (
    <div className="rounded-xl border border-line bg-surface p-6 sm:p-10">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-xl leading-relaxed text-muted">{children}</p>
      <ul className="mt-5 flex flex-col gap-2.5">
        {points.map((point) => (
          <li key={point} className="flex gap-2.5 text-[0.9375rem]">
            <Check className="mt-0.5 size-4.5 shrink-0 text-success-ink" aria-hidden="true" />
            {point}
          </li>
        ))}
      </ul>
      <ButtonLink href="/dashboard/billing" className="mt-7">
        See upgrades
      </ButtonLink>
    </div>
  );
}
