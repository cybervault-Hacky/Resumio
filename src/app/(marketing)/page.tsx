import type { Metadata } from "next";
import { AiShowcase } from "@/components/marketing/ai-showcase";
import { Faq, type FaqItem } from "@/components/marketing/faq";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { PreviewShowcase } from "@/components/marketing/preview-showcase";
import { PricingPlans } from "@/components/marketing/pricing-plans";
import { Section, SectionHeading } from "@/components/marketing/section";
import { TemplateShowcase } from "@/components/marketing/template-showcase";
import { PLANS } from "@/config/plans";

export const metadata: Metadata = {
  title: { absolute: "Resumio: Build a better resume with AI" },
  alternates: { canonical: "/" },
};

const STEPS = [
  {
    title: "Add your details",
    text: "Fill in short forms for your experience, education, skills and projects. Skip what you do not need.",
  },
  {
    title: "Improve the wording",
    text: "Ask AI for a summary or bullet points based on your notes. Keep, edit or ignore what it suggests.",
  },
  {
    title: "Download the PDF",
    text: "Pick a template, check the A4 preview, and download a PDF with real, selectable text.",
  },
];

const FEATURES = [
  {
    title: "Saves as you work",
    text: "Changes are saved a moment after you stop typing. If you lose your connection, they are kept on your device until it is back.",
  },
  {
    title: "Pages that break cleanly",
    text: "Long resumes flow onto a second page with no cut lines and no heading left alone at the bottom.",
  },
  {
    title: "ATS check",
    text: "Paste a job description to see which of its keywords your resume covers and which are missing. Included in Pro.",
  },
  {
    title: "Cover letters",
    text: "Write a letter for a specific job from the experience you choose, with a matching letterhead. Included in Pro.",
  },
  {
    title: "Sections in your order",
    text: "Move, rename or hide any section, and add your own for publications, volunteering or anything else.",
  },
  {
    title: "Works on your phone",
    text: "Edit and preview in separate tabs on a small screen, and pick up on your laptop later.",
  },
];

const QUESTIONS: FaqItem[] = [
  {
    question: "Do I need my own AI key or subscription?",
    answer:
      "No. AI is part of Resumio and you never have to connect anything. Each plan has a monthly allowance, shown on your dashboard.",
  },
  {
    question: "Will the AI make things up about me?",
    answer:
      "It is instructed to use only the details you give, and suggestions with figures, qualifications or names that are not in your text are removed before you see them. No automatic check is perfect, so read each suggestion before you add it.",
  },
  {
    question: "Will my resume get through applicant tracking systems?",
    answer:
      "The templates use one reading order, standard headings and real text, which is what these systems need. Every employer sets up its system differently, so nobody can promise a result.",
  },
  {
    question: "What do I get for free?",
    answer: `One saved resume, two templates, the full editor, PDF downloads and ${PLANS.free.limits.aiRequestsPerMonth} AI requests a month. There is no watermark.`,
  },
  {
    question: "Who can see my resume?",
    answer:
      "Only you. It is stored in your account and is not published anywhere. When you use an AI feature, the text it needs is sent to Google Gemini to write the suggestion. The Privacy Policy explains this in detail.",
  },
  {
    question: "Can I delete everything?",
    answer:
      "Yes. You can delete a single resume or your whole account from the settings page. Deleting your account removes your resumes, cover letters and profile straight away.",
  },
];

export default function HomePage() {
  return (
    <>
      <Hero />
      <PreviewShowcase />

      <Section>
        <SectionHeading title="How it works" />
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10 parallax-steps">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t-2 border-ink pt-5">
              <span className="text-sm font-semibold text-muted">Step {i + 1}</span>
              <h3 className="mt-1 text-xl font-semibold tracking-[-0.015em]">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section className="pt-0 sm:pt-0">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          <SectionHeading title="Made for real applications" />
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div key={feature.title}>
                <dt className="font-semibold">{feature.title}</dt>
                <dd className="mt-1.5 leading-relaxed text-muted">{feature.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <div className="border-y border-line bg-surface">
        <Section>
          <SectionHeading title="Three templates, one set of details" className="mb-10">
            Switch whenever you like. Your content stays exactly as you wrote it.
          </SectionHeading>
          <TemplateShowcase />
        </Section>
      </div>

      <Section>
        <AiShowcase />
      </Section>

      <Section id="pricing" className="pt-0 sm:pt-0">
        <SectionHeading title="Start free, upgrade if you need more" className="mb-10" />
        <PricingPlans />
      </Section>

      <Section className="pt-0 sm:pt-0">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          <SectionHeading title="Questions and answers" />
          <Faq items={QUESTIONS} />
        </div>
      </Section>

      <FinalCta />
    </>
  );
}
