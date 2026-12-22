import type { Metadata } from "next";
import { LogoutButton } from "@/components/app/logout-button";
import { MobileNav } from "@/components/app/mobile-nav";
import { NavLinks } from "@/components/app/nav-links";
import { RefreshStale } from "@/components/app/refresh-stale";
import { Logo } from "@/components/logo";
import { Toaster } from "@/components/ui/toast";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  const navigation = (
    <>
      <NavLinks />
      <div className="mt-auto border-t border-line pt-3">
        <div className="px-3 pb-2">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <LogoutButton />
      </div>
    </>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface p-4 lg:flex">
        <Logo href="/dashboard" className="mb-6 px-3 py-1" />
        {navigation}
      </aside>
      <MobileNav>{navigation}</MobileNav>
      <main id="content" className="mx-auto w-full max-w-5xl min-w-0 px-4 py-8 sm:px-8 sm:py-10">
        {children}
      </main>
      <RefreshStale />
      <Toaster />
    </div>
  );
}
