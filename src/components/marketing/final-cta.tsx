import { ButtonLink } from "@/components/ui/button";
import { CREATE_RESUME_HREF } from "./links";

export function FinalCta() {
  return (
    <section className="bg-primary text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-16 sm:px-6 sm:py-20 md:flex-row md:items-center md:justify-between">
        <h2 className="max-w-xl text-3xl leading-[1.12] font-bold tracking-[-0.025em] sm:text-4xl">
          Get your first draft on the page today
        </h2>
        <ButtonLink
          href={CREATE_RESUME_HREF}
          size="lg"
          className="bg-white !text-primary hover:bg-primary-soft focus-visible:outline-white"
        >
          Create Resume
        </ButtonLink>
      </div>
    </section>
  );
}
