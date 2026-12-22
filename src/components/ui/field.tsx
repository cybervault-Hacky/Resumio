"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const CONTROL =
  "w-full rounded-lg border border-field bg-surface text-base text-ink sm:text-[0.9375rem] " +
  "placeholder:text-muted/75 transition-colors hover:border-muted " +
  "focus:border-primary focus:outline-2 focus:outline-offset-0 focus:outline-primary/25 " +
  "aria-invalid:border-danger disabled:bg-canvas disabled:text-muted";

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  /** Shown on the right of the label, for example an AI action. */
  action?: ReactNode;
  className?: string;
}

function Wrapper({
  id,
  label,
  hint,
  error,
  action,
  className,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex min-h-5 items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {action}
      </div>
      {children}
      {error ? (
        <p id={`${id}-note`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-note`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function describe(id: string, { hint, error }: FieldProps) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": hint || error ? `${id}-note` : undefined,
  } as const;
}

export function TextField({
  label,
  hint,
  error,
  action,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"input">, "className">) {
  const autoId = useId();
  const id = props.id ?? autoId;
  const field = { label, hint, error, action, className };
  return (
    <Wrapper id={id} {...field}>
      <input {...props} id={id} className={cn(CONTROL, "h-11 px-3")} {...describe(id, field)} />
    </Wrapper>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  action,
  className,
  ...props
}: FieldProps & Omit<ComponentProps<"textarea">, "className">) {
  const autoId = useId();
  const id = props.id ?? autoId;
  const field = { label, hint, error, action, className };
  return (
    <Wrapper id={id} {...field}>
      <textarea
        rows={4}
        {...props}
        id={id}
        className={cn(CONTROL, "field-sizing-content max-h-[32rem] min-h-24 px-3 py-2.5 leading-relaxed")}
        {...describe(id, field)}
      />
    </Wrapper>
  );
}

export function SelectField({
  label,
  hint,
  error,
  action,
  className,
  children,
  ...props
}: FieldProps & Omit<ComponentProps<"select">, "className">) {
  const autoId = useId();
  const id = props.id ?? autoId;
  const field = { label, hint, error, action, className };
  return (
    <Wrapper id={id} {...field}>
      <div className="relative">
        <select
          {...props}
          id={id}
          className={cn(CONTROL, "h-11 appearance-none truncate pr-9 pl-3")}
          {...describe(id, field)}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
      </div>
    </Wrapper>
  );
}

export function CheckboxField({
  label,
  className,
  ...props
}: { label: ReactNode; className?: string } & Omit<ComponentProps<"input">, "type" | "className">) {
  return (
    <label className={cn("flex min-h-6 cursor-pointer items-start gap-2.5 text-sm", className)}>
      <input
        type="checkbox"
        className="mt-0.5 size-4.5 shrink-0 cursor-pointer rounded accent-primary"
        {...props}
      />
      <span className="min-w-0">{label}</span>
    </label>
  );
}
