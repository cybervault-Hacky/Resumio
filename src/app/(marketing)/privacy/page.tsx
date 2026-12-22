import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/components/marketing/legal-page";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Resumio stores, what is sent to Google Gemini when you use AI, and how to delete your data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const { legalName, legalAddress, supportEmail, grievanceOfficer } = env.business;
  const contact = supportEmail ? (
    <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
  ) : (
    <Link href="/contact">the contact page</Link>
  );

  const sections: LegalSection[] = [
    {
      id: "collect",
      title: "What we collect",
      body: (
        <ul>
          <li>
            <strong>Account:</strong> your name, email address and a one-way hash of your password. We cannot
            read your password.
          </li>
          <li>
            <strong>Profile and documents:</strong> the contact details, resumes and cover letters you
            write, and the job descriptions you save with a cover letter.
          </li>
          <li>
            <strong>AI usage:</strong> which feature you used, when, whether it worked and how much text was
            processed. We do not keep a copy of the text sent to the AI or of its reply. A suggestion is
            stored only if you add it to a document.
          </li>
          <li>
            <strong>Payments:</strong> the plan, amount, date, status and payment reference. Card, UPI and
            bank details go directly to Razorpay and never reach us.
          </li>
          <li>
            <strong>Technical data:</strong> your IP address and browser type for each login session, and IP
            addresses in short-lived counters that limit abuse.
          </li>
          <li>
            <strong>Messages:</strong> what you send through the contact form.
          </li>
        </ul>
      ),
    },
    {
      id: "use",
      title: "How we use it",
      body: (
        <>
          <p>
            We use this data to run your account, save and print your documents, provide the features you ask
            for, take payments, answer your messages and keep the service secure. We do not sell it, use it
            for advertising or use your documents to train AI models.
          </p>
          <p>
            We process it because you asked us to provide the service and agreed to this policy, and where
            the law requires us to keep records.
          </p>
        </>
      ),
    },
    {
      id: "ai",
      title: "AI processing",
      body: (
        <>
          <p>
            AI features are optional. Writing, saving, previewing and downloading never involve AI, and
            neither does the ATS checker. When you press an AI button, we send the text needed for that
            request to Google Gemini, which returns a suggestion.
          </p>
          <ul>
            <li>
              <strong>Sent:</strong> the notes you type and the relevant parts of your resume, such as job
              titles, employers, dates, descriptions, education, projects and skills. For cover letters, also
              the job title, company and job description.
            </li>
            <li>
              <strong>Not sent:</strong> your name, email address, phone number, address and profile links,
              unless you type them into a description or note yourself.
            </li>
          </ul>
          {env.gemini.isPaidTier ? (
            <p>
              We use a paid Gemini service. Under Google’s terms, prompts and replies are not used to improve
              Google’s products. Google keeps them for a limited time to detect abuse.
            </p>
          ) : (
            <p>
              We currently use the unpaid Gemini service. Under Google’s terms, Google may use the text sent
              and the replies to improve its products, and human reviewers may read some of it after it has
              been separated from the account it came from. Do not include confidential or sensitive
              information in anything you send to the AI. If you prefer not to share this text with Google,
              do not use the AI features. Everything else works without them.
            </p>
          )}
          <p>
            See the{" "}
            <a href="https://ai.google.dev/gemini-api/terms" rel="noopener noreferrer">
              Gemini API terms
            </a>{" "}
            for details.
          </p>
        </>
      ),
    },
    {
      id: "share",
      title: "Who processes data for us",
      body: (
        <>
          <ul>
            <li>
              <strong>Neon</strong> stores the database.
            </li>
            <li>
              <strong>Our hosting provider</strong> runs the website and keeps short-term technical logs.
            </li>
            <li>
              <strong>Google</strong> processes AI requests, as described above.
            </li>
            <li>
              <strong>Razorpay</strong> processes payments if you buy a plan.
            </li>
            <li>
              <strong>Our email provider</strong> delivers password reset emails and replies.
            </li>
          </ul>
          <p>
            Some of these companies may process data outside India. We share data with authorities only when
            the law requires it.
          </p>
        </>
      ),
    },
    {
      id: "retention",
      title: "How long we keep it",
      body: (
        <ul>
          <li>
            <strong>Resumes, cover letters and profile:</strong> until you delete them or your account.
          </li>
          <li>
            <strong>Account deletion:</strong> removes your account, profile, resumes, cover letters, AI
            usage records, contact messages sent while logged in, and login sessions from our database
            immediately.
          </li>
          <li>
            <strong>Payment records:</strong> kept after account deletion without your name or email, because
            tax law requires us to keep them.
          </li>
          <li>
            <strong>Login sessions:</strong> end when you log out, or after 14 days without use.
          </li>
          <li>
            <strong>Database backups:</strong> can contain deleted data for up to 30 days, after which it is
            overwritten.
          </li>
        </ul>
      ),
    },
    {
      id: "rights",
      title: "Your choices and rights",
      body: (
        <>
          <p>
            You can see and correct your data in your account at any time, delete single documents, or delete
            the whole account under Settings. You can also ask us for a copy of your data, for a correction,
            or to withdraw your consent, by writing to {contact}. We reply within 30 days.
          </p>
          <p>
            {grievanceOfficer && <>Our grievance officer is {grievanceOfficer}. </>}
            If you are in India and are not satisfied with our reply, you can complain to the Data Protection
            Board of India.
          </p>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies and browser storage",
      body: (
        <p>
          We use one cookie, which keeps you logged in. If a change to a document cannot be saved, a copy is
          kept in your browser until it has been, and it is removed when you log out. There are no
          advertising or analytics cookies. Razorpay sets its own cookies if you open the payment window.
        </p>
      ),
    },
    {
      id: "security",
      title: "Security",
      body: (
        <p>
          Connections are encrypted, passwords are hashed, and every request for a document is checked against
          the account that owns it. No system is completely secure. If we learn of a breach that affects you,
          we will tell you and the authorities as the law requires.
        </p>
      ),
    },
    {
      id: "age",
      title: "Age",
      body: (
        <p>
          Resumio is for people aged 18 and over. If you believe someone younger has created an account, tell
          us and we will delete it.
        </p>
      ),
    },
    {
      id: "changes",
      title: "Changes and contact",
      body: (
        <>
          <p>
            If we change this policy, the new version appears on this page with a new date before it takes
            effect.
          </p>
          <p>
            Questions: {contact}.
            {legalAddress && (
              <>
                {" "}
                {legalName ?? "Resumio"}, {legalAddress}.
              </>
            )}
          </p>
        </>
      ),
    },
  ];

  return (
    <LegalPage
      title="Privacy Policy"
      updated="22 December 2026"
      intro={`This policy explains what ${legalName ? `${legalName}, which runs Resumio,` : "Resumio"} does with your personal data. A resume is personal, so the short version is: it is private to your account, you decide when AI sees any of it, and you can delete it at any time.`}
      sections={sections}
    />
  );
}
