import type { Metadata } from "next";
import { ContactForm } from "@/components/marketing/contact-form";
import { PageIntro } from "@/components/marketing/section";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about Resumio, your account or your data? Write to us.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const { supportEmail, legalName, legalAddress, grievanceOfficer } = env.business;
  return (
    <>
      <PageIntro title="Contact us">
        Questions about your account, billing or data, or something that is not working. If it is about a
        resume, tell us what you saw and which device you were using.
      </PageIntro>
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,32rem)_1fr] lg:gap-20">
        <ContactForm />
        {(supportEmail || legalAddress || grievanceOfficer) && (
          <dl className="flex flex-col gap-6 border-t border-line pt-8 lg:border-t-0 lg:pt-1">
            {supportEmail && (
              <div>
                <dt className="text-sm text-muted">Email</dt>
                <dd className="mt-1">
                  <a href={`mailto:${supportEmail}`} className="font-medium text-primary hover:underline">
                    {supportEmail}
                  </a>
                </dd>
              </div>
            )}
            {legalAddress && (
              <div>
                <dt className="text-sm text-muted">Address</dt>
                <dd className="mt-1 leading-relaxed">
                  {legalName && <span className="block">{legalName}</span>}
                  {legalAddress}
                </dd>
              </div>
            )}
            {grievanceOfficer && (
              <div>
                <dt className="text-sm text-muted">Grievance officer</dt>
                <dd className="mt-1">{grievanceOfficer}</dd>
              </div>
            )}
          </dl>
        )}
      </div>
    </>
  );
}
