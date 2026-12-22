import { PageSvg } from "@/components/resume/page-svg";
import { ButtonLink } from "@/components/ui/button";
import { layoutResume, PAGE, type Page } from "@/lib/resume/layout";
import { SAMPLE_RESUME } from "@/lib/resume/sample";
import { CREATE_RESUME_HREF } from "./links";
import { Magnetic } from "./magnetic";
import { FadeReveal, WordReveal } from "./reveal";

const HIGHLIGHTED_LINE = "Rebuilt the weekly sales report";

/** Finds a printed line so the highlight sits exactly behind it. Values are in percent. */
function locate(page: Page, startsWith: string) {
  const items = page.blocks
    .map((block) => block.items)
    .find((group) => group.some((item) => item.kind === "text" && item.text.startsWith(startsWith)));
  const line = items?.find((item) => item.kind === "text" && item.text.startsWith(startsWith));
  if (line?.kind !== "text") return null;
  const height = line.style.size * 1.7;
  return {
    top: `${((line.y - line.style.size * 1.15) / PAGE.height) * 100}%`,
    left: `${((line.x - 3) / PAGE.width) * 100}%`,
    width: `${((line.width + 6) / PAGE.width) * 100}%`,
    height: `${(height / PAGE.height) * 100}%`,
  };
}

export function Hero() {
  const page = layoutResume(SAMPLE_RESUME).pages[0]!;
  const highlight = locate(page, HIGHLIGHTED_LINE);

  return (
    <section className="overflow-hidden border-b border-line">
      <div className="mx-auto grid max-w-6xl px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-12">
        <div className="pt-14 pb-12 sm:pt-20 lg:py-28">
          <h1 className="text-[2.75rem] leading-[1.02] font-bold tracking-[-0.035em] text-wrap sm:text-6xl lg:text-[3.6rem]">
            <WordReveal lines={["Build a better resume.", "Build your future."]} />
          </h1>
          <FadeReveal className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            Type rough notes about what you did. Resumio helps you word them with AI, sets them on a clean A4
            page, and gives you a PDF ready to send.
          </FadeReveal>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Magnetic className="self-start">
              <ButtonLink href={CREATE_RESUME_HREF} size="lg">
                Create Resume
              </ButtonLink>
            </Magnetic>
            <ButtonLink href="/templates" variant="secondary" size="lg">
              Explore Templates
            </ButtonLink>
          </div>
          <p className="mt-4 text-sm text-muted">Free to start. No AI key or card needed.</p>
        </div>

        <figure className="reveal-enter relative h-[34rem] sm:h-[36rem] lg:h-auto lg:min-h-[41rem]">
          <div className="absolute top-0 left-6 w-[38rem] sm:left-10 lg:top-16 lg:left-8 lg:w-[46rem]">
            <div className="shadow-paper">
              <PageSvg page={page} label="Example of a finished resume made with Resumio" />
            </div>
            {highlight && (
              <span
                className="absolute rounded-[3px] bg-primary/12 ring-1 ring-primary/35"
                style={highlight}
                aria-hidden="true"
              />
            )}
            {/* Placed as a share of the page height, so it always covers the same lines. */}
            <figcaption className="absolute top-[45.5%] -left-4 w-64 rounded-lg bg-ink p-4 text-white shadow-raised sm:-left-8 sm:w-76">
              <span className="block text-sm text-white/65">The note behind the highlighted line</span>
              <span className="mt-1.5 block text-[0.9375rem] leading-snug">
                “weekly sales report took me 9 hrs, moved it to power bi, now 40 min”
              </span>
            </figcaption>
          </div>
        </figure>
      </div>
    </section>
  );
}
