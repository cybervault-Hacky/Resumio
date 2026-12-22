import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

/**
 * Catches notFound() from a resume that does not exist (bad or old link)
 * and any other unknown path under the dashboard. It renders inside the
 * dashboard shell, so the sidebar stays and the reader is one click from
 * their documents.
 */
export default function DashboardNotFound() {
  return (
    <>
      <PageHeader title="This page does not exist">
        The link may be old, or the item was deleted. Everything you have saved is still listed on your
        dashboard.
      </PageHeader>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/dashboard">Go to dashboard</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Home page
        </ButtonLink>
      </div>
    </>
  );
}
