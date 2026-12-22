import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

/**
 * The editors render without the dashboard shell, so this stands alone:
 * caught notFound() from a resume or cover letter with a bad id used to
 * leave an empty page behind.
 */
export default function EditorNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-start justify-center px-4 py-20">
      <Logo className="mb-8" />
      <p className="font-semibold text-primary">404</p>
      <h1 className="mt-2 text-4xl font-bold tracking-[-0.03em] sm:text-5xl">This page does not exist</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        The link may be old, or the document was deleted. Anything still saved is on your dashboard.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/dashboard">Go to dashboard</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Home page
        </ButtonLink>
      </div>
    </main>
  );
}
