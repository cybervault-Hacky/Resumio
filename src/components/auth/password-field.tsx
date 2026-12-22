"use client";

import { useState, type ReactNode } from "react";
import { TextField } from "@/components/ui/field";

interface PasswordFieldProps {
  label: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
  error?: string | null;
  extra?: ReactNode;
}

export function PasswordField({ label, name, autoComplete, hint, error, extra }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      label={label}
      name={name}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      minLength={autoComplete === "new-password" ? 8 : undefined}
      maxLength={128}
      required
      hint={hint}
      error={error}
      action={
        <span className="flex items-center gap-4 text-sm">
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-pressed={visible}
            aria-label={visible ? "Hide password" : "Show password"}
            className="rounded text-muted hover:text-ink"
          >
            {visible ? "Hide" : "Show"}
          </button>
          {extra}
        </span>
      }
    />
  );
}
