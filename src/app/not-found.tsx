import type { Metadata } from "next";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start justify-center px-4 py-24 sm:px-6">
        <p className="font-semibold text-primary">404</p>
        <h1 className="mt-2 text-4xl font-bold tracking-[-0.03em] sm:text-5xl">This page does not exist</h1>
        <p className="mt-4 max-w-lg text-lg leading-relaxed text-muted">
          The address may be mistyped, or the page was deleted. If you were looking for a resume, it is listed
          on your dashboard.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/dashboard">Go to dashboard</ButtonLink>
          <ButtonLink href="/" variant="secondary">
            Home page
          </ButtonLink>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
