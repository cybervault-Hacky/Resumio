import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/marketing/legal-page";
import { formatInr, PLANS } from "@/config/plans";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using Resumio, including plans, payments, cancellation and AI suggestions.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  const { legalName, supportEmail } = env.business;
  const contact = supportEmail ? (
    <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
  ) : (
    <Link href="/contact">the contact page</Link>
  );

  const sections: LegalSection[] = [
    {
      id: "who",
      title: "Who can use Resumio",
      body: (
        <p>
          You must be 18 or older. Resumio is offered to people in India. If you use it from elsewhere, some
          features, including AI, may not be available. You are responsible for keeping your password safe and
          for what happens in your account.
        </p>
      ),
    },
    {
      id: "content",
      title: "Your content",
      body: (
        <p>
          Your resumes, cover letters and notes belong to you. You allow us to store and process them only as
          needed to provide the service. You are responsible for making sure they are accurate and that you
          have the right to use them.
        </p>
      ),
    },
    {
      id: "ai",
      title: "AI suggestions",
      body: (
        <>
          <p>
            Suggestions are written by Google Gemini from the details you provide. They can contain mistakes.
            Read every suggestion before you use it, and remove anything that is not true. You are responsible
            for what you send to an employer.
          </p>
          <p>
            Each plan includes a monthly number of AI requests. AI features depend on Google and can be slow,
            limited or unavailable at times. Do not send confidential information, or information about other
            people, to the AI. The <Link href="/privacy#ai">Privacy Policy</Link> explains how this text is
            handled.
          </p>
        </>
      ),
    },
    {
      id: "results",
      title: "No promise of results",
      body: (
        <p>
          The ATS score is our own estimate. It is not produced by any employer or applicant tracking system.
          We do not promise that a resume will pass a filter, lead to an interview or lead to a job.
        </p>
      ),
    },
    {
      id: "use",
      title: "Acceptable use",
      body: (
        <>
          <p>Do not:</p>
          <ul>
            <li>create false qualifications or pretend to be someone else;</li>
            <li>try to access other people’s accounts or data;</li>
            <li>use automated tools to overload the service, get around its limits or resell it;</li>
            <li>upload unlawful or harmful content.</li>
          </ul>
          <p>We can suspend accounts that break these rules.</p>
        </>
      ),
    },
    {
      id: "payments",
      title: "Plans and payments",
      body: (
        <>
          <ul>
            <li>
              <strong>Free</strong> costs nothing and has the limits shown on the{" "}
              <Link href="/pricing">pricing page</Link>.
            </li>
            <li>
              <strong>Pro</strong> costs {formatInr(PLANS.pro.priceInPaise)} a month. It renews every month
              through Razorpay until you cancel.
            </li>
            <li>
              <strong>Lifetime</strong> costs {formatInr(PLANS.lifetime.priceInPaise)} once. It gives you the
              Pro feature set for as long as Resumio is in operation. It is tied to your account and cannot be
              transferred.
            </li>
          </ul>
          <p>
            Prices are in Indian rupees. If the price of Pro changes, we will tell you before the next
            renewal, so that you can cancel first.
          </p>
        </>
      ),
    },
    {
      id: "refunds",
      title: "Cancellation and refunds",
      body: (
        <>
          <p>
            You can cancel Pro at any time from the Billing page. You keep Pro until the end of the month you
            have paid for and are not charged again.
          </p>
          <p>
            We refund payments that were charged twice, charged after you cancelled, or for a service you
            could not use because of a fault on our side. Write to {contact} within 14 days of the charge.
            Approved refunds go back to the original payment method, usually within 5 to 7 working days. We do
            not refund months that have already been used, unless the law requires it.
          </p>
        </>
      ),
    },
    {
      id: "changes",
      title: "Changes to the service",
      body: (
        <p>
          We may improve, change or remove features. If we ever close Resumio, we will give at least 30 days’
          notice on the site, so that you can download your documents.
        </p>
      ),
    },
    {
      id: "end",
      title: "Closing your account",
      body: (
        <p>
          You can delete your account under Settings at any time. This cancels an active Pro subscription and
          permanently removes your documents.
        </p>
      ),
    },
    {
      id: "liability",
      title: "Liability and law",
      body: (
        <p>
          We provide Resumio with reasonable care, but without a guarantee that it is free of errors or always
          available. As far as the law allows, our total liability to you is limited to the amount you paid us
          in the 12 months before the claim. Nothing in these terms removes rights you have under consumer
          law. These terms are governed by the laws of India.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact",
      body: <p>Questions about these terms: {contact}.</p>,
    },
  ];

  return (
    <LegalPage
      title="Terms of Service"
      updated="22 December 2026"
      intro={`These terms are an agreement between you and ${legalName ?? "Resumio"}. By creating an account you accept them.`}
      sections={sections}
    />
  );
}
