import type { ReactNode } from "react";

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

export function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="text-4xl font-bold tracking-[-0.03em] sm:text-5xl">{title}</h1>
      <p className="mt-4 text-muted">Last updated {updated}</p>
      <div className="mt-10 grid gap-12 lg:grid-cols-[14rem_minmax(0,42rem)] lg:gap-16">
        <nav aria-label="On this page" className="text-sm lg:sticky lg:top-24 lg:self-start">
          <ul className="flex flex-col border-l border-line">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="-ml-px block border-l border-transparent py-1.5 pl-4 text-muted hover:border-primary hover:text-ink"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="leading-relaxed">
          <p className="text-lg">{intro}</p>
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="mt-10 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_li]:mt-1.5 [&_p]:mt-3 [&_strong]:font-semibold [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5"
            >
              <h2 className="text-xl font-bold tracking-[-0.015em]">{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
