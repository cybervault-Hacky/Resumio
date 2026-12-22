import Link from "next/link";
import { PageSvg } from "@/components/resume/page-svg";
import { templateName } from "@/config/templates";
import { timeAgo } from "@/lib/format-date";
import { layoutLetter } from "@/lib/resume/layout";
import type { StoredCoverLetter } from "@/lib/cover-letter/repository";
import { LetterActions } from "./letter-actions";

export function LetterCard({ letter }: { letter: StoredCoverLetter }) {
  const { document, sender } = letter;
  const { pages } = layoutLetter(document.templateId, { sender, opening: [], body: document.body });
  const title = [document.jobTitle, document.company].filter(Boolean).join(" at ") || "Untitled";
  return (
    <li className="flex flex-col rounded-xl border border-line bg-surface">
      <Link
        href={`/editor/cover-letters/${letter.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="block overflow-hidden rounded-t-xl bg-desk px-6 pt-6"
      >
        <div className="aspect-[4/3.4] overflow-hidden shadow-paper">
          <PageSvg page={pages[0]!} />
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-3 border-t border-line p-4">
        <div className="min-w-0">
          <h2 className="truncate font-semibold">
            <Link href={`/editor/cover-letters/${letter.id}`} className="hover:text-primary">
              {title}
            </Link>
          </h2>
          <p className="mt-0.5 truncate text-sm text-muted">{templateName(document.templateId)}</p>
          <p className="text-sm text-muted">
            Edited{" "}
            <time dateTime={letter.updatedAt.toISOString()} suppressHydrationWarning>
              {timeAgo(letter.updatedAt)}
            </time>
          </p>
        </div>
        <div className="mt-auto">
          <LetterActions id={letter.id} title={title} />
        </div>
      </div>
    </li>
  );
}

export function LetterGrid({ letters }: { letters: StoredCoverLetter[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {letters.map((letter) => (
        <LetterCard key={letter.id} letter={letter} />
      ))}
    </ul>
  );
}
