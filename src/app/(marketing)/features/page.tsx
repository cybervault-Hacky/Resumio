import type { Metadata } from "next";
import { FinalCta } from "@/components/marketing/final-cta";
import { PageIntro } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "Features",
  description:
    "An editor with a live A4 preview, AI help with wording, clean PDF downloads, an ATS check and cover letters.",
  alternates: { canonical: "/features" },
};

interface Feature {
  title: string;
  plan?: string;
  text: string;
  points: string[];
}

const FEATURES: Feature[] = [
  {
    title: "An editor that shows the finished page",
    text: "Forms on one side, the A4 page on the other. On a phone, editing and preview are two tabs.",
    points: [
      "Ten section types, including projects, certifications, languages, awards and your own",
      "Rename, hide and reorder sections and entries",
      "Three spacing settings to fit a page or fill it",
      "Saved automatically, with a clear message if something could not be saved",
    ],
  },
  {
    title: "AI help with the wording",
    text: "Write rough notes and get clear sentences back. It works from your details only, and asks when something is missing.",
    points: [
      "Professional summaries based on your resume",
      "Bullet points for jobs and projects, and achievement statements with your own figures",
      "Skill suggestions you confirm one by one",
      "Rewriting of text you already have, on Pro and Lifetime",
    ],
  },
  {
    title: "A PDF that behaves like a document",
    text: "The download is drawn from the same layout as the preview, not captured from the screen.",
    points: [
      "A4 pages with selectable, searchable text and working links",
      "Clean page breaks for resumes of any length",
      "Tagged headings and lists for screen readers and parsers",
    ],
  },
  {
    title: "ATS checker",
    plan: "Pro and Lifetime",
    text: "Compare your resume with a job description before you apply. The score is an estimate, and no tool can promise how an employer's system will treat your application.",
    points: [
      "Keywords from the job description that your resume covers or misses",
      "Missing sections, contact details and dates",
      "Formatting problems that can confuse a parser",
      "Specific suggestions, in order of impact",
    ],
  },
  {
    title: "Cover letters",
    plan: "Pro and Lifetime",
    text: "Pick the job, choose the experience that matters for it, and start from a draft instead of an empty page.",
    points: [
      "Drafted from your resume and the job description",
      "Fully editable, with the same letterhead as your resume",
      "Saved to your account and downloadable as a PDF",
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <PageIntro title="From rough notes to a resume you can send">
        What Resumio does, and what is included in each plan.
      </PageIntro>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        {FEATURES.map((feature) => (
          <section
            key={feature.title}
            className="grid gap-6 border-t border-line py-10 sm:py-14 lg:grid-cols-2 lg:gap-16"
          >
            <div>
              <h2 className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">{feature.title}</h2>
              {feature.plan && <p className="mt-2 text-sm font-medium text-primary">{feature.plan}</p>}
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">{feature.text}</p>
            </div>
            <ul className="flex flex-col divide-y divide-line lg:pt-1">
              {feature.points.map((point) => (
                <li key={point} className="py-3.5 leading-relaxed first:pt-0 last:pb-0">
                  {point}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <FinalCta />
    </>
  );
}
