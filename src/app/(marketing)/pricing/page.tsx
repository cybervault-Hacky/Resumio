import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import { Faq, type FaqItem } from "@/components/marketing/faq";
import { PricingPlans } from "@/components/marketing/pricing-plans";
import { PageIntro, Section, SectionHeading } from "@/components/marketing/section";
import { PLANS } from "@/config/plans";
import { TEMPLATES } from "@/config/templates";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free to start. Pro is ₹99 a month, or ₹299 once for lifetime access.",
  alternates: { canonical: "/pricing" },
};

const free = PLANS.free.limits;
const paid = PLANS.pro.limits;
const freeTemplates = TEMPLATES.filter((template) => template.tier === "free").length;

const ROWS: { label: string; free: string | boolean; paid: string | boolean }[] = [
  { label: "Saved resumes", free: String(free.resumes), paid: `Up to ${paid.resumes}` },
  { label: "Templates", free: String(freeTemplates), paid: `All ${TEMPLATES.length}` },
  { label: "Live A4 preview and autosave", free: true, paid: true },
  { label: "PDF downloads without a watermark", free: true, paid: true },
  {
    label: "AI requests per month",
    free: String(free.aiRequestsPerMonth),
    paid: String(paid.aiRequestsPerMonth),
  },
  { label: "AI drafts for summaries, bullet points and skills", free: true, paid: true },
  { label: "AI rewriting of text you already have", free: free.aiImprove, paid: paid.aiImprove },
  { label: "ATS checker", free: free.atsChecker, paid: paid.atsChecker },
  { label: "Cover letters", free: free.coverLetters > 0, paid: `Up to ${paid.coverLetters}` },
];

const QUESTIONS: FaqItem[] = [
  {
    question: "What counts as an AI request?",
    answer:
      "Each time you ask for a suggestion and get one back. Requests that fail or time out are not counted. The allowance starts again on the first day of each month.",
  },
  {
    question: "How do I cancel Pro?",
    answer:
      "Open Billing in your dashboard and choose Cancel. You keep Pro until the end of the month you have paid for, and you are not charged again.",
  },
  {
    question: "What happens to my resumes if I go back to Free?",
    answer:
      "Nothing is deleted. You can still open, edit and download them. You cannot create more while you are over the Free limit, and Pro templates need to be switched to a free one before you download.",
  },
  {
    question: "What does lifetime mean?",
    answer:
      "One payment gives you the Pro feature set for as long as Resumio is in operation, with the same monthly allowances as Pro and no renewals.",
  },
];

function Value({ value }: { value: string | boolean }) {
  if (typeof value === "string") return <>{value}</>;
  return value ? (
    <>
      <Check className="size-5 text-success" aria-hidden="true" />
      <span className="sr-only">Included</span>
    </>
  ) : (
    <>
      <Minus className="size-5 text-muted/60" aria-hidden="true" />
      <span className="sr-only">Not included</span>
    </>
  );
}

export default function PricingPage() {
  return (
    <>
      <PageIntro title="Start free. Pay only if you need more.">
        One resume, two templates and PDF downloads cost nothing. Pro and Lifetime add room for every
        application.
      </PageIntro>

      <Section className="pt-10 sm:pt-12">
        <PricingPlans />
      </Section>

      <Section className="pt-0 sm:pt-0">
        <SectionHeading title="Compare plans" className="mb-6" />
        <table className="w-full border-collapse text-left text-[0.9375rem]">
          <thead>
            <tr className="border-b border-ink/15">
              <th scope="col" className="w-1/2 py-3 pr-4 font-medium text-muted">
                Feature
              </th>
              <th scope="col" className="py-3 pr-4 font-semibold">
                Free
              </th>
              <th scope="col" className="py-3 font-semibold">
                Pro and Lifetime
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="border-b border-line">
                <th scope="row" className="py-3.5 pr-4 font-normal">
                  {row.label}
                </th>
                <td className="py-3.5 pr-4">
                  <Value value={row.free} />
                </td>
                <td className="py-3.5">
                  <Value value={row.paid} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section className="pt-0 sm:pt-0">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          <SectionHeading title="About billing" />
          <Faq items={QUESTIONS} />
        </div>
      </Section>
    </>
  );
}
