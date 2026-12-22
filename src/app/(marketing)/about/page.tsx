import type { Metadata } from "next";
import Link from "next/link";
import { FinalCta } from "@/components/marketing/final-cta";
import { ScrollRevealText } from "@/components/marketing/scroll-reveal-text";
import { PageIntro } from "@/components/marketing/section";

export const metadata: Metadata = {
  title: "About",
  description: "What Resumio is for, and the principles behind how it works.",
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  {
    title: "Your facts, better worded",
    text: "A resume has to be true to be useful. The AI in Resumio rephrases and organises what you tell it. It is not there to make you sound like someone else, and it asks for a detail instead of guessing one.",
  },
  {
    title: "Pages a recruiter can read quickly",
    text: "We keep the templates plain on purpose: one reading order, clear headings, no charts for skills and no photo box. That works for the person scanning the page and for the software that reads it first.",
  },
  {
    title: "Honest numbers",
    text: "The ATS checker gives an estimate and says so. Limits are shown before you reach them. If something fails, you see that it failed.",
  },
  {
    title: "Your data stays yours",
    text: "Your resumes are private to your account. You can download them as PDFs and delete them, or your whole account, at any time.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro title="Good work is hard to describe. We help with that part.">
        Resumio is a resume builder for students, new graduates, people changing jobs and freelancers. It is
        made for anyone who knows what they did and struggles to put it into a few clear lines.
      </PageIntro>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <dl className="grid gap-x-16 gap-y-10 md:grid-cols-2">
          {PRINCIPLES.map((principle) => (
            <div key={principle.title} className="border-t border-line pt-6">
              <dt className="text-xl font-semibold tracking-[-0.015em]">{principle.title}</dt>
              <dd className="mt-2 leading-relaxed text-muted">
                <ScrollRevealText text={principle.text} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-14 text-lg">
          Have a question or an idea?{" "}
          <Link href="/contact" className="font-medium text-primary underline underline-offset-4">
            Write to us
          </Link>
          .
        </p>
      </div>
      <FinalCta />
    </>
  );
}
