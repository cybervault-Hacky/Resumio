import { useState, type ReactNode, type Ref } from "react";
import { Check, ChevronDown, Minus, TriangleAlert } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import type { AtsKeyword, AtsReport, AtsSection, CheckGroup } from "@/lib/ats/types";
import { cn } from "@/lib/cn";

const GROUPS: Record<CheckGroup, string> = {
  keywords: "Keywords",
  completeness: "Completeness",
  formatting: "Formatting",
};

const FIRST_TIPS = 5;

function Part({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border-t border-line p-5 sm:p-6", className)}>
      <h3 className="mb-4 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="text-muted tabular-nums">{value}%</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-desk"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Keywords({ title, note, list }: { title: string; note?: string; list: AtsKeyword[] }) {
  if (list.length === 0) return null;
  return (
    <div>
      <h4 className="text-sm font-medium">
        {title} <span className="font-normal text-muted">({list.length})</span>
      </h4>
      {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {list.map(({ term, count }) => (
          <li key={term} className="max-w-full rounded-md bg-desk px-2.5 py-1 text-sm break-words">
            {term}
            {count > 1 && (
              <span className="text-muted">
                {" "}
                <span aria-hidden="true">×{count}</span>
                <span className="sr-only">, mentioned {count} times</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const SECTION_TEXT: Record<AtsSection["status"], string> = {
  found: "Found",
  renamed: "Unusual heading",
  empty: "Empty",
  hidden: "Hidden, not in the PDF",
  missing: "Not in this resume",
};

function Sections({ sections }: { sections: AtsSection[] }) {
  return (
    <ul className="grid gap-x-10 sm:grid-cols-2">
      {sections.map(({ name, heading, status }, i) => (
        <li key={i} className="flex items-start gap-2.5 py-1.5 text-[0.9375rem]">
          {status === "found" ? (
            <Check className="mt-0.5 size-4.5 shrink-0 text-success-ink" aria-hidden="true" />
          ) : status === "hidden" ? (
            <Minus className="mt-0.5 size-4.5 shrink-0 text-muted" aria-hidden="true" />
          ) : (
            <TriangleAlert className="mt-0.5 size-4.5 shrink-0 text-warning-ink" aria-hidden="true" />
          )}
          <span className="min-w-0 break-words">
            {name}
            <span className={cn("text-sm text-muted", status === "found" && "sr-only")}>
              {" "}
              {SECTION_TEXT[status]}
              {status === "renamed" && heading && `: ${heading}`}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

interface AtsResultsProps {
  report: AtsReport;
  id: string;
  title: string;
  headingRef: Ref<HTMLHeadingElement>;
}

export function AtsResults({ report, id, title, headingRef }: AtsResultsProps) {
  const [showsAll, setShowsAll] = useState(false);
  const { score, parts, keywords, sections, checks, pages, words } = report;
  const tips = checks.filter((check) => check.advice !== null);
  const passed = checks.filter((check) => check.advice === null);

  return (
    <section className="mt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="min-w-0 scroll-mt-20 text-lg font-semibold break-words outline-none"
        >
          Result for {title}
        </h2>
        <ButtonLink href={`/editor/${id}`} variant="secondary" size="sm">
          Open in editor
        </ButtonLink>
      </div>

      <div className="rounded-xl border border-line bg-surface">
        <div className="grid gap-6 p-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-10 sm:p-6">
          <div>
            <p className="text-sm text-muted">Estimated score</p>
            <p className="mt-1 text-5xl font-semibold tracking-[-0.04em] tabular-nums">
              {score}
              <span className="ml-1 text-lg font-normal tracking-normal text-muted">/ 100</span>
            </p>
            <p className="mt-2 text-sm text-muted">
              {pages} {pages === 1 ? "page" : "pages"}, {words.toLocaleString("en-IN")} words
            </p>
          </div>
          <div className="flex flex-col gap-4">
            {(["keywords", "completeness", "formatting"] as const).map((group) => {
              const value = parts[group];
              return value === null ? null : <Meter key={group} label={GROUPS[group]} value={value} />;
            })}
          </div>
          <p className="text-sm leading-relaxed text-muted sm:col-span-2">
            This is our own estimate, not a result from an employer. Every system works differently and none
            publishes how it ranks people. A high score does not guarantee an interview, and a low one does
            not rule it out.
          </p>
        </div>

        <Part title={tips.length === 0 ? "Nothing to improve" : "What to improve, biggest effect first"}>
          {tips.length === 0 ? (
            <p className="text-muted">Every check passed.</p>
          ) : (
            <>
              <ol className="-my-3.5 divide-y divide-line">
                {(showsAll ? tips : tips.slice(0, FIRST_TIPS)).map(({ label, group, advice, points }) => (
                  <li key={label} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {label} <span className="text-sm font-normal text-muted">{GROUPS[group]}</span>
                      </p>
                      <p className="mt-0.5 text-[0.9375rem] leading-relaxed break-words text-muted">
                        {advice}
                      </p>
                    </div>
                    <p className="text-sm whitespace-nowrap text-muted tabular-nums">
                      {points < 1 ? "under 1 point" : `up to +${Math.round(points)} points`}
                    </p>
                  </li>
                ))}
              </ol>
              {tips.length > FIRST_TIPS && !showsAll && (
                <Button variant="secondary" size="sm" className="mt-6" onClick={() => setShowsAll(true)}>
                  Show {tips.length - FIRST_TIPS} more
                </Button>
              )}
            </>
          )}
        </Part>

        <Part title="Keywords from the job description">
          {keywords ? (
            <div className="flex flex-col gap-6">
              <Keywords
                title="Missing"
                note="Picked out automatically, so some may not matter. Add only what is true for you."
                list={keywords.missing}
              />
              <Keywords
                title="In other words"
                note="Your resume says this differently. The wording of the job description is easier to match."
                list={keywords.similar}
              />
              <Keywords title="In your resume" list={keywords.found} />
              {keywords.missing.length + keywords.similar.length === 0 && (
                <p className="text-sm text-muted">Your resume mentions all of them.</p>
              )}
            </div>
          ) : (
            <p className="leading-relaxed text-muted">
              No keywords were compared. Paste a job description that names skills, tools or qualifications.
            </p>
          )}
        </Part>

        <Part title="Sections">
          <Sections sections={sections} />
        </Part>

        {passed.length > 0 && (
          <details className="group border-t border-line">
            <summary className="flex min-h-14 list-none items-center justify-between gap-4 px-5 font-semibold sm:px-6 [&::-webkit-details-marker]:hidden">
              {passed.length === 1 ? "1 check passed" : `${passed.length} checks passed`}
              <ChevronDown
                className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul className="grid gap-x-10 px-5 pb-5 text-[0.9375rem] sm:grid-cols-2 sm:px-6 sm:pb-6">
              {passed.map(({ label }) => (
                <li key={label} className="flex items-start gap-2.5 py-1.5">
                  <Check className="mt-0.5 size-4.5 shrink-0 text-success-ink" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}
