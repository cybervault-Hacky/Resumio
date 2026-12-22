"use client";

import { useState } from "react";

interface TitleInputProps {
  label: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
}

/** A name that can be edited in place. It is never saved while it is empty. */
export function TitleInput({ label, value, maxLength, onChange }: TitleInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      value={draft ?? value}
      maxLength={maxLength}
      autoComplete="off"
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        if (next.trim()) onChange(next);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
      className="field-sizing-content h-10 max-w-full min-w-24 truncate rounded-lg border border-transparent bg-transparent px-2 text-base font-semibold hover:border-field focus:border-primary focus:bg-surface focus:outline-2 focus:outline-offset-0 focus:outline-primary/25"
    />
  );
}
