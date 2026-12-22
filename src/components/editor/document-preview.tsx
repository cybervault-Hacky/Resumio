"use client";

import { memo } from "react";
import { MissingCharacters } from "@/components/resume/missing-characters";
import { PageSvg } from "@/components/resume/page-svg";
import type { Layout } from "@/lib/resume/layout";

/** The finished pages, one below the other, as they will be in the PDF. */
export const DocumentPreview = memo(function DocumentPreview({ layout }: { layout: Layout }) {
  const { pages, missingCharacters } = layout;
  return (
    <div className="mx-auto flex w-full max-w-[52rem] flex-col gap-4 sm:gap-6">
      <MissingCharacters characters={missingCharacters} />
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
