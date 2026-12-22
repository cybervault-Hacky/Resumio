import Link from "next/link";
import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-6", className)} aria-hidden="true">
      <rect x="3" y="1" width="18" height="22" rx="4" fill="#3157d5" />
      <path d="M7.5 7.25h6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M7.5 12.5h9M7.5 16.75h6"
        stroke="#fff"
        strokeWidth="1.75"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-md text-lg font-bold tracking-[-0.02em]",
        className,
      )}
    >
      <LogoMark />
      Resumio
    </Link>
  );
}
