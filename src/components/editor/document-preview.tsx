"use client";

import { memo } from "react";
import { PageSvg } from "@/components/resume/page-svg";
import { Notice } from "@/components/ui/notice";
import type { Layout } from "@/lib/resume/layout";

/** The finished pages, one below the other, as they will be in the PDF. */
export const DocumentPreview = memo(function DocumentPreview({ layout }: { layout: Layout }) {
  const { pages, missingCharacters } = layout;
  return (
    <div className="mx-auto flex w-full max-w-[52rem] flex-col gap-4 sm:gap-6">
      {missingCharacters.length > 0 && (
        <Notice tone="warning">
          This template cannot print {missingCharacters.length === 1 ? "this character" : "these characters"},
          so {missingCharacters.length === 1 ? "it is" : "they are"} left out:{" "}
          <span className="font-semibold">{missingCharacters.slice(0, 20).join(" ")}</span>
          {missingCharacters.length > 20 && " and others"}. Resumio prints Latin letters, not Devanagari or
          other Indian scripts.
        </Notice>
      )}
      {pages.map((page, i) => (
        <figure key={i}>
          <div className="shadow-paper">
            <PageSvg page={page} label={`Page ${i + 1} of ${pages.length}`} />
          </div>
          {pages.length > 1 && (
            <figcaption className="pt-2 text-center text-sm text-muted">
              Page {i + 1} of {pages.length}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
});
